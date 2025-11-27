import useSWR from 'swr';
import type { ProviderConfig } from '@/types/chat';
import { useEffect } from 'react';

type DiagnosticsPanelProps = {
  config: ProviderConfig;
};

type StatusResponse = {
  ok: boolean;
  latencyMs: number | null;
  providerVersion?: string;
  error?: string;
};

const fetcher = async ([_url, config]: [string, ProviderConfig]): Promise<StatusResponse> => {
  const response = await fetch('/api/status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(config)
  });
  if (!response.ok) {
    return {
      ok: false,
      latencyMs: null,
      error: `Status ${response.status}`
    };
  }
  return (await response.json()) as StatusResponse;
};

export function DiagnosticsPanel({ config }: DiagnosticsPanelProps) {
  const { data, mutate, isLoading } = useSWR(['/api/status', config], fetcher, {
    refreshInterval: 30_000
  });

  useEffect(() => {
    mutate();
  }, [config, mutate]);

  return (
    <div className="flex w-full flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-800 bg-slate-900/70 px-5 py-4 text-xs">
      <div>
        <p className="font-semibold uppercase tracking-[0.3em] text-slate-400">Live Status</p>
        <p className="text-[11px] text-slate-500">
          Monitoring {config.provider === 'ollama' ? 'Ollama daemon' : 'LM Studio REST gateway'} at{' '}
          <span className="font-mono text-slate-300">{config.baseUrl}</span>
        </p>
      </div>
      <div className="flex items-center gap-5 text-right">
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Health</p>
          <p className="text-sm font-semibold">
            {isLoading
              ? 'Checking…'
              : data?.ok
              ? 'Online'
              : data?.error
              ? 'Unreachable'
              : 'Unknown'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Latency</p>
          <p className="text-sm font-semibold">
            {typeof data?.latencyMs === 'number' ? `${data.latencyMs.toFixed(0)}ms` : '—'}
          </p>
        </div>
        <div>
          <p className="text-[10px] uppercase tracking-wide text-slate-500">Model</p>
          <p className="text-sm font-semibold">{config.model}</p>
        </div>
      </div>
    </div>
  );
}
