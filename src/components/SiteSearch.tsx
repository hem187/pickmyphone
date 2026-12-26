"use client";
import { useMemo, useRef, useState } from "react";
import { inr } from "@/lib/format";
import { fullName } from "./name";
import { loadIndex } from "./siteIndex";
import { useRouter } from "next/navigation";
import { Search, X } from "lucide-react";

interface SearchEntry { href: string; name: string; key: string; detail: string; kind: "Phones" | "Processors" }

/** Search over every phone and processor, opened from the header. The list is fetched the first time it opens. */
export function SiteSearch() {
  const [index, setIndex] = useState<SearchEntry[] | "failed" | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const router = useRouter();
  const [q, setQ] = useState("");
  const [at, setAt] = useState(0);
  const found = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length || !Array.isArray(index)) return [];
    const hits = index.filter((e) => words.every((w) => e.key.includes(w)));
    return (["Phones", "Processors"] as const).flatMap((k) => hits.filter((e) => e.kind === k).slice(0, 6));
  }, [q, index]);
  const load = () => {
    if (Array.isArray(index)) return;
    loadIndex().then(({ phones, chips }) => setIndex([
      ...phones.map((p) => ({ href: `/phone/${p.id}`, name: fullName(p), key: `${p.brand} ${p.model}`.toLowerCase(), detail: inr(p.priceInr), kind: "Phones" as const })),
      ...chips.map((c) => ({ href: `/processors/${c.id}`, name: c.name, key: c.name.toLowerCase(), detail: `Rated ${c.rating.toFixed(1)}/100`, kind: "Processors" as const })),
    ]), () => setIndex("failed"));
  };
  const open = () => { load(); setQ(""); setAt(0); dialog.current?.showModal(); };
  const go = (href: string) => { dialog.current?.close(); router.push(href); };

  return (
    <>
      <button onClick={open} onPointerEnter={load} aria-label="Search phones and processors" className="grid h-10 w-10 place-items-center rounded-full text-muted hover:text-fg"><Search size={18} /></button>
      <dialog ref={dialog} aria-label="Search" onClick={(e) => { if (e.target === e.currentTarget) e.currentTarget.close(); }}
        className="mx-auto mb-auto mt-[10vh] w-[calc(100%-2rem)] max-w-xl rounded-3xl border border-line bg-card p-0 text-fg shadow-2xl backdrop:bg-black/60">
        <form onSubmit={(e) => { e.preventDefault(); if (found[at]) go(found[at].href); else if (q.trim()) go(`/explore?q=${encodeURIComponent(q.trim())}`); }} className="flex items-center gap-3 border-b border-line px-5">
          <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <input autoFocus role="combobox" aria-expanded={found.length > 0} aria-controls="site-search-list" aria-activedescendant={found[at] ? `site-search-${at}` : undefined} aria-label="Search phones and processors" placeholder="Phone or processor name" value={q}
            onChange={(e) => { setQ(e.target.value); setAt(0); }}
            onKeyDown={(e) => { const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (d && found.length) { e.preventDefault(); setAt((at + d + found.length) % found.length); } }}
            style={{ outline: "none" }} className="h-14 w-full bg-transparent text-lg" />
          <button type="button" onClick={() => dialog.current?.close()} aria-label="Close search" className="grid h-10 w-10 shrink-0 place-items-center rounded-full text-muted hover:text-fg"><X size={18} /></button>
        </form>
        <ul id="site-search-list" role="listbox" aria-label="Results" className="max-h-[60vh] overflow-y-auto p-2">
          {found.map((e, i) => (
            <li key={e.href} id={`site-search-${i}`} role="option" aria-selected={i === at} onClick={() => go(e.href)} onPointerEnter={() => setAt(i)}
              className={`flex cursor-pointer items-baseline justify-between gap-4 rounded-2xl px-4 py-3 ${i === at ? "bg-bg2" : ""}`}>
              <span><span className="font-semibold">{e.name}</span>{e.kind === "Processors" && <span className="ml-2 text-xs text-muted">Processor</span>}</span>
              <span className="shrink-0 text-sm tabular-nums text-muted">{e.detail}</span>
            </li>
          ))}
        </ul>
        {q.trim() && !found.length && <p className="px-6 pb-6 pt-2 text-muted">{index === null ? "Loading the list" : index === "failed" ? "The list could not be loaded. Press Enter to search all phones." : `Nothing found for “${q.trim()}”.`}</p>}
      </dialog>
    </>
  );
}
