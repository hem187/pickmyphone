"use client";
import { useId } from "react";
import { motion } from "framer-motion";

/** Row of choices with a pill that slides to the selected one (Aceternity's Animated Tabs). */
export function Tabs<K extends string>({ items, value, onChange, label, dense, className = "" }: { items: { key: K; label: string }[]; value: K; onChange: (key: K) => void; label: string; dense?: boolean; className?: string }) {
  const id = useId();
  return (
    <div className={`flex flex-wrap gap-1 ${className}`} role="group" aria-label={label}>
      {items.map((t) => (
        <button key={t.key} onClick={() => onChange(t.key)} aria-pressed={t.key === value} className={`relative rounded-full ${dense ? "px-2.5" : "px-3.5"} py-2 text-sm font-medium transition-colors ${t.key === value ? "text-accent-fg" : "text-muted hover:text-fg"}`}>
          {t.key === value && <motion.span layoutId={`tab-${id}`} className="absolute inset-0 rounded-full bg-accent" transition={{ type: "spring", stiffness: 380, damping: 32 }} />}
          <span className="relative">{t.label}</span>
        </button>
      ))}
    </div>
  );
}
