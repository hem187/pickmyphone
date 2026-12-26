"use client";
import { Check, Plus } from "lucide-react";
import { useStore } from "./Store";

export function CompareButton({ id, name, small }: { id: string; name?: string; small?: boolean }) {
  const { compare, toggleCompare } = useStore();
  const on = compare.includes(id);
  return (
    <button onClick={() => toggleCompare(id)} aria-pressed={on} aria-label={name ? `Compare ${name}` : undefined}
      className={`inline-flex items-center justify-center gap-1.5 rounded-full font-semibold transition-colors ${small ? "px-4 py-2 text-sm" : "px-5 py-3"} ${on ? "border border-accent bg-accent/15" : "border border-line hover:bg-fg/10"}`}>
      {on ? <Check size={16} /> : <Plus size={16} />} {on ? "Comparing" : "Compare"}
    </button>
  );
}
