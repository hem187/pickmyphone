"use client";
import { useRef } from "react";

/** Any `.glow` element inside lights its border toward the cursor (Aceternity's Glowing Effect). One listener serves the whole group. */
export function GlowGroup({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  return (
    <div ref={ref} className={`glow-group ${className}`}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        ref.current?.querySelectorAll<HTMLElement>(".glow").forEach((el) => {
          const r = el.getBoundingClientRect();
          el.style.setProperty("--gx", `${e.clientX - r.left}px`);
          el.style.setProperty("--gy", `${e.clientY - r.top}px`);
        });
      }}>
      {children}
    </div>
  );
}
