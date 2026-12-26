"use client";
import { Children, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

/** List whose highlight slides from card to card (Aceternity's Card Hover Effect). */
export function HoverGrid({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const [active, setActive] = useState<number | null>(null);
  const id = useId();
  return (
    <ul className={className} onPointerLeave={() => setActive(null)}>
      {Children.toArray(children).map((child, i) => (
        <li key={(child as React.ReactElement).key ?? i} className="relative p-2" onPointerEnter={(e) => { if (e.pointerType === "mouse") setActive(i); }}>
          <AnimatePresence>
            {active === i && (
              <motion.span aria-hidden="true" layoutId={`hover-${id}`} className="absolute inset-0 rounded-[1.75rem] bg-accent/20"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, transition: { duration: 0.15 } }} transition={{ type: "spring", stiffness: 350, damping: 34 }} />
            )}
          </AnimatePresence>
          <div className="relative h-full">{child}</div>
        </li>
      ))}
    </ul>
  );
}
