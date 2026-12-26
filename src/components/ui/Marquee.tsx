/** Endless row that pauses on hover or keyboard focus (Aceternity's Infinite Moving Cards). The second copy is hidden from assistive tech. */
export function Marquee({ children, seconds = 60, label }: { children: React.ReactNode; seconds?: number; label: string }) {
  return (
    <div className="marquee overflow-hidden" role="region" aria-label={label}>
      <div className="marquee-track flex w-max" style={{ animationDuration: `${seconds}s` }}>
        <div className="flex shrink-0">{children}</div>
        <div className="marquee-copy flex shrink-0" aria-hidden="true" inert>{children}</div>
      </div>
    </div>
  );
}
