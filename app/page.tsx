'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Message, ProviderConfig, Tool } from '@/types/chat';
import { DEFAULT_CONFIG } from '@/lib/providers';
import { loadConfig, loadTools } from '@/lib/storage';
import { tinyId } from '@/lib/uuid';
import { MessageBubble } from '@/components/MessageBubble';
import { ChatComposer } from '@/components/ChatComposer';
import { VoiceStatusBar } from '@/components/VoiceStatusBar';
import { SettingsPanel } from '@/components/SettingsPanel';
import { DiagnosticsPanel } from '@/components/DiagnosticsPanel';
import { ToolDrawer } from '@/components/ToolDrawer';

type StreamMessage = {
  type: 'delta' | 'done' | 'error';
  content?: string;
  error?: string;
};

type ToolCall = {
  id: string;
  input?: Record<string, unknown>;
};

const formatter = new Intl.DateTimeFormat(undefined, {
  hour: '2-digit',
  minute: '2-digit'
});

const greeting: Message = {
  id: tinyId('assistant'),
  role: 'assistant',
  content:
    'Welcome aboard. I am Sentinel, your locally grounded operator. Wire up Ollama or LM Studio, grant access to your automation tools, and I will orchestrate searches, planning, and hands-on execution without ever needing the public internet.',
  createdAt: Date.now()
};

