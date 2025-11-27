import { FormEvent, useMemo, useState } from 'react';
import type { Tool } from '@/types/chat';
import { saveTools } from '@/lib/storage';
import { tinyId } from '@/lib/uuid';

type ToolDrawerProps = {
  tools: Tool[];
  onChange: (tools: Tool[]) => void;
};

const methodOptions: Tool['method'][] = ['GET', 'POST'];

export function ToolDrawer({ tools, onChange }: ToolDrawerProps) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState<Tool>({
    id: tinyId('tool'),
    name: '',
    description: '',
    endpoint: '',
    method: 'POST'
  });

  const disableSubmit = useMemo(
    () => !draft.name || !draft.description || !draft.endpoint,
    [draft]
  );

  const resetDraft = () =>
    setDraft({
      id: tinyId('tool'),
      name: '',
      description: '',
      endpoint: '',
      method: 'POST'
    });

  const handleAdd = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (disableSubmit) return;
    const updated = [...tools, draft];
    onChange(updated);
    saveTools(updated);
    resetDraft();
  };

  const handleRemove = (id: string) => {
    const updated = tools.filter((tool) => tool.id !== id);
    onChange(updated);
    saveTools(updated);
  };

  return (
    <aside
      className={`fixed left-6 top-6 z-20 flex w-80 flex-col gap-4 rounded-3xl border border-slate-800 bg-slate-900/90 p-5 shadow-2xl backdrop-blur transition ${
        open ? 'translate-x-0 opacity-100' : '-translate-x-[calc(100%+1.5rem)] opacity-0'
      }`}
    >
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="absolute right-0 top-0 translate-x-full rounded-r-full border border-slate-800 bg-slate-900 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-slate-300 transition hover:border-slate-500 hover:text-slate-100"
      >
        {open ? 'Close' : 'Automation'}
      </button>
      <header>
        <h2 className="text-sm font-semibold uppercase tracking-[0.3em] text-slate-400">
          Automation Tools
        </h2>
        <p className="mt-1 text-xs text-slate-500">
          Map REST endpoints that control your local PC. The assistant will decide when—and how—to
          call them to execute actions.
        </p>
      </header>
      <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto text-xs">
        {tools.length === 0 && (
          <li className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-3 py-4 text-center text-slate-500">
            No automation tools yet. Add one below to enable task execution.
          </li>
        )}
        {tools.map((tool) => (
          <li
            key={tool.id}
            className="flex flex-col gap-1 rounded-xl border border-slate-700 bg-slate-950/70 px-3 py-2"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-300">
                {tool.name}
              </h3>
              <button
                onClick={() => handleRemove(tool.id)}
                className="text-[10px] font-semibold uppercase tracking-wider text-rose-400 hover:text-rose-300"
              >
                Remove
              </button>
            </div>
            <p className="text-[11px] text-slate-400">{tool.description}</p>
            <p className="text-[10px] font-mono text-slate-500">
              {tool.method} {tool.endpoint}
            </p>
          </li>
        ))}
      </ul>
      <form className="grid gap-3 text-xs" onSubmit={handleAdd}>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">Name</span>
          <input
            value={draft.name}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="File Manager"
          />
        </label>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">Description</span>
          <input
            value={draft.description}
            onChange={(event) => setDraft({ ...draft, description: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="Open folders, list files, read documents"
          />
        </label>
        <div className="grid grid-cols-[auto,1fr] gap-2">
          <select
            value={draft.method}
            onChange={(event) =>
              setDraft({ ...draft, method: event.target.value as Tool['method'] })
            }
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
          >
            {methodOptions.map((method) => (
              <option key={method}>{method}</option>
            ))}
          </select>
          <input
            value={draft.endpoint}
            onChange={(event) => setDraft({ ...draft, endpoint: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="http://127.0.0.1:5005/run"
          />
        </div>
        <label className="grid gap-1">
          <span className="font-semibold uppercase tracking-wide text-slate-400">
            Authorization Token (optional)
          </span>
          <input
            value={draft.authToken ?? ''}
            onChange={(event) => setDraft({ ...draft, authToken: event.target.value })}
            className="rounded-xl border border-slate-800 bg-slate-950 px-3 py-2 text-slate-100 focus:border-accent focus:outline-none"
            placeholder="Bearer ..."
          />
        </label>
        <button
          type="submit"
          disabled={disableSubmit}
          className="rounded-full bg-emerald-500/80 px-5 py-2 text-xs font-semibold uppercase tracking-[0.3em] text-emerald-950 transition hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500"
        >
          Add Tool
        </button>
      </form>
    </aside>
  );
}
