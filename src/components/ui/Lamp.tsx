"use client";
import { motion } from "framer-motion";

/** A strip light that switches on as the section scrolls into view (Aceternity's Lamp). */
export function Lamp({ children }: { children: React.ReactNode }) {
  const on = { once: true, margin: "-80px" } as const;
  return (
    <div className="relative isolate overflow-hidden pt-24 text-center">
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 flex justify-center">
        <motion.div initial={{ width: "10rem", opacity: 0.3 }} whileInView={{ width: "min(34rem, 80vw)", opacity: 1 }} viewport={on} transition={{ duration: 0.9, ease: "easeOut" }} className="absolute top-10 h-[3px] rounded-full bg-accent" />
        <motion.div initial={{ opacity: 0, scaleX: 0.4 }} whileInView={{ opacity: 1, scaleX: 1 }} viewport={on} transition={{ duration: 0.9, ease: "easeOut" }} className="lamp-beam absolute top-10 h-80 w-[min(60rem,120vw)]" />
      </div>
      {children}
    </div>
  );
}
