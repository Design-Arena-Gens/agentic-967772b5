import { NextResponse } from 'next/server';
import type { ProviderConfig } from '@/types/chat';

type StatusPayload = ProviderConfig;

export async function POST(request: Request) {
  const config = (await request.json()) as StatusPayload;
  const started = performance.now();

  try {
    switch (config.provider) {
      case 'lm-studio': {
        const baseUrl = config.baseUrl.replace(/\/$/, '');
        const response = await fetch(`${baseUrl}/models`, { method: 'GET' });
        const latencyMs = performance.now() - started;
        if (!response.ok) {
          return NextResponse.json(
            { ok: false, latencyMs, error: `Status ${response.status}` },
            { status: 200 }
          );
        }
        const contentType = response.headers.get('content-type');
        const data = contentType?.includes('application/json') ? await response.json() : null;
        return NextResponse.json(
          {
            ok: true,
            latencyMs,
            providerVersion: Array.isArray(data?.data)
              ? `${data.data.length} model(s)`
              : undefined
          },
          { status: 200 }
        );
      }
      case 'ollama':
      default: {
        const baseUrl = config.baseUrl.replace(/\/$/, '');
        const response = await fetch(`${baseUrl}/api/tags`, { method: 'GET' });
        const latencyMs = performance.now() - started;
        if (!response.ok) {
          return NextResponse.json(
            { ok: false, latencyMs, error: `Status ${response.status}` },
            { status: 200 }
          );
        }
        const tags = (await response.json()) as { models?: Array<{ name: string; modified_at: string }> };
        return NextResponse.json(
          {
            ok: true,
            latencyMs,
            providerVersion: `${tags.models?.length ?? 0} model(s)`
          },
          { status: 200 }
        );
      }
    }
  } catch (error) {
    return NextResponse.json(
      {
        ok: false,
        latencyMs: null,
        error: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 200 }
    );
  }
}
