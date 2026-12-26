"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Link2, Plus, X } from "lucide-react";
import type { Phone } from "@/lib/types";
import { MAX_COMPARE, useStore } from "./Store";
import { SearchInput } from "./ui/SearchInput";
import { fullName } from "./name";
import { loadIndex, type IndexPhone } from "./siteIndex";
import { PhoneArt } from "./PhoneArt";
import { inr } from "@/lib/format";
import { COMPARE_ROWS, rowDiffers, winners } from "@/lib/compareRows";

/** `initial` holds the phones named in the address. Others are fetched when they are added. */
export function CompareClient({ initial }: { initial: Phone[] }) {
  const { compare, toggleCompare, setCompare, ready } = useStore();
  const [onlyDiff, setOnlyDiff] = useState(false);
  const [copied, setCopied] = useState(false);
  const [q, setQ] = useState("");
  const [seeded, setSeeded] = useState(false);
  const [phones, setPhones] = useState(initial);
  const [index, setIndex] = useState<IndexPhone[]>([]);
  const [failed, setFailed] = useState(false);
  // A shared link replaces the current selection, so both people see the same phones.
  useEffect(() => { if (ready && !seeded) { setSeeded(true); if (initial.length) setCompare(initial.map((p) => p.id)); } }, [ready, seeded]); // eslint-disable-line react-hooks/exhaustive-deps
  const missing = compare.filter((id) => !phones.some((p) => p.id === id)).join(",");
  useEffect(() => {
    if (!ready || !seeded || !missing) return;
    let current = true;
    setFailed(false);
    fetch(`/api/phones?ids=${encodeURIComponent(missing)}`).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status))))).then(({ phones: got }: { phones: Phone[] }) => {
      if (!current) return;
      setPhones((all) => [...all, ...got.filter((g) => !all.some((p) => p.id === g.id))]);
      const gone = missing.split(",").filter((id) => !got.some((g) => g.id === id));
      if (gone.length) setCompare(compare.filter((id) => !gone.includes(id))); // saved earlier, no longer in the list
    }, () => { if (current) setFailed(true); });
    return () => { current = false; };
  }, [ready, seeded, missing]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { loadIndex().then((x) => setIndex(x.phones), () => setFailed(true)); }, []);
  const chosen = compare.map((id) => phones.find((p) => p.id === id)).filter((p): p is Phone => !!p);
  const results = useMemo(() => { const words = q.toLowerCase().split(/\s+/).filter(Boolean); return words.length ? index.filter((p) => !compare.includes(p.id) && words.every((w) => `${p.brand} ${p.model}`.toLowerCase().includes(w))).slice(0, 6) : []; }, [q, index, compare]);

  const rows = COMPARE_ROWS.filter((r) => !onlyDiff || rowDiffers(r, chosen));
  const copy = async () => {
    const link = `${location.origin}/compare?ids=${chosen.map((p) => p.id).join(",")}`;
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt("Copy this link", link); }
  };

  return (
    <div>
      <div className="relative max-w-lg">
        <SearchInput id="cmp-search" label={`Add a phone (${chosen.length} of ${MAX_COMPARE})`} disabled={chosen.length >= MAX_COMPARE} value={q} onChange={setQ} examples={chosen.length >= MAX_COMPARE ? ["Remove a phone to add another"] : [`Add a phone (${chosen.length} of ${MAX_COMPARE})`]} />
        {results.length > 0 && <ul className="absolute inset-x-0 top-full z-20 mt-2 divide-y divide-line/60 overflow-hidden rounded-3xl border border-line bg-card shadow-2xl">{results.map((p) => <li key={p.id}><button onClick={() => { toggleCompare(p.id); setQ(""); }} className="flex w-full items-center justify-between px-4 py-3 text-left hover:bg-bg2"><span>{fullName(p)} <span className="text-muted">· {inr(p.priceInr)}</span></span><Plus size={16} /></button></li>)}</ul>}
      </div>

      {failed && <p className="mt-4 text-sm text-warn" role="alert">Some phones could not be loaded. Check your connection and reload the page.</p>}
      {chosen.length < 2 && missing && !failed ? <p className="mt-8 text-muted" role="status">Loading your phones</p> : chosen.length < 2 ? (
        <div className="mt-8 rounded-3xl border border-line bg-card/70 p-10 text-center">
          <p className="text-lg font-semibold">Pick at least two phones to compare.</p>
          <p className="mt-2 text-muted">Search above, or add phones with the Compare button on any card.</p>
          <Link href="/explore" className="mt-5 inline-block rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Browse phones</Link>
        </div>
      ) : (
        <>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={onlyDiff} onChange={(e) => setOnlyDiff(e.target.checked)} className="h-4 w-4 accent-[rgb(var(--accent))]" /> Show only differences</label>
          <button onClick={copy} className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">{copied ? <Check size={15} /> : <Link2 size={15} />} <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span></button>
        </div>

        {/* Mobile view: label above equal side-by-side columns so nothing is cut off */}
        <div className="mt-4 pb-8 md:hidden">
          <div className="grid grid-cols-2 gap-2.5">
            {chosen.map((p) => (
              <div key={p.id} className="relative rounded-2xl border border-line bg-card p-3">
                <button onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.model}`} className="absolute right-2 top-2 rounded-full p-1 text-muted hover:text-fg"><X size={15} /></button>
                <div className="mx-auto mb-2.5 flex h-24 w-20 items-center justify-center rounded-xl bg-bg2 p-2">
                  <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} className="h-20 w-auto" />
                </div>
                <p className="text-[11px] text-muted">{p.brand}</p>
                <Link href={`/phone/${p.id}`} className="block font-display text-sm font-semibold leading-snug hover:underline">{p.model}</Link>
              </div>
            ))}
          </div>

          <div className="mt-4 divide-y divide-line/60 overflow-hidden rounded-3xl border border-line bg-card">
            {rows.length === 0 && <p className="p-5 text-center text-sm text-muted">These phones are the same in every row.</p>}
            {rows.map((r) => {
              const win = winners(r, chosen);
              return (
                <div key={r.label} className="p-3.5">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{r.label}</p>
                  <div className="grid grid-cols-2 gap-2">
                    {chosen.map((p, i) => (
                      <div key={p.id} className={`rounded-2xl p-2.5 text-[13px] leading-snug ${win[i] ? "border border-accent/35 bg-accent/10 font-semibold" : "bg-bg2/60"}`}>
                        {chosen.length > 2 && <span className="mb-1 block truncate text-[10px] font-medium uppercase tracking-wide text-muted">{p.model}</span>}
                        <span className="break-words">{r.value(p)}</span>
                        {win[i] && <span className="mt-1.5 inline-block rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Best</span>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Desktop view: full side-by-side table */}
        <div className="mt-4 hidden overflow-x-auto rounded-3xl border border-line bg-card md:block">
          <table style={{ minWidth: 160 + chosen.length * 200 }} className="w-full border-collapse text-sm">
            <thead><tr>
              <th className="sticky left-0 z-10 w-40 bg-card p-4 text-left font-normal text-muted"><span className="sr-only">Feature</span></th>
              {chosen.map((p) => (
                <th key={p.id} className="p-4 text-left align-top">
                  <div className="flex items-start justify-between gap-2">
                    <div><div className="mb-3 w-24 rounded-2xl bg-bg2 p-3"><PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} className="mx-auto h-28 w-auto" /></div>
                      <p className="text-xs font-normal text-muted">{p.brand}</p><Link href={`/phone/${p.id}`} className="font-display text-xl font-semibold leading-tight hover:underline">{p.model}</Link></div>
                    <button onClick={() => toggleCompare(p.id)} aria-label={`Remove ${p.model}`} className="text-muted hover:text-fg"><X size={16} /></button>
                  </div>
                </th>))}
            </tr></thead>
            <tbody>
              {rows.length === 0 && <tr><td colSpan={chosen.length + 1} className="p-6 text-muted">These phones are the same in every row.</td></tr>}
              {rows.map((r) => {
                const win = winners(r, chosen);
                return (
                  <tr key={r.label} className="border-t border-line/60">
                    <th scope="row" className="sticky left-0 z-10 bg-card p-4 text-left align-top font-normal text-muted">{r.label}</th>
                    {chosen.map((p, i) => (
                      <td key={p.id} className={`p-4 align-top ${win[i] ? "bg-accent/10 font-semibold" : ""}`}>{r.value(p)}{win[i] && <span className="mt-1 inline-block rounded-full bg-accent/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-accent">Best</span>}</td>))}
                  </tr>);
              })}
            </tbody>
          </table>
        </div>
        </>
      )}
    </div>
  );
}
