import { NextResponse } from 'next/server';
import type { Tool } from '@/types/chat';

type ToolExecutionRequest = {
  tool: Tool;
  payload?: Record<string, unknown>;
};

export async function POST(request: Request) {
  const { tool, payload } = (await request.json()) as ToolExecutionRequest;
  const headers: Record<string, string> = {};

  if (tool.method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }
  if (tool.authToken) {
    headers.Authorization = tool.authToken;
  }

  const started = performance.now();

  try {
    const url = new URL(tool.endpoint);
    if (tool.method === 'GET' && payload) {
      Object.entries(payload).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      });
    }

    const response = await fetch(url, {
      method: tool.method,
      headers,
      body:
        tool.method === 'GET' || !payload
          ? undefined
          : JSON.stringify(payload)
    });
    const latencyMs = performance.now() - started;
    const contentType = response.headers.get('content-type') ?? '';
    const responseBody = contentType.includes('application/json')
      ? await response.json()
      : await response.text();

    return NextResponse.json(
      {
        ok: response.ok,
        status: response.status,
        latencyMs,
        output: responseBody
      },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        latencyMs: performance.now() - started,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 200 }
    );
  }
}
