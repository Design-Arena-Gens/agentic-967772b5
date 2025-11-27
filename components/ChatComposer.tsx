import { FormEvent, useEffect, useRef, useState } from 'react';
import { PaperAirplaneIcon, StopCircleIcon } from '@heroicons/react/24/solid';
import { MicrophoneIcon } from '@heroicons/react/24/outline';
import clsx from 'clsx';

type ChatComposerProps = {
  onSubmit: (value: string) => void;
  disabled?: boolean;
  onStartRecording?: () => void;
  onStopRecording?: () => void;
  isRecording?: boolean;
};

export function ChatComposer({
  onSubmit,
  disabled,
  onStartRecording,
  onStopRecording,
  isRecording
}: ChatComposerProps) {
  const [value, setValue] = useState('');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (!textareaRef.current) return;
    textareaRef.current.style.height = 'auto';
    textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 200)}px`;
  }, [value]);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = value.trim();
    if (!trimmed) return;
    onSubmit(trimmed);
    setValue('');
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="flex w-full flex-col gap-3 rounded-3xl border border-slate-800 bg-slate-900/80 p-4 shadow-soft backdrop-blur"
    >
      <textarea
        ref={textareaRef}
        className="w-full resize-none rounded-2xl border border-slate-800 bg-slate-950/80 px-4 py-3 text-sm text-slate-100 outline-none transition hover:border-slate-700 focus:border-accent focus:ring-1 focus:ring-accent/60"
        placeholder="Ask the assistant to orchestrate tasks, search locally, or execute automations..."
        value={value}
        disabled={disabled}
        onChange={(event) => setValue(event.target.value)}
        rows={1}
      />
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={isRecording ? onStopRecording : onStartRecording}
          className={clsx(
            'flex items-center gap-2 rounded-full border border-slate-700 px-4 py-2 text-xs font-semibold uppercase tracking-wide transition',
            isRecording
              ? 'border-rose-500/60 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500 hover:text-slate-100'
          )}
        >
          {isRecording ? (
            <>
              <StopCircleIcon className="h-4 w-4" />
              Stop Listening
            </>
          ) : (
            <>
              <MicrophoneIcon className="h-4 w-4" />
              Voice Input
            </>
          )}
        </button>
        <button
          type="submit"
          disabled={disabled}
          className="flex items-center gap-2 rounded-full bg-primary px-6 py-2 text-xs font-bold uppercase tracking-[0.2em] text-primary-foreground transition hover:bg-blue-500 disabled:bg-slate-700 disabled:text-slate-400"
        >
          Send
          <PaperAirplaneIcon className="h-4 w-4" />
        </button>
      </div>
    </form>
  );
}
