"use client";
import { useEffect, useRef, useState } from "react";
import { inr } from "@/lib/format";
import type { PricePoint } from "@/lib/priceHistory";

const DAY = 86400000, H = 260, TOP = 18, BOTTOM = 30, LEFT = 52, RIGHT = 18;
const time = (d: string) => Date.parse(d + "T00:00:00Z");
const day = (d: string) => new Date(time(d)).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
/** An out-of-stock price has no date of its own, only the day we looked. */
const when = (x: PricePoint) => (x.kind === "last" ? `Checked ${day(x.date)}` : day(x.date));
const what = (x: PricePoint) => ({
  launch: "Launch price", sale: "Went on sale", offer: "Festival sale price", check: "Price seen", last: "Last price seen, out of stock",
  change: x.before ? `${x.priceInr > x.before ? "Went up" : "Went down"} from ${inr(x.before)}` : "Price change",
})[x.kind];

/** ₹12.5k, ₹1.35L: enough digits to tell neighbouring grid lines apart */
const axisPrice = (v: number) => (v >= 100000 ? `₹${+(v / 100000).toFixed(2)}L` : `₹${+(v / 1000).toFixed(1)}k`);

/** Round steps that cover the prices, for example 40k, 50k, 60k. */
function priceTicks(lo: number, hi: number): number[] {
  const pad = Math.max((hi - lo) * 0.15, hi * 0.04), a = Math.max(0, lo - pad), b = hi + pad, rough = (b - a) / 4;
  const unit = 10 ** Math.floor(Math.log10(rough)), step = Math.max(1000, unit * ([1, 2, 5, 10].find((m) => m * unit >= rough) ?? 10));
  const out: number[] = [];
  for (let v = Math.floor(a / step) * step; v < b + step; v += step) out.push(v);
  return out;
}
function dateTicks(a: number, b: number, room: number): { t: number; label: string }[] {
  const start = new Date(a), months = (b - a) / (DAY * 30.4);
  const every = [1, 2, 3, 6, 12, 24].find((m) => months / m <= room) ?? 36;
  const out: { t: number; label: string }[] = [];
  for (let i = 1; i < 240; i++) {
    const m = start.getUTCMonth() + i, t = Date.UTC(start.getUTCFullYear(), m, 1);
    if (t > b) break;
    if (m % every === 0) out.push({ t, label: new Date(t).toLocaleDateString("en-IN", every >= 12 ? { year: "numeric", timeZone: "UTC" } : { month: "short", year: "2-digit", timeZone: "UTC" }) });
  }
  return out;
}

export function PriceHistory({ points }: { points: PricePoint[] }) {
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(640);
  const [on, setOn] = useState<number | null>(null);
  useEffect(() => {
    if (!box.current) return;
    const o = new ResizeObserver(([e]) => setW(Math.max(260, e.contentRect.width)));
    o.observe(box.current);
    return () => o.disconnect();
  }, []);

  const t0 = time(points[0].date), t1 = time(points[points.length - 1].date), span = Math.max(t1 - t0, DAY);
  const ys = points.flatMap((p) => [p.priceInr, ...(p.before ? [p.before] : [])]);
  const ticks = priceTicks(Math.min(...ys), Math.max(...ys)), lo = ticks[0], hi = ticks[ticks.length - 1];
  const x = (t: number) => LEFT + 8 + ((t - t0) / span) * (w - LEFT - RIGHT - 16);
  const y = (v: number) => TOP + (1 - (v - lo) / (hi - lo)) * (H - TOP - BOTTOM);
  const at = points.map((p) => ({ x: x(time(p.date)), y: y(p.priceInr) }));
  const months = dateTicks(t0, t0 + span, Math.max(2, Math.floor(w / 110)));
  const dates = months.length > 1 ? months.map((m) => ({ ...m, anchor: "middle" as const })) : [{ t: t0, label: day(points[0].date), anchor: "start" as const }, { t: t1, label: day(points[points.length - 1].date), anchor: "end" as const }];
  const active = on === null ? null : points[on];
  const longGaps = points.some((p, i) => i > 0 && time(p.date) - time(points[i - 1].date) > 45 * DAY);

  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    let best = 0;
    at.forEach((a, i) => { if (Math.hypot(a.x - px, (a.y - py) / 4) < Math.hypot(at[best].x - px, (at[best].y - py) / 4)) best = i; });
    setOn(best);
  };

  const list = (
    <ul className="max-h-72 divide-y divide-line/50 overflow-y-auto" tabIndex={points.length > 5 ? 0 : undefined} aria-label="Recorded prices, newest first">
      {[...points].reverse().map((p, i) => (
        <li key={i} className="flex items-baseline justify-between gap-4 py-2.5">
          <span><span className="block">{what(p)}</span><span className="text-sm text-muted">{when(p)}</span></span>
          <span className="font-semibold tabular-nums">{inr(p.priceInr)}</span>
        </li>
      ))}
    </ul>
  );
  if (points.length < 2) return <div className="mt-3 max-w-md">{list}</div>;

  return (
    <div className="mt-5 grid gap-6 lg:grid-cols-[1fr_300px]">
      <div>
        <div ref={box} className="relative">
          <svg width={w} height={H} className="block max-w-full touch-pan-y" aria-hidden="true" onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setOn(null)}>
            {ticks.map((v) => <g key={v}><line x1={LEFT} x2={w - RIGHT} y1={y(v)} y2={y(v)} className="stroke-line/60" /><text x={LEFT - 8} y={y(v) + 4} textAnchor="end" className="fill-muted text-xs tabular-nums">{axisPrice(v)}</text></g>)}
            {dates.map((d) => <text key={d.t} x={x(d.t)} y={H - 8} textAnchor={d.anchor} className="fill-muted text-xs">{d.label}</text>)}
            {points.slice(1).map((p, i) => {
              const a = at[i], b = at[i + 1], from = p.before ? y(p.before) : b.y, far = time(p.date) - time(points[i].date) > 45 * DAY || p.kind === "last";
              return (
                <g key={i} className="stroke-accent" strokeWidth={2} strokeLinecap="round">
                  <line x1={a.x} y1={a.y} x2={b.x} y2={from} strokeDasharray={far ? "1 6" : undefined} />
                  {p.before && <line x1={b.x} y1={from} x2={b.x} y2={b.y} />}
                </g>
              );
            })}
            {on !== null && <line x1={at[on].x} x2={at[on].x} y1={TOP} y2={H - BOTTOM} className="stroke-muted/60" />}
            {points.map((p, i) => <circle key={i} cx={at[i].x} cy={at[i].y} r={on === i ? 7 : 5} strokeWidth={2} className={p.kind === "last" ? "fill-card stroke-accent" : "fill-accent stroke-card"} />)}
          </svg>
          {active && on !== null && (
            <div className="pointer-events-none absolute z-10 w-44 rounded-xl border border-line bg-card px-3 py-2 text-sm shadow-lg" style={{ left: Math.min(Math.max(at[on].x - 88, 0), w - 176), ...(at[on].y > 110 ? { bottom: H - at[on].y + 14 } : { top: at[on].y + 14 }) }}>
              <p className="font-semibold tabular-nums">{inr(active.priceInr)}</p>
              <p className="text-muted">{what(active)}</p>
              <p className="text-muted">{when(active)}</p>
            </div>
          )}
        </div>
        {longGaps && <p className="mt-2 text-sm text-muted">Dots are recorded prices. A dotted line joins prices recorded far apart, and the price may have moved in between.</p>}
      </div>
      {list}
    </div>
  );
}
