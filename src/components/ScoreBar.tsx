export function ScoreBar({ label, value, compact }: { label: string; value: number; compact?: boolean }) {
  const v = Math.round(value);
  return (
    <div className="min-w-0">
      <div className="flex items-baseline justify-between text-sm">
        <span className="text-muted">{label}</span>
        <span className="font-semibold tabular-nums">{v}</span>
      </div>
      <div className={`mt-1 overflow-hidden rounded-full bg-line/70 ${compact ? "h-1" : "h-1.5"}`} role="img" aria-label={`${label} score ${v} out of 100`}>
        <div className="bar-grow h-full origin-left rounded-full bg-accent" style={{ width: `${v}%` }} />
      </div>
    </div>
  );
}