export default function Home() {
  const [messages, setMessages] = useState<Message[]>([greeting]);
  const [config, setConfig] = useState<ProviderConfig>(DEFAULT_CONFIG);
  const [tools, setTools] = useState<Tool[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [pendingError, setPendingError] = useState<string | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [voiceTranscript, setVoiceTranscript] = useState<string | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const spokenRef = useRef<string | null>(null);
  const executedToolMessagesRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setConfig((prev) => loadConfig(prev));
    setTools(loadTools([]));
  }, []);

  const addMessage = useCallback((message: Message) => {
    setMessages((prev) => [...prev, message]);
  }, []);

  const updateMessageContent = useCallback((id: string, content: string) => {
    setMessages((prev) =>
      prev.map((message) => (message.id === id ? { ...message, content } : message))
    );
  }, []);

  const sendMessage = useCallback(
    async (content: string) => {
      const userMessage: Message = {
        id: tinyId('user'),
        role: 'user',
        content,
        createdAt: Date.now()
      };
      addMessage(userMessage);
      setPendingError(null);

      const assistantId = tinyId('assistant');
      const assistantMessage: Message = {
        id: assistantId,
        role: 'assistant',
        content: '',
        createdAt: Date.now()
      };
      addMessage(assistantMessage);
      setIsStreaming(true);

      try {
        const response = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: [...messages, userMessage].map(({ role, content }) => ({ role, content })),
            config,
            tools
          })
        });

        if (!response.ok || !response.body) {
          const detail = await response.text();
          throw new Error(detail || `Request failed with status ${response.status}`);
        }

        const reader = response.body.getReader();
        const textDecoder = new TextDecoder();
        let buffer = '';
        let aggregated = '';

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += textDecoder.decode(value, { stream: true });
          const parts = buffer.split('\n');
          buffer = parts.pop() ?? '';
          for (const part of parts) {
            const trimmed = part.trim();
            if (!trimmed) continue;
            const data = JSON.parse(trimmed) as StreamMessage;
            if (data.type === 'delta' && data.content) {
              aggregated += data.content;
              updateMessageContent(assistantId, aggregated);
            } else if (data.type === 'error') {
              throw new Error(data.error ?? 'Unknown streaming error');
            }
          }
        }
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Unknown error';
        updateMessageContent(
          assistantId,
          `I hit a snag connecting to ${config.provider}. ${message}`
        );
        setPendingError(message);
      } finally {
        setIsStreaming(false);
      }
    },
    [addMessage, config, messages, tools, updateMessageContent]
  );

  const startRecording = useCallback(() => {
    if (typeof window === 'undefined') return;
    const SpeechRecognitionClass =
      (window as typeof window & { webkitSpeechRecognition?: typeof window.SpeechRecognition })
        .SpeechRecognition ??
      (window as typeof window & { webkitSpeechRecognition?: typeof window.SpeechRecognition })
        .webkitSpeechRecognition;
    if (!SpeechRecognitionClass) {
      setVoiceError('Speech recognition is not supported in this browser.');
      return;
    }
    const recognition = new SpeechRecognitionClass();
    recognitionRef.current = recognition;
    recognition.continuous = false;
    recognition.interimResults = false;
    recognition.lang = 'en-US';
    recognition.onresult = (event) => {
      const transcript = event.results[0]?.[0]?.transcript ?? '';
      setVoiceTranscript(transcript);
      sendMessage(transcript);
    };
    recognition.onerror = (event) => {
      setVoiceError(event.error);
    };
    recognition.onend = () => {
      setIsRecording(false);
    };
    setVoiceError(null);
    setVoiceTranscript(null);
    setIsRecording(true);
    recognition.start();
  }, [sendMessage]);

  const stopRecording = useCallback(() => {
    recognitionRef.current?.stop();
    setIsRecording(false);
  }, []);

  const speak = useCallback((text: string) => {
    if (typeof window === 'undefined') return;
    if (!('speechSynthesis' in window)) return;
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.rate = 1;
    utterance.pitch = 1;
    speechSynthesis.cancel();
    speechSynthesis.speak(utterance);
  }, []);

  useEffect(() => {
    const lastAssistant = [...messages].reverse().find((msg) => msg.role === 'assistant');
    if (!lastAssistant) return;
    if (lastAssistant.id === spokenRef.current) return;
    if (!lastAssistant.content.trim()) return;
    if (isStreaming) return;
    speak(lastAssistant.content);
    spokenRef.current = lastAssistant.id;
  }, [messages, isStreaming, speak]);

  const parseToolCall = useCallback((content: string): ToolCall | null => {
    const match = content.match(/```tool\s*([\s\S]*?)```/);
    if (!match) return null;
    try {
      const json = JSON.parse(match[1]);
      if (!json.id) return null;
      return { id: json.id as string, input: json.input ?? undefined };
    } catch {
      return null;
    }
  }, []);

  const executeToolCall = useCallback(
    async (message: Message) => {
      if (executedToolMessagesRef.current.has(message.id)) return;
      const toolCall = parseToolCall(message.content);
      if (!toolCall) return;
      const matchedTool = tools.find((tool) => tool.id === toolCall.id);
      executedToolMessagesRef.current.add(message.id);

      if (!matchedTool) {
        addMessage({
          id: tinyId('system'),
          role: 'system',
          content: `Automation request targeted unknown tool ${toolCall.id}. Configure it inside the Automation drawer.`,
          createdAt: Date.now()
        });
        return;
      }

      addMessage({
        id: tinyId('system'),
        role: 'system',
        content: `Executing tool **${matchedTool.name}**…`,
        createdAt: Date.now()
      });

      try {
        const response = await fetch('/api/tools', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tool: matchedTool, payload: toolCall.input })
        });
        const result = await response.json();
        if (!result.ok) {
          throw new Error(result.error ?? `Request failed with status ${result.status}`);
        }
        addMessage({
          id: tinyId('system'),
          role: 'system',
          content: `**${matchedTool.name}** responded in ${result.latencyMs?.toFixed?.(0) ?? '?'}ms:\n\n\`\`\`json\n${JSON.stringify(result.output, null, 2)}\n\`\`\``,
          createdAt: Date.now()
        });
      } catch (error) {
        const messageText = error instanceof Error ? error.message : 'Unknown error';
        addMessage({
          id: tinyId('system'),
          role: 'system',
          content: `Tool execution failed: ${messageText}`,
          createdAt: Date.now()
        });
      }
    },
    [addMessage, parseToolCall, tools]
  );

  useEffect(() => {
    const latestAssistant = [...messages].reverse().find((msg) => msg.role === 'assistant');
    if (!latestAssistant || isStreaming) return;
    void executeToolCall(latestAssistant);
  }, [messages, executeToolCall, isStreaming]);

  const streamingId = useMemo(() => {
    const latestAssistant = [...messages].reverse().find((msg) => msg.role === 'assistant');
    return isStreaming && latestAssistant ? latestAssistant.id : null;
  }, [messages, isStreaming]);

  return (
    <main className="relative flex min-h-screen flex-col items-center justify-start bg-[radial-gradient(circle_at_top,_rgba(56,189,248,0.12),_transparent_60%)] px-6 pb-24 pt-16">
      <SettingsPanel config={config} onChange={setConfig} />
      <ToolDrawer tools={tools} onChange={setTools} />
      <section className="flex w-full max-w-4xl flex-col gap-6">
        <DiagnosticsPanel config={config} />
        <div className="flex flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/50 p-6 shadow-soft backdrop-blur">
          <header className="flex flex-col gap-2 text-center">
            <h1 className="text-lg font-semibold uppercase tracking-[0.4em] text-slate-400">
              Local Command Center
            </h1>
            <p className="text-sm text-slate-500">
              Real-time chat, voice control, offline search, and automation—powered by{' '}
              {config.provider === 'ollama' ? 'Ollama' : 'LM Studio'}.
            </p>
          </header>
          <div className="flex max-h-[58vh] flex-col gap-4 overflow-y-auto pr-1">
            {messages.map((message) => (
              <MessageBubble
                key={message.id}
                role={message.role}
                timestamp={formatter.format(message.createdAt)}
                isStreaming={streamingId === message.id}
              >
                {message.content}
              </MessageBubble>
            ))}
          </div>
          <VoiceStatusBar isRecording={isRecording} transcript={voiceTranscript} error={voiceError} />
          <ChatComposer
            onSubmit={sendMessage}
            disabled={isStreaming}
            onStartRecording={startRecording}
            onStopRecording={stopRecording}
            isRecording={isRecording}
          />
          {pendingError && (
            <p className="text-center text-xs text-rose-400">
              Connection issue: {pendingError}. Verify that your provider URL is accessible from this
              deployment.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
