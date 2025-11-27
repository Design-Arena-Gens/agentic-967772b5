import { ReactNode } from 'react';
import clsx from 'clsx';

type MessageBubbleProps = {
  role: 'user' | 'assistant' | 'system';
  header?: ReactNode;
  timestamp: string;
  children: ReactNode;
  isStreaming?: boolean;
};

const roleColors: Record<MessageBubbleProps['role'], string> = {
  user: 'bg-slate-800 text-slate-100 border border-slate-700',
  assistant: 'bg-slate-900 text-slate-50 border border-slate-800',
  system: 'bg-slate-900/60 text-slate-400 border border-slate-700/60'
};

export function MessageBubble({
  role,
  header,
  timestamp,
  children,
  isStreaming
}: MessageBubbleProps) {
  return (
    <div
      className={clsx(
        'w-full rounded-2xl px-5 py-4 shadow-soft transition-all',
        roleColors[role],
        isStreaming && 'ring-2 ring-accent/60'
      )}
    >
      <header className="mb-3 flex items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-400">
        <span>{role === 'assistant' ? 'Assistant' : role === 'user' ? 'You' : 'System'}</span>
        <span>{timestamp}</span>
      </header>
      <div className="prose prose-invert max-w-none text-sm leading-relaxed">
        {children}
      </div>
    </div>
  );
}
