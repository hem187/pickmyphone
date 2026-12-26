"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowDown } from "lucide-react";
import type { RankedChip } from "@/lib/chips";
import { SearchInput } from "./ui/SearchInput";

export type ChipRow = RankedChip & { phoneCount: number };
type Key = "rating" | "gb6Single" | "gb6Multi" | "graphics" | "antutu" | "year";
const COLS: { key: Key; label: string; hint: string }[] = [
  { key: "rating", label: "Rating", hint: "Our 0-100 rating" },
  { key: "gb6Single", label: "Single-core", hint: "Geekbench 6 single-core" },
  { key: "gb6Multi", label: "Multi-core", hint: "Geekbench 6 multi-core" },
  { key: "graphics", label: "Graphics", hint: "Graphics part of the AnTuTu score" },
  { key: "antutu", label: "AnTuTu", hint: "AnTuTu total score" },
  { key: "year", label: "Year", hint: "First year on sale" },
];
const num = (n: number | null) => (n === null ? "Not tested" : new Intl.NumberFormat("en-IN").format(n));

export function ChipTable({ chips }: { chips: ChipRow[] }) {
  const [q, setQ] = useState("");
  const [maker, setMaker] = useState<string | null>(null);
  const [sort, setSort] = useState<Key>("rating");
  const makers = useMemo(() => Array.from(new Set(chips.map((c) => c.maker))).sort(), [chips]);
  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return chips
      .filter((c) => (!t || c.name.toLowerCase().includes(t) || c.maker.toLowerCase().includes(t)) && (!maker || c.maker === maker))
      .sort((a, b) => (b[sort] ?? -1) - (a[sort] ?? -1) || a.rank - b.rank);
  }, [chips, q, maker, sort]);
  const chipClass = (on: boolean) => `rounded-full border px-3 py-1.5 text-sm ${on ? "border-accent bg-accent/15 font-semibold" : "border-line text-muted hover:text-fg"}`;

  return (
    <div>
      <SearchInput id="chip-search" label="Search processors" value={q} onChange={setQ} examples={["Search a processor", "Try “Dimensity”", "Try “Snapdragon 8”"]} className="max-w-md" />
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Filter by maker">
        <button onClick={() => setMaker(null)} aria-pressed={!maker} className={chipClass(!maker)}>All makers</button>
        {makers.map((m) => <button key={m} onClick={() => setMaker(maker === m ? null : m)} aria-pressed={maker === m} className={chipClass(maker === m)}>{m}</button>)}
      </div>
      <p className="mt-5 text-sm text-muted" aria-live="polite">{list.length} processor{list.length === 1 ? "" : "s"}</p>
      {list.length === 0 ? (
        <div className="mt-4 rounded-3xl border border-line bg-card/75 p-10 text-center">
          <p className="text-lg font-semibold">No processors match that search.</p>
          <button onClick={() => { setQ(""); setMaker(null); }} className="mt-4 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Show all processors</button>
        </div>
      ) : (
        <div className="relative mt-3 overflow-x-auto rounded-3xl border border-line bg-card/75">
          <table className="w-full text-left text-sm sm:min-w-[860px]">
            <caption className="sr-only">Mobile processors ranked by performance</caption>
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th scope="col" className="py-3 pl-4 pr-2 font-medium">Rank</th>
                <th scope="col" className="px-2 py-3 font-medium">Processor</th>
                {COLS.map((c) => (
                  <th key={c.key} scope="col" aria-sort={sort === c.key ? "descending" : "none"} className={`px-3 py-1 text-right font-medium ${c.key === "rating" ? "" : "hidden sm:table-cell"}`}>
                    <button onClick={() => setSort(c.key)} title={c.hint} className={`inline-flex items-center gap-1 whitespace-nowrap py-2 hover:text-fg ${sort === c.key ? "font-semibold text-fg" : ""}`}>
                      {c.label}{sort === c.key && <ArrowDown size={12} aria-hidden="true" />}
                    </button>
                  </th>
                ))}
                <th scope="col" className="hidden py-3 pl-3 pr-4 text-right font-medium sm:table-cell">Phones</th>
              </tr>
            </thead>
            <tbody className="tabular-nums">
              {list.map((c) => (
                <tr key={c.id} className="border-b border-line/50 last:border-0 hover:bg-bg2/60">
                  <td className={`py-3 pl-4 pr-2 font-display ${c.rank <= 3 ? "text-3xl font-bold text-accent" : "text-xl text-muted"}`}>{c.rank}</td>
                  <th scope="row" className="px-2 py-3 font-normal">
                    <Link href={`/processors/${c.id}`} className="text-base font-semibold hover:underline">{c.name}</Link>
                    <span className="block text-xs text-muted">{c.maker} · {c.label}</span>
                  </th>
                  <td className="px-3 py-3 text-right">
                    <span className="font-semibold">{c.rating.toFixed(1)}</span> <span className="text-xs text-muted">{c.grade}</span>
                    <span className="mt-1 block h-1 w-full min-w-16 overflow-hidden rounded-full bg-line/70" aria-hidden="true"><span className="block h-full rounded-full bg-accent" style={{ width: `${c.rating}%` }} /></span>
                  </td>
                  <td className="hidden px-3 py-3 text-right sm:table-cell">{num(c.gb6Single)}</td>
                  <td className="hidden px-3 py-3 text-right sm:table-cell">{num(c.gb6Multi)}</td>
                  <td className={`hidden px-3 py-3 text-right sm:table-cell ${c.graphics === null ? "text-muted" : ""}`}>{num(c.graphics)}</td>
                  <td className={`hidden px-3 py-3 text-right sm:table-cell ${c.antutu === null ? "text-muted" : ""}`}>{num(c.antutu)}</td>
                  <td className="hidden px-3 py-3 text-right sm:table-cell">{c.year}</td>
                  <td className="hidden py-3 pl-3 pr-4 text-right sm:table-cell">{c.phoneCount || "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
