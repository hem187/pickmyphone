"use client";
import Link from "next/link";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ChevronDown } from "lucide-react";
import type { Rec } from "@/lib/types";
import { CAT_LABEL } from "@/lib/types";
import { inr } from "@/lib/format";
import { priceLabel, specRows } from "@/lib/specs";
import { fullName } from "./name";
import { PhoneArt } from "./PhoneArt";
import { ScoreBar } from "./ScoreBar";
import { CompareButton } from "./CompareButton";
import { ChipLink } from "./ChipLink";
import { BuyLinks } from "./BuyLinks";
import { TiltCard } from "./ui/TiltCard";

const RING = 2 * Math.PI * 44;

function MatchRing({ value }: { value: number }) {
  return (
    <div className="relative grid h-24 w-24 shrink-0 place-items-center" role="img" aria-label={`${value} percent match`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90" aria-hidden="true">
        <circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--line))" strokeWidth="7" />
        <motion.circle cx="50" cy="50" r="44" fill="none" stroke="rgb(var(--accent))" strokeWidth="7" strokeLinecap="round" strokeDasharray={RING} initial={{ strokeDashoffset: RING }} whileInView={{ strokeDashoffset: RING * (1 - value / 100) }} viewport={{ once: true }} transition={{ duration: 0.9, ease: "easeOut" }} />
      </svg>
      <p className="text-center"><span className="block font-display text-2xl font-bold leading-none tabular-nums">{value}%</span><span className="text-xs text-muted">match</span></p>
    </div>
  );
}

const verdictStyle = { good: "text-good", ok: "text-muted", warn: "text-warn" } as const;

