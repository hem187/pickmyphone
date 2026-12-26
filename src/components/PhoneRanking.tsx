"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "framer-motion";
import { inr } from "@/lib/format";
import { PhoneArt } from "./PhoneArt";
import { Tabs } from "./ui/Tabs";

export type RankKey = "overall" | "performance" | "camera" | "battery" | "display" | "value";
export interface RankingItem { id: string; brand: string; model: string; color: string; imageUrl?: string; launch: string; priceInr: number; chipset: string; chipId?: string; inStock: boolean; retired?: boolean; scores: Record<RankKey, number> }

const TABS: { key: RankKey; label: string; about: string }[] = [
  { key: "overall", label: "Overall", about: "A balance of speed, camera, battery, display, software, build and charging, with a little weight on value." },
  { key: "performance", label: "Performance", about: "Chip benchmarks, plus memory and our cooling estimate." },
  { key: "camera", label: "Camera", about: "Our estimate from the camera hardware and how the brand's photos usually turn out. Not a lab test." },
  { key: "battery", label: "Battery", about: "Battery size and our estimate of how long it lasts in use." },
  { key: "display", label: "Display", about: "Panel type, smoothness, brightness and sharpness." },
  { key: "value", label: "Value", about: "How much better a phone is than others at a similar price." },
];
const BANDS: { label: string; min: number; max: number }[] = [
  { label: "Any price", min: 0, max: Infinity },
  { label: "Under ₹20,000", min: 0, max: 20000 },
  { label: "₹20,000 to ₹35,000", min: 20000, max: 35000 },
  { label: "₹35,000 to ₹60,000", min: 35000, max: 60000 },
  { label: "₹60,000 to ₹1,00,000", min: 60000, max: 100000 },
  { label: "Above ₹1,00,000", min: 100000, max: Infinity },
];
const PAGE = 25;

export function PhoneRanking({ items }: { items: RankingItem[] }) {
  const [by, setBy] = useState<RankKey>("overall");
  const [band, setBand] = useState(0);
  const [stock, setStock] = useState(true);
  const [shown, setShown] = useState(PAGE);
  const tab = TABS.find((t) => t.key === by)!;
  const list = useMemo(() => {
    const b = BANDS[band];
    return items.filter((i) => i.priceInr >= b.min && i.priceInr < b.max && (!stock || (i.inStock && !i.retired))).sort((a, z) => z.scores[by] - a.scores[by] || a.priceInr - z.priceInr);
  }, [items, by, band, stock]);
  const reset = <T,>(set: (v: T) => void) => (v: T) => { set(v); setShown(PAGE); };

  return (
    <div>
      <Tabs label="Rank phones by" items={TABS} value={by} onChange={reset(setBy)} />
      <p className="mt-4 text-muted">{tab.about}</p>
      <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div>
          <label htmlFor="band" className="sr-only">Price range</label>
          <select id="band" value={band} onChange={(e) => reset(setBand)(+e.target.value)} className="rounded-full border border-line bg-card/75 px-4 py-3">{BANDS.map((b, i) => <option key={b.label} value={i}>{b.label}</option>)}</select>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={stock} onChange={(e) => reset(setStock)(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" /> Only phones in stock</label>
        <p className="text-sm text-muted" aria-live="polite">{list.length} phone{list.length === 1 ? "" : "s"}</p>
      </div>
      <ol className="mt-4 divide-y divide-line/60 overflow-hidden rounded-3xl border border-line bg-card/75">
        {list.slice(0, shown).map((p, i) => (
          <motion.li layout="position" transition={{ type: "spring", stiffness: 260, damping: 32 }} key={p.id} className="grid grid-cols-[1.75rem_2.25rem_1fr_auto] items-center gap-3 px-4 py-3 hover:bg-bg2/60 sm:grid-cols-[2.5rem_2.5rem_1.4fr_1.2fr_7rem_9rem] sm:px-6">
            <span className={`font-display tabular-nums ${i < 3 ? "text-3xl font-bold text-accent" : "text-xl text-muted"}`}>{i + 1}</span>
            <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-14 w-auto" />
            <div className="min-w-0">
              <Link href={`/phone/${p.id}`} className="text-lg font-semibold leading-tight hover:underline">{p.model}</Link>
              <p className="text-sm text-muted">{p.brand} · {new Date(p.launch + "-01T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" })}{p.retired ? " · older model" : p.inStock ? "" : " · out of stock"}<span className="sm:hidden"> · {inr(p.priceInr)}</span></p>
            </div>
            <p className="hidden text-sm text-muted sm:block">{p.chipId ? <Link href={`/processors/${p.chipId}`} className="hover:text-fg hover:underline">{p.chipset}</Link> : p.chipset}</p>
            <p className="hidden text-right tabular-nums sm:block">{inr(p.priceInr)}</p>
            <div className="w-16 text-right sm:w-auto">
              <span className="font-display text-2xl font-bold tabular-nums">{p.scores[by].toFixed(by === "overall" ? 1 : 0)}</span>
              <span className="mt-1 block h-1 overflow-hidden rounded-full bg-line/70" aria-hidden="true"><span className="block h-full rounded-full bg-accent" style={{ width: `${p.scores[by] * (by === "overall" ? 10 : 1)}%` }} /></span>
            </div>
          </motion.li>
        ))}
      </ol>
      {list.length > shown && <button onClick={() => setShown(shown + PAGE)} className="mt-4 rounded-full border border-line px-5 py-2.5 text-sm font-semibold hover:bg-fg/10">Show {Math.min(PAGE, list.length - shown)} more</button>}
    </div>
  );
}
