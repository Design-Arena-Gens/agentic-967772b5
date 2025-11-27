import { useEffect, useMemo, useState } from 'react';
import clsx from 'clsx';
import type { ProviderConfig } from '@/types/chat';
import { getDefaultBaseUrl } from '@/lib/providers';
import { saveConfig } from '@/lib/storage';

type SettingsPanelProps = {
  config: ProviderConfig;
  onChange: (config: ProviderConfig) => void;
};

const providerOptions: Array<{ value: ProviderConfig['provider']; label: string }> = [
  { value: 'ollama', label: 'Ollama (Local)' },
  { value: 'lm-studio', label: 'LM Studio (OpenAI compatible)' }
];

export function SettingsPanel({ config, onChange }: SettingsPanelProps) {
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(config);

  useEffect(() => {
    setPending(config);
  }, [config]);

  const isDirty = useMemo(() => JSON.stringify(config) !== JSON.stringify(pending), [config, pending]);

  const handleProviderChange = (provider: ProviderConfig['provider']) => {
    const merged = {
      ...pending,
      provider,
      baseUrl: getDefaultBaseUrl(provider)
    };
    setPending(merged);
  };

  const handleCommit = () => {
    onChange(pending);
    saveConfig(pending);
    setOpen(false);
  };

  return (
    <aside
      className={clsx(
        'fixed right-6 top-6 z-20 flex w-80 flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl backdrop-blur transition',
        open ? 'translate-x-0 opacity-100' : 'translate-x-[calc(100%+1.5rem)] opacity-0'
      )}
    >
      <button
        className="absolute left-0 top-0 -translate-x-full rounded-l-full border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
        onClick={() => setOpen((prev) => !prev)}
      >
        {open ? 'Close' : 'Settings'}
      </button>
      <header>
        <h2 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
          Model Control
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Adjust the behavior of your local models, choose provider endpoints, and tune the way the
          assistant automates tasks on your machine.
        </p>
      </header>
      <div className="grid gap-3 text-xs">
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">Provider</span>
          <select
            value={pending.provider}
            onChange={(event) => handleProviderChange(event.target.value as ProviderConfig['provider'])}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
          >
            {providerOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">Model</span>
          <input
            value={pending.model}
            onChange={(event) => setPending({ ...pending, model: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="llama3.1"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">Endpoint</span>
          <input
            value={pending.baseUrl}
            onChange={(event) => setPending({ ...pending, baseUrl: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="http://127.0.0.1:11434"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">
            Temperature
          </span>
          <input
            type="number"
            step="0.05"
            min="0"
            max="2"
            value={pending.temperature}
            onChange={(event) =>
              setPending({ ...pending, temperature: Number(event.target.value) })
            }
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
          />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="grid gap-1">
            <span className="font-semibold uppercase tracking-wide text-slate-400">Top P</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={pending.top_p}
              onChange={(event) =>
                setPending({ ...pending, top_p: Number(event.target.value) })
              }
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            />
          </label>
          <label className="grid gap-1">
            <span className="font-semibold uppercase tracking-wide text-slate-400">Min P</span>
            <input
              type="number"
              step="0.01"
              min="0"
              max="1"
              value={pending.min_p}
              onChange={(event) =>
                setPending({ ...pending, min_p: Number(event.target.value) })
              }
              className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            />
          </label>
        </div>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">
            Max Tokens (0 = unlimited)
          </span>
          <input
            type="number"
            min={0}
            value={pending.max_tokens ?? 0}
            onChange={(event) => {
              const raw = Number(event.target.value);
              setPending({ ...pending, max_tokens: raw === 0 ? null : raw });
            }}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Knowledge Search
          </span>
          <input
            type="checkbox"
            checked={pending.enableSearch}
            onChange={(event) => setPending({ ...pending, enableSearch: event.target.checked })}
            className="h-4 w-4"
          />
        </label>
        <label className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 px-3 py-2">
          <span className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Automation Tools
          </span>
          <input
            type="checkbox"
            checked={pending.enableAutomation}
            onChange={(event) =>
              setPending({ ...pending, enableAutomation: event.target.checked })
            }
            className="h-4 w-4"
          />
        </label>
      </div>
      <button
        disabled={!isDirty}
        onClick={handleCommit}
        className="rounded-full bg-accent px-5 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-slate-900 transition hover:bg-sky-400 disabled:bg-slate-800 disabled:text-slate-500"
      >
        Apply
      </button>
    </aside>
  );
}
