"use client";
import { useId, useRef } from "react";

/** Oversized outlined wordmark; the cursor lights the stroke beneath it (Aceternity's Text Hover Effect). */
export function OutlineText({ text }: { text: string }) {
  const id = useId().replace(/:/g, "");
  const grad = useRef<SVGRadialGradientElement>(null);
  return (
    <svg viewBox="0 0 1000 170" aria-hidden="true" className="group block w-full select-none font-display"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        grad.current?.setAttribute("cx", String(((e.clientX - r.left) / r.width) * 1000));
        grad.current?.setAttribute("cy", String(((e.clientY - r.top) / r.height) * 170));
      }}>
      <defs>
        <radialGradient ref={grad} id={id} gradientUnits="userSpaceOnUse" cx="500" cy="85" r="190">
          <stop offset="0" stopColor="rgb(var(--accent))" /><stop offset="1" stopColor="rgb(var(--accent))" stopOpacity="0" />
        </radialGradient>
      </defs>
      {["rgb(var(--line))", `url(#${id})`].map((stroke, i) => (
        <text key={stroke} x="500" y="142" textAnchor="middle" textLength="980" lengthAdjust="spacingAndGlyphs" fontSize="176" fontWeight="700" fill="rgb(var(--bg))" paintOrder="stroke" stroke={stroke} strokeWidth={i ? 4 : 2.4}
          className={i ? "opacity-0 transition-opacity duration-300 group-hover:opacity-100" : ""}>{text}</text>
      ))}
    </svg>
  );
}
