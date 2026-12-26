/** Drawing of a processor package with its rating on the lid. */
export function ChipArt({ rating, maker, className = "" }: { rating: number; maker: string; className?: string }) {
  const pins = Array.from({ length: 9 }, (_, i) => 42 + i * 14.5);
  return (
    <svg viewBox="0 0 200 200" className={className} role="img" aria-label={`${maker} processor, rated ${rating.toFixed(1)} out of 100`}>
      <g fill="rgb(var(--muted))" fillOpacity="0.6">
        {pins.map((p) => <g key={p}><rect x={p - 3} y="10" width="6" height="16" rx="2" /><rect x={p - 3} y="174" width="6" height="16" rx="2" /><rect x="10" y={p - 3} width="16" height="6" rx="2" /><rect x="174" y={p - 3} width="16" height="6" rx="2" /></g>)}
      </g>
      <rect x="22" y="22" width="156" height="156" rx="16" fill="rgb(var(--bg2))" stroke="rgb(var(--line))" strokeWidth="1.5" />
      <rect x="44" y="44" width="112" height="112" rx="10" fill="rgb(var(--card))" stroke="rgb(var(--accent))" strokeOpacity="0.55" strokeWidth="1.5" />
      <circle cx="55" cy="55" r="3" fill="rgb(var(--accent))" />
      <text x="100" y="112" textAnchor="middle" fontSize="42" fontWeight="700" fill="rgb(var(--fg))" className="font-display">{rating.toFixed(0)}</text>
      <text x="100" y="134" textAnchor="middle" fontSize="12" fill="rgb(var(--muted))">{maker}</text>
    </svg>
  );
}
