"use client";
import { useEffect, useMemo, useState } from "react";
import type { Phone } from "@/lib/types";
import { inr } from "@/lib/format";
import { PhoneTile, type TilePhone } from "./PhoneTile";
import { HoverGrid } from "./ui/HoverGrid";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { SearchInput } from "./ui/SearchInput";

type Sort = "newest" | "overall" | "price-asc" | "price-desc" | "performance" | "camera" | "battery" | "display";
/** Only what a tile and the filters need, so a list of a thousand phones stays quick to load. */
export interface ListPhone extends TilePhone, Pick<Phone, "launch" | "chipset" | "batteryMah" | "foldable"> { chipMaker?: string; maxRam: number; maxStorage: number; sizeIn: number; mainMp: number; fiveG: boolean }
export interface ListItem { phone: ListPhone; rating: number; scores: { performance: number; camera: number; battery: number; display: number } }
const PAGE = 40;
const BRANDS = 18;

const EMPTY = { ram: "0", storage: "0", battery: "0", size: "any", chip: "any", launch: "any", stock: "any" };
type Filters = typeof EMPTY;
const FIELDS: { key: keyof Filters; label: string; options: [value: string, label: string][] }[] = [
  { key: "ram", label: "Memory (RAM)", options: [["0", "Any"], ["8", "8GB or more"], ["12", "12GB or more"], ["16", "16GB or more"]] },
  { key: "storage", label: "Storage", options: [["0", "Any"], ["256", "256GB or more"], ["512", "512GB or more"], ["1024", "1TB"]] },
  { key: "battery", label: "Battery", options: [["0", "Any"], ["5000", "5,000mAh or more"], ["6000", "6,000mAh or more"], ["7000", "7,000mAh or more"]] },
  { key: "size", label: "Screen size", options: [["any", "Any"], ["small", "Up to 6.4″"], ["medium", "6.4″ to 6.7″"], ["large", "Over 6.7″"], ["fold", "Folding"]] },
  { key: "chip", label: "Processor maker", options: [["any", "Any"], ...["Apple", "Google", "MediaTek", "Qualcomm", "Samsung", "Unisoc"].map((m): [string, string] => [m, m])] },
  { key: "launch", label: "Launched", options: [["any", "Any time"], ["2026", "2026"], ["2025", "2025"], ["2024", "2024"], ["2023", "2023"], ["2022", "2022"], ["older", "2021 or earlier"]] },
  { key: "stock", label: "Availability", options: [["any", "All phones"], ["sold", "Hide older models"], ["in", "In stock when checked"]] },
];
const fits = (p: ListPhone, f: Filters) =>
  p.maxRam >= +f.ram && p.maxStorage >= +f.storage && p.batteryMah >= +f.battery &&
  (f.size === "any" || (f.size === "fold" ? !!p.foldable : !p.foldable && (f.size === "small" ? p.sizeIn <= 6.4 : f.size === "medium" ? p.sizeIn > 6.4 && p.sizeIn <= 6.7 : p.sizeIn > 6.7))) &&
  (f.chip === "any" || p.chipMaker === f.chip) && (f.launch === "any" || (f.launch === "older" ? p.launch < "2022" : p.launch.startsWith(f.launch))) && (f.stock === "any" || (!p.retired && (f.stock === "sold" || p.inStock !== false)));

