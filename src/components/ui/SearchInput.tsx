"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, Search, X } from "lucide-react";

/**
 * Search box with rotating example queries (Aceternity's Placeholders And Vanish Input).
 * With `onSubmit`, the typed text breaks into particles as the search is sent.
 */
export function SearchInput({ id, label, value, onChange, examples, onSubmit, disabled, className = "" }: {
  id: string; label: string; value: string; onChange: (v: string) => void; examples: string[]; onSubmit?: (v: string) => void; disabled?: boolean; className?: string;
}) {
  const [n, setN] = useState(0);
  const [vanishing, setVanishing] = useState(false);
  const still = useReducedMotion();
  const canvas = useRef<HTMLCanvasElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const frame = useRef(0);

  useEffect(() => {
    if (still || examples.length < 2) return;
    const t = setInterval(() => { if (!document.hidden) setN((x) => (x + 1) % examples.length); }, 3000);
    return () => clearInterval(t);
  }, [still, examples.length]);
  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const submit = () => {
    const text = value.trim();
    if (!onSubmit || vanishing) return;
    const c = canvas.current, ctx = c?.getContext("2d", { willReadFrequently: true }), el = input.current;
    if (!text || still || !c || !ctx || !el) { onSubmit(text); return; }
    c.width = el.clientWidth; c.height = el.clientHeight;
    const cs = getComputedStyle(el);
    ctx.font = `${cs.fontSize} ${cs.fontFamily}`;
    ctx.fillStyle = cs.color;
    ctx.textBaseline = "middle";
    ctx.fillText(value, parseFloat(cs.paddingLeft), c.height / 2);
    const px = ctx.getImageData(0, 0, c.width, c.height).data;
    let dots: { x: number; y: number; s: number }[] = [];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 90) dots.push({ x, y, s: 1.6 });
    let edge = Math.max(0, ...dots.map((d) => d.x));
    setVanishing(true);
    const step = () => {
      ctx.clearRect(0, 0, c.width, c.height);
      dots = dots.filter((d) => {
        if (d.x > edge) { d.x += Math.random() * 3 - 1; d.y += Math.random() * 3 - 1.5; d.s -= 0.12; }
        if (d.s <= 0) return false;
        ctx.fillRect(d.x, d.y, d.s, d.s);
        return true;
      });
      edge -= 12;
      if (dots.length) frame.current = requestAnimationFrame(step);
      else { setVanishing(false); onSubmit(text); }
    };
    step();
  };

  return (
    <form role="search" className={`relative ${className}`} onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <label htmlFor={id} className="sr-only">{label}</label>
      <Search size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 z-10 -translate-y-1/2 text-muted" />
      <input ref={input} id={id} type="text" autoComplete="off" value={value} disabled={disabled} onChange={(e) => { if (!vanishing) onChange(e.target.value); }}
        className={`h-[52px] w-full rounded-full border border-line bg-card pl-11 pr-14 text-base disabled:opacity-60 ${vanishing ? "!text-transparent" : ""}`} />
      <canvas ref={canvas} aria-hidden="true" className={`pointer-events-none absolute inset-0 ${vanishing ? "" : "hidden"}`} />
      {!value && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-11 right-14 flex items-center overflow-hidden text-muted">
          <AnimatePresence mode="wait" initial={false}>
            <motion.span key={n} initial={{ y: 12, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: -12, opacity: 0 }} transition={{ duration: 0.2 }} className="truncate">{examples[n % examples.length]}</motion.span>
          </AnimatePresence>
        </div>
      )}
      {onSubmit ? (
        <button type="submit" aria-label="Search" className="absolute right-1.5 top-1.5 grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-fg"><ArrowRight size={18} /></button>
      ) : value ? (
        <button type="button" onClick={() => { onChange(""); input.current?.focus(); }} aria-label="Clear search" className="absolute right-1.5 top-1.5 grid h-10 w-10 place-items-center rounded-full text-muted hover:text-fg"><X size={17} /></button>
      ) : null}
    </form>
  );
}
