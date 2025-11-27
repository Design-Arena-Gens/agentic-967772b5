type VoiceStatusBarProps = {
  isRecording: boolean;
  transcript: string | null;
  error: string | null;
};

export function VoiceStatusBar({ isRecording, transcript, error }: VoiceStatusBarProps) {
  if (!isRecording && !transcript && !error) return null;

  return (
    <div className="flex w-full items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/80 px-4 py-3 text-xs text-slate-300">
      <div className="flex items-center gap-3">
        <span
          className={`h-2 w-2 rounded-full ${
            isRecording ? 'animate-pulse bg-rose-400' : 'bg-emerald-400'
          }`}
        />
        <p className="font-semibold uppercase tracking-wide">
          {isRecording ? 'Listening…' : 'Captured voice input'}
        </p>
      </div>
      <div className="max-w-[60%] text-right text-slate-400">
        {error ? <span className="text-rose-400">{error}</span> : transcript}
      </div>
    </div>
  );
}
