"use client";
import { useEffect, useId, useRef, useState } from "react";

/**
 * Glass sheet that bends what is behind its rim (after Aceternity's Liquid Glass).
 * Only Chromium browsers can refract a backdrop; elsewhere the `.liquid` class gives the same sheet with plain blur.
 */
export function LiquidGlass({ className = "" }: { className?: string }) {
  const id = `lg${useId().replace(/:/g, "")}`;
  const ref = useRef<HTMLSpanElement>(null);
  const [box, setBox] = useState<{ w: number; h: number; r: number } | null>(null);
  useEffect(() => {
    const el = ref.current;
    const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands;
    if (!el || !brands?.some((b) => b.brand === "Chromium")) return;
    const ro = new ResizeObserver(() => {
      const w = el.offsetWidth, h = el.offsetHeight;
      if (w && h) setBox({ w, h, r: Math.min(parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0, w / 2, h / 2) });
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  let map = "";
  if (box) {
    const { w, h, r } = box, e = Math.min(18, h * 0.3);
    map = `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><defs><linearGradient id="x"><stop stop-color="#f00"/><stop offset="1" stop-color="#000"/></linearGradient><linearGradient id="y" x2="0" y2="1"><stop stop-color="#00f"/><stop offset="1" stop-color="#000"/></linearGradient></defs><rect width="${w}" height="${h}" fill="#000"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#x)"/><rect width="${w}" height="${h}" rx="${r}" fill="url(#y)" style="mix-blend-mode:screen"/><rect x="${e}" y="${e}" width="${w - e * 2}" height="${h - e * 2}" rx="${Math.max(0, r - e)}" fill="#800080" style="filter:blur(${e / 2}px)"/></svg>`)}`;
  }
  return (
    <span ref={ref} aria-hidden="true" className={`liquid pointer-events-none absolute inset-0 -z-10 rounded-[inherit] ${className}`} style={box ? { backdropFilter: `blur(3px) url(#${id}) blur(5px) saturate(1.5)` } : undefined}>
      {box && (
        <svg className="absolute h-0 w-0">
          <filter id={id} x="0" y="0" width={box.w} height={box.h} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" colorInterpolationFilters="sRGB">
            <feImage href={map} x="0" y="0" width={box.w} height={box.h} result="map" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale="56" xChannelSelector="R" yChannelSelector="B" />
          </filter>
        </svg>
      )}
    </span>
  );
}
