import { NextResponse } from 'next/server';
import type { ChatRequest, ProviderConfig, Tool } from '@/types/chat';

const encoder = new TextEncoder();
const decoder = new TextDecoder();

type StreamEvent =
  | { type: 'delta'; content: string }
  | { type: 'done' }
  | { type: 'error'; error: string };

function wrapStream(streamer: (controller: ReadableStreamDefaultController<Uint8Array>) => Promise<void>) {
  return new ReadableStream<Uint8Array>({
    async start(controller) {
      try {
        await streamer(controller);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        controller.enqueue(encoder.encode(JSON.stringify({ type: 'error', error: message }) + '\n'));
      } finally {
        controller.enqueue(encoder.encode(JSON.stringify({ type: 'done' }) + '\n'));
        controller.close();
      }
    }
  });
}

function buildSystemPrompt(config: ProviderConfig, tools: Tool[]) {
  const capabilities: string[] = [
    'You operate entirely offline and must use only local resources provided by the user.',
    'Leverage the conversation history to maintain context and plan multi-step automations.',
    'When you need fresh information, query the knowledge search instructions instead of using the public internet.'
  ];

  if (config.enableSearch) {
    capabilities.push(
      'You can perform smart local searches by asking the user for context, browsing indexed documents, or requesting they expose data through automation tools.'
    );
  } else {
    capabilities.push('The user disabled autonomous search. Ask clarifying questions before proceeding.');
  }

  if (config.enableAutomation && tools.length > 0) {
    const toolDocs = tools
      .map(
        (tool) =>
          `- ${tool.name}: ${tool.description}. Invoke using the fenced code block syntax:\n` +
          '```tool\n' +
          JSON.stringify(
            {
              id: tool.id,
              name: tool.name,
              description: tool.description,
              method: tool.method,
              endpoint: tool.endpoint,
              input: {
                ...(['POST', 'PUT', 'PATCH'].includes(tool.method) ? { body: 'JSON payload' } : {}),
                ...(tool.method === 'GET' ? { query: 'Querystring parameters' } : {})
              }
            },
            null,
            2
          ) +
          '\n```'
      )
      .join('\n');
    capabilities.push(
      'You can execute local automations via tools exposed by the user. Only invoke tools when necessary and respond with the result afterwards. Available tools:\n' +
        toolDocs
    );
  } else {
    capabilities.push('Automation tools are not available. Provide hands-on instructions the user can follow.');
  }

  const behavioral = [
    'Keep responses concise, actionable, and formatted using Markdown when appropriate.',
    'Always acknowledge when you trigger a tool and summarize the outcome.',
    'Never expose the automation authentication tokens that the user configured.'
  ];

  return `You are Sentinel, an autonomous local AI operator orchestrating tasks on the user's machine.
${capabilities.join('\n')}

Behavioral guardrails:
${behavioral.map((item, index) => `${index + 1}. ${item}`).join('\n')}

When calling tools, embed the JSON payload inside a \`\`\`tool code block exactly once per execution.
`;
}

export async function POST(request: Request) {
  const body = (await request.json()) as ChatRequest;
  const { messages, config, tools } = body;

  const systemPrompt = buildSystemPrompt(config, config.enableAutomation ? tools : []);
  const finalMessages = [{ role: 'system', content: systemPrompt } as const, ...messages];

  switch (config.provider) {
    case 'lm-studio':
      return await streamLmStudio(finalMessages, config);
    case 'ollama':
    default:
      return await streamOllama(finalMessages, config);
  }
}

async function streamOllama(messages: ChatRequest['messages'], config: ProviderConfig) {
  const baseUrl = config.baseUrl.replace(/\/$/, '');
  const url = `${baseUrl}/api/chat`;
  const payload = {
    model: config.model,
    stream: true,
    messages,
    options: {
      temperature: config.temperature,
      top_p: config.top_p,
      min_p: config.min_p,
      num_predict: config.max_tokens ?? -1
    }
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok || !response.body) {
    const detail = await safeRead(response);
    return NextResponse.json(
      { error: detail ?? response.statusText },
      { status: response.status }
    );
  }

  const stream = wrapStream(async (controller) => {
    const reader = response.body!.getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const parts = buffer.split('\n');
      buffer = parts.pop() ?? '';
      for (const part of parts) {
        const trimmed = part.trim();
        if (!trimmed) continue;
        const json = JSON.parse(trimmed) as { done?: boolean; message?: { content?: string } };
        if (json.message?.content) {
          const payload: StreamEvent = { type: 'delta', content: json.message.content };
          controller.enqueue(encoder.encode(JSON.stringify(payload) + '\n'));
        }
        if (json.done) return;
      }
    }
  });

  return new NextResponse(stream, {
    headers: { 'Content-Type': 'application/x-ndjson' }
  });
}

async function streamLmStudio(messages: ChatRequest['messages'], config: ProviderConfig) {
  const baseUrl = config.baseUrl.replace(/\/$/, '');
  const url = `${baseUrl}/chat/completions`;

  const payload = {
    model: config.model,
    stream: true,
    temperature: config.temperature,
    top_p: config.top_p,
    messages,
    max_tokens: config.max_tokens ?? undefined
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  if (!response.ok || !response.body) {
    const detail = await safeRead(response);
    return NextResponse.json(
      { error: detail ?? response.statusText },
      { status: response.status }
    );
  }

  const stream = wrapStream(async (controller) => {
    const reader = response.body!.getReader();
    let buffer = '';
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      buffer += decoder.decode(value, { stream: true });
      const events = buffer.split('\n\n');
      buffer = events.pop() ?? '';
      for (const event of events) {
        const dataLine = event
          .split('\n')
          .find((line) => line.startsWith('data:'))
          ?.slice(5)
          .trim();
        if (!dataLine) continue;
        if (dataLine === '[DONE]') return;
        const json = JSON.parse(dataLine) as {
          choices: Array<{ delta?: { content?: string } }>;
        };
        const delta = json.choices?.[0]?.delta?.content ?? '';
        if (!delta) continue;
        const payload: StreamEvent = { type: 'delta', content: delta };
        controller.enqueue(encoder.encode(JSON.stringify(payload) + '\n'));
      }
    }
  });

  return new NextResponse(stream, {
    headers: { 'Content-Type': 'application/x-ndjson' }
  });
}

async function safeRead(response: Response) {
  try {
    return await response.text();
  } catch {
    return null;
  }
}