export function PhoneCard({ rec, rank, highlight, note }: { rec: Rec; rank?: number; highlight?: string; note?: string }) {
  const [open, setOpen] = useState<"why" | "specs" | null>(null);
  const [full, setFull] = useState(false);
  const p = rec.phone;
  const headline = rec.match >= 85 ? "Built for your needs" : rec.match >= 70 ? "A strong fit" : "A reasonable fit";

  return (
    <article className={`glow rounded-[2rem] border bg-card/75 p-4 sm:p-7 ${rank === 1 ? "border-accent/60" : "border-line"}`} aria-label={fullName(p)}>
      {highlight && <p className="mb-3 inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-fg">{highlight}</p>}
      <div className="grid gap-5 sm:grid-cols-[190px_1fr] sm:gap-7">
        <TiltCard className="mx-auto w-full max-w-[190px]"><div className="relative flex items-center justify-center rounded-3xl bg-bg2 py-6">
          {rank && <span className="absolute left-3 top-3 grid h-7 w-7 place-items-center rounded-full bg-fg text-xs font-bold text-bg">{rank}</span>}
          <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt={fullName(p)} className="h-52 w-auto" />
        </div></TiltCard>
        <div className="min-w-0">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-muted">{p.brand}</p>
              <h3 className="font-display text-2xl font-semibold leading-tight">
                <Link href={`/phone/${p.id}`} className="hover:underline">{p.model}</Link>
              </h3>
              <p className="mt-1 text-lg font-semibold tabular-nums">{inr(p.priceInr)} <span className="block text-sm font-normal text-muted">{rec.version ? `${rec.version}, ` : ""}{priceLabel(p)}</span></p>
              {rec.versionNote && <p className="mt-1 text-sm text-warn">{rec.versionNote}</p>}
              <p className="mt-1 text-sm text-muted">Overall rating <span className="font-semibold text-fg">{rec.overall.toFixed(1)}/10</span></p>
            </div>
            <MatchRing value={rec.match} />
          </div>
          <p className="mt-3 font-semibold text-accent">{headline}</p>

          <div className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 sm:grid-cols-4">
            <ScoreBar label="Performance" value={rec.scores.performance} />
            <ScoreBar label="Camera" value={rec.scores.camera} />
            <ScoreBar label="Battery" value={rec.scores.battery} />
            <ScoreBar label="Display" value={rec.scores.display} />
          </div>

          <ul className="mt-4 flex flex-wrap gap-2 text-sm">
            <li className="rounded-full bg-bg2 px-3 py-1.5"><ChipLink chipset={p.chipset} /></li>
            {[`${p.display.sizeIn}″ ${p.display.type} ${p.display.hz}Hz`, `${p.batteryMah}mAh · ${p.chargeW}W`, `${p.camera.mainMp}MP${p.camera.ois ? " OIS" : ""} camera`, `${Math.max(...p.ramOptions)}GB RAM max`].map((t) => (
              <li key={t} className="rounded-full bg-bg2 px-3 py-1.5">{t}</li>
            ))}
          </ul>
        </div>
      </div>

      <div className="mt-5 grid gap-5 md:grid-cols-2">
        <div>
          <h4 className="font-semibold">Why we recommend it</h4>
          <ul className="mt-2 space-y-1.5 text-sm">
            {rec.reasons.map((r) => <li key={r} className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-good" />{r}</li>)}
          </ul>
          <p className="mt-3 flex gap-2 rounded-xl bg-bg2 p-3 text-sm text-muted"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />{rec.tradeoff}</p>
          {note && <p className="mt-3 text-sm text-accent">{note}</p>}
        </div>
        <div className="grid gap-4 sm:grid-cols-2 md:grid-cols-1">
          <div>
            <h4 className="font-semibold">Strengths</h4>
            <ul className="mt-2 space-y-1 text-sm text-muted">{p.pros.slice(0, 3).map((x) => <li key={x}>+ {x}</li>)}</ul>
          </div>
          <div>
            <h4 className="font-semibold">Weaknesses</h4>
            <ul className="mt-2 space-y-1 text-sm text-muted">{p.cons.map((x) => <li key={x}>– {x}</li>)}</ul>
          </div>
        </div>
      </div>

      <BuyLinks phone={p} className="mt-5" />

      <div className="mt-5 flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(open === "why" ? null : "why")} aria-expanded={open === "why"} className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">
          Why this phone? <ChevronDown size={15} className={`transition-transform ${open === "why" ? "rotate-180" : ""}`} />
        </button>
        <button onClick={() => setOpen(open === "specs" ? null : "specs")} aria-expanded={open === "specs"} className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">
          Full specifications <ChevronDown size={15} className={`transition-transform ${open === "specs" ? "rotate-180" : ""}`} />
        </button>
        <div className="ml-auto"><CompareButton id={p.id} name={p.model} small /></div>
      </div>

      <AnimatePresence initial={false}>
        {open === "why" && (
          <motion.div key="why" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-4 rounded-2xl bg-bg2 p-4">
              <p className="text-sm font-semibold">How your answers matched this phone</p>
              <ul className="mt-3 divide-y divide-line/60 text-sm">
                {rec.why.map((w, i) => (
                  <li key={i} className="grid gap-1 py-2 sm:grid-cols-[130px_1fr]">
                    <span className="text-muted">{w.topic}</span>
                    <span><span className={`font-medium ${verdictStyle[w.verdict]}`}>{w.verdict === "good" ? "Great fit" : w.verdict === "ok" ? "Fits" : "Compromise"}</span> · {w.answer}<span className="block text-xs text-muted">{w.detail}</span></span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-sm font-semibold">Where the score comes from</p>
              <ul className="mt-2 space-y-2">
                {rec.contributions.map((c) => (
                  <li key={c.cat} className="grid grid-cols-[120px_1fr_70px] items-center gap-3 text-xs">
                    <span className="text-muted">{CAT_LABEL[c.cat]}</span>
                    <div className="h-1.5 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-violet" style={{ width: `${Math.min(100, c.weight * 3)}%` }} /></div>
                    <span className="text-right tabular-nums text-muted">{Math.round(c.weight)}% × {Math.round(c.score)}</span>
                  </li>
                ))}
              </ul>
              {rec.penalties.length > 0 && (
                <div className="mt-4"><p className="text-sm font-semibold">Deductions</p>
                  <ul className="mt-1 space-y-1 text-xs text-muted">{rec.penalties.map((x) => <li key={x.label}>– {x.label} (−{x.pts.toFixed(1)} pts)</li>)}</ul>
                </div>
              )}
            </div>
          </motion.div>
        )}
        {open === "specs" && (
          <motion.div key="specs" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="mt-4 rounded-2xl bg-bg2 p-4">
              <dl className="grid gap-x-8 text-sm sm:grid-cols-2">
                {(full ? specRows(p) : specRows(p).slice(0, 10)).map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4 border-b border-line/50 py-2"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>
                ))}
              </dl>
              <button onClick={() => setFull(!full)} className="mt-3 font-semibold text-accent">{full ? "Show fewer" : "Show all specs"}</button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </article>
  );
}

/** One-glance version for everything below the winner. Opens into the full card. */
export function CompactPhoneCard({ rec, rank }: { rec: Rec; rank: number }) {
  const [open, setOpen] = useState(false);
  const p = rec.phone;
  if (open) return (
    <div>
      <PhoneCard rec={rec} rank={rank} />
      <button onClick={() => setOpen(false)} className="mt-2 px-4 py-2 text-sm font-semibold text-accent">Show less of {p.model}</button>
    </div>
  );
  return (
    <article className="glow rounded-3xl border border-line bg-card/75 p-4 sm:p-5" aria-label={fullName(p)}>
      <div className="flex items-start gap-4">
        <div className="relative grid w-20 shrink-0 place-items-center rounded-2xl bg-bg2 py-3">
          <span className="absolute -left-1.5 -top-1.5 grid h-7 w-7 place-items-center rounded-full bg-fg text-xs font-bold text-bg">{rank}</span>
          <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-24 w-auto" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm text-muted">{p.brand}</p>
              <h3 className="text-lg font-semibold leading-tight sm:text-xl"><Link href={`/phone/${p.id}`} className="hover:underline">{p.model}</Link></h3>
              <p className="mt-1 font-semibold tabular-nums">{inr(p.priceInr)} {rec.version && <span className="text-sm font-normal text-muted">{rec.version}</span>}</p>
            </div>
            <p className="shrink-0 text-right"><span className="block font-display text-2xl font-bold leading-none tabular-nums text-accent">{rec.match}%</span><span className="text-xs text-muted">match</span></p>
          </div>
          {p.inStock === false && <p className="mt-1 text-sm text-warn">Out of stock when checked</p>}
          {rec.versionNote && <p className="mt-1 text-sm text-warn">{rec.versionNote}</p>}
        </div>
      </div>
      <ul className="mt-3 space-y-1.5 text-sm">
        {rec.reasons[0] && <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-good" />{rec.reasons[0]}</li>}
        <li className="flex gap-2 text-muted"><AlertTriangle size={15} className="mt-0.5 shrink-0 text-warn" />{rec.tradeoff.replace(/^One thing to consider: ./, (m) => m.slice(-1).toUpperCase())}</li>
      </ul>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button onClick={() => setOpen(true)} aria-expanded={false} aria-label={`Show details of ${p.model}`} className="flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">Details <ChevronDown size={15} /></button>
        <CompareButton id={p.id} name={p.model} small />
      </div>
    </article>
  );
}