export function PhoneList({ items, initialQuery = "" }: { items: ListItem[]; initialQuery?: string }) {
  const [q, setQ] = useState(initialQuery);
  const [brands, setBrands] = useState<string[]>([]);
  const [max, setMax] = useState(200000);
  const [sort, setSort] = useState<Sort>("newest");
  const [only5g, setOnly5g] = useState(false);
  const [open, setOpen] = useState(false); // filter panel on small screens
  const [more, setMore] = useState(false);
  const [f, setF] = useState<Filters>(EMPTY);
  const [shown, setShown] = useState(PAGE);
  const extra = FIELDS.filter((x) => f[x.key] !== EMPTY[x.key]).length;
  const [everyBrand, setEveryBrand] = useState(false);
  // Brands with the most phones come first; the long tail opens on request.
  const allBrands = useMemo(() => {
    const n = new Map<string, number>();
    for (const i of items) n.set(i.phone.brand, (n.get(i.phone.brand) ?? 0) + 1);
    return Array.from(n.keys()).sort((a, b) => n.get(b)! - n.get(a)! || a.localeCompare(b));
  }, [items]);
  const shownBrands = everyBrand ? allBrands : allBrands.filter((b, i) => i < BRANDS || brands.includes(b));

  const list = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const found = items.filter(({ phone: p }) => words.every((w) => `${p.brand} ${p.model} ${p.chipset}`.toLowerCase().includes(w)) && (!brands.length || brands.includes(p.brand)) && (max >= 200000 || p.priceInr <= max) && (!only5g || p.fiveG) && fits(p, f));
    const key = (i: ListItem) => ({ newest: -Number(i.phone.launch.replace("-", "")), overall: -i.rating, "price-asc": i.phone.priceInr, "price-desc": -i.phone.priceInr, performance: -i.scores.performance, camera: -i.scores.camera, battery: -i.scores.battery, display: -i.scores.display })[sort];
    return [...found].sort((a, b) => key(a) - key(b));
  }, [items, q, brands, max, sort, only5g, f]);

  useEffect(() => setShown(PAGE), [list]);

  const reset = () => { setBrands([]); setMax(200000); setOnly5g(false); setF(EMPTY); };
  const active = brands.length + (max < 200000 ? 1 : 0) + (only5g ? 1 : 0) + extra;
  const pill = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm transition-colors ${on ? "border-accent bg-accent/15 font-semibold" : "border-line text-muted hover:border-muted hover:text-fg"}`;

  return (
    <div className="lg:grid lg:grid-cols-[17rem_1fr] lg:items-start lg:gap-8">
      <div className="lg:sticky lg:top-20">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="filters" className="flex w-full items-center justify-center gap-2 rounded-full border border-line bg-card px-4 py-3 font-semibold lg:hidden">
          <SlidersHorizontal size={17} aria-hidden="true" /> {open ? "Hide filters" : active ? `Filters (${active})` : "Filters"}
        </button>
        <div id="filters" className={`${open ? "block" : "hidden"} mt-3 rounded-3xl border border-line bg-card/75 p-5 lg:mt-0 lg:block lg:max-h-[calc(100vh-6.5rem)] lg:overflow-y-auto`}>
          <div className="flex h-7 items-center justify-between">
            <h2 className="text-lg font-semibold">Filters</h2>
            {active > 0 && <button onClick={reset} className="rounded-full px-2 py-1 text-sm font-semibold text-accent">Clear all</button>}
          </div>
          <div className="mt-5">
            <label htmlFor="max" className="flex justify-between text-sm"><span className="font-semibold">Highest price</span><span className="tabular-nums text-muted">{max >= 200000 ? "Any" : inr(max)}</span></label>
            <input id="max" type="range" min={8000} max={200000} step={1000} value={max} onChange={(e) => setMax(+e.target.value)} className="mt-3 block w-full accent-[rgb(var(--accent))]" />
          </div>
          <div className="mt-6" role="group" aria-labelledby="brand-label">
            <p id="brand-label" className="text-sm font-semibold">Brand</p>
            <div className="mt-3 flex flex-wrap gap-2">
              {shownBrands.map((b) => <button key={b} onClick={() => setBrands((x) => (x.includes(b) ? x.filter((y) => y !== b) : [...x, b]))} aria-pressed={brands.includes(b)} className={pill(brands.includes(b))}>{b}</button>)}
              {allBrands.length > BRANDS && <button onClick={() => setEveryBrand(!everyBrand)} aria-expanded={everyBrand} className="rounded-full px-3 py-1.5 text-sm font-semibold text-accent">{everyBrand ? "Fewer brands" : `${allBrands.length - BRANDS} more`}</button>}
            </div>
          </div>
          <label className="mt-6 flex cursor-pointer items-center justify-between text-sm font-semibold">5G phones only <input type="checkbox" checked={only5g} onChange={(e) => setOnly5g(e.target.checked)} className="h-5 w-5 accent-[rgb(var(--accent))]" /></label>
          <button onClick={() => setMore(!more)} aria-expanded={more} aria-controls="more-filters" className="mt-5 flex w-full items-center justify-between border-t border-line pt-4 text-sm font-semibold">
            {extra ? `More filters (${extra})` : "More filters"} <ChevronDown size={17} aria-hidden="true" className={`transition-transform ${more ? "rotate-180" : ""}`} />
          </button>
          {more && (
            <div id="more-filters" className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-1">
              {FIELDS.map((x) => (
                <div key={x.key}>
                  <label htmlFor={`f-${x.key}`} className="text-sm text-muted">{x.label}</label>
                  <select id={`f-${x.key}`} value={f[x.key]} onChange={(e) => setF({ ...f, [x.key]: e.target.value })} className="mt-1 block w-full rounded-full border border-line bg-card px-3 py-2 text-sm">{x.options.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="mt-4 min-w-0 lg:mt-0">
        <SearchInput id="search" label="Search phones" value={q} onChange={setQ} examples={["Search by name, brand or chip", "Try “Snapdragon”", "Try “Pixel”"]} />
        <div className="mt-4 flex items-center justify-between gap-4">
          <p className="text-muted" aria-live="polite">{list.length} phone{list.length === 1 ? "" : "s"}</p>
          <div>
            <label htmlFor="sort" className="sr-only">Sort by</label>
            <select id="sort" value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="rounded-full border border-line bg-card px-4 py-2.5 text-sm font-semibold">
              <option value="newest">Newest first</option><option value="overall">Overall rating</option><option value="price-asc">Price: low to high</option><option value="price-desc">Price: high to low</option>
              <option value="performance">Best performance</option><option value="camera">Best camera</option><option value="battery">Best battery</option><option value="display">Best display</option>
            </select>
          </div>
        </div>
        {list.length === 0 ? (
          <div className="mt-4 rounded-3xl border border-line bg-card/75 p-10 text-center">
            <p className="text-lg font-semibold">No phones match your search and filters.</p>
            <button onClick={() => { setQ(""); reset(); }} className="mt-4 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Show all phones</button>
          </div>
        ) : (
          <HoverGrid className="-mx-2 mt-2 grid sm:grid-cols-2">
            {list.slice(0, shown).map(({ phone: p, rating }) => <PhoneTile key={p.id} phone={p} rating={rating} detail={`${p.chipset}, ${p.batteryMah}mAh, ${p.mainMp}MP`} />)}
          </HoverGrid>
        )}
        {list.length > shown && <div className="mt-6 text-center"><button onClick={() => setShown(shown + PAGE)} className="rounded-full border border-line bg-card px-6 py-3 text-sm font-semibold hover:border-accent">Show {Math.min(PAGE, list.length - shown)} more</button></div>}
      </div>
    </div>
  );
}
