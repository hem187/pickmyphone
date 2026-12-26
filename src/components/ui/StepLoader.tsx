"use client";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Check } from "lucide-react";

/** Names the work being done while the shortlist loads (Aceternity's Multi Step Loader). It never holds results back. */
export function StepLoader({ steps }: { steps: string[] }) {
  const [at, setAt] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setAt((x) => Math.min(x + 1, steps.length - 1)), 450);
    return () => clearInterval(t);
  }, [steps.length]);
  return (
    <div role="status" aria-label="Finding your phones" className="grid min-h-[20rem] place-items-center">
      <ul className="space-y-4">
        {steps.map((s, i) => (
          <motion.li key={s} animate={{ opacity: i <= at ? 1 : 0.35 }} className="flex items-center gap-3 text-lg">
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full border ${i < at ? "border-accent bg-accent text-accent-fg" : i === at ? "border-accent" : "border-line"}`}>
              {i < at ? <Check size={14} strokeWidth={3} /> : i === at ? <span className="h-2 w-2 animate-pulse rounded-full bg-accent" /> : null}
            </span>
            {s}
          </motion.li>
        ))}
      </ul>
    </div>
  );
}
