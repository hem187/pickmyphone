"use client";
import { useEffect, useRef, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { Layers, RotateCw } from "lucide-react";
import type { PhoneScene } from "./three/phoneScene";

/**
 * Rotatable see-through 3D phone. It opens with its parts apart and puts itself together.
 * Until Three.js has loaded, a still of the opening frame stands in. Without WebGL, or with reduced motion, the still shows the finished phone.
 * Both stills are pictures of this same model, taken by design/phone-stills.mjs. Retake them when the model changes.
 */
export function Phone3D({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const scene = useRef<PhoneScene | null>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [apart, setApart] = useState(false);
  const still = !!useReducedMotion();

  useEffect(() => {
    let gone = false;
    import("./three/phoneScene").then(({ createPhoneScene }) => {
      if (gone || !host.current) return;
      try { scene.current = createPhoneScene(host.current, still); setReady(true); } catch { setFailed(true); /* no WebGL */ }
    }).catch(() => { if (!gone) setFailed(true); });
    return () => { gone = true; scene.current?.dispose(); scene.current = null; setReady(false); setApart(false); };
  }, [still]);

  return (
    <div className={`relative ${className}`}>
      <picture className={`pointer-events-none absolute inset-0 flex justify-center transition-opacity duration-500 ${ready ? "opacity-0" : ""}`}>
        <source media="(prefers-reduced-motion: reduce)" srcSet="/phone-whole.webp" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={failed ? "/phone-whole.webp" : "/phone-apart.webp"} alt="" width={900} height={1000} fetchPriority="high" className="h-full w-auto max-w-none" />
      </picture>
      <div ref={host} tabIndex={ready ? 0 : -1} role="img" aria-label="3D phone model. Drag it, or use the arrow keys, to turn it."
        className="absolute inset-0 cursor-grab touch-pan-y rounded-[3rem] active:cursor-grabbing"
        onKeyDown={(e) => {
          const d = ({ ArrowLeft: [-0.35, 0], ArrowRight: [0.35, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2] } as Record<string, [number, number]>)[e.key];
          if (d) { e.preventDefault(); scene.current?.nudge(...d); }
        }} />
      {ready && (
        <div className="liquid absolute bottom-0 left-1/2 flex -translate-x-1/2 items-center whitespace-nowrap rounded-full p-1 text-sm font-medium">
          <button onClick={() => { setApart(!apart); scene.current?.open(!apart); }} aria-pressed={apart} className="flex items-center gap-2 rounded-full px-4 py-2 hover:bg-fg/10"><Layers size={15} aria-hidden="true" /> {apart ? "Put it together" : "Take it apart"}</button>
          <button onClick={() => { setApart(false); if (apart) scene.current?.open(false); scene.current?.flip(); }} className="flex items-center gap-2 rounded-full px-4 py-2 hover:bg-fg/10"><RotateCw size={15} aria-hidden="true" /> Flip</button>
        </div>
      )}
    </div>
  );
}
