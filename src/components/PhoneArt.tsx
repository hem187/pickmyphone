import { useId } from "react";
import { phoneBack } from "./phoneBack";

/** The phone's photo when it has one, otherwise a stylised drawing. Photos in public/phones/ share one 540x640 canvas. */
export function PhoneArt({ color, brand, className = "", imageUrl, alt = "" }: { color: string; brand?: string; className?: string; imageUrl?: string; alt?: string }) {
  const id = useId().replace(/:/g, "");
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={imageUrl} alt={alt} width={540} height={640} className={`max-w-full object-contain ${className}`} loading="lazy" decoding="async" />;
  }
  const b = phoneBack(brand);
  return (
    <svg viewBox="0 0 120 240" className={className} role="img" aria-label={alt || `${brand ?? "Phone"} illustration`}>
      <defs>
        <linearGradient id={`g${id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={color} /><stop offset="1" stopColor={color} stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id={`s${id}`} x1="0" y1="0" x2="1" y2="0.6">
          <stop offset="0" stopColor="#fff" stopOpacity="0.3" /><stop offset="0.42" stopColor="#fff" stopOpacity="0.04" /><stop offset="0.43" stopColor="#fff" stopOpacity="0.14" /><stop offset="0.7" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect x="109" y="70" width="4" height="24" rx="2" fill="#3b3e49" />
      <rect x="109" y="102" width="4" height="38" rx="2" fill="#3b3e49" />
      <rect x="8" y="4" width="103" height="232" rx="22" fill="#3b3e49" />
      <rect x="10.5" y="6.5" width="98" height="227" rx="19.5" fill="#15161b" />
      <rect x="10.5" y="6.5" width="98" height="227" rx="19.5" fill={`url(#g${id})`} />
      <rect x="10.5" y="6.5" width="98" height="227" rx="19.5" fill={`url(#s${id})`} />
      {b.island && <rect x={b.island.x} y={b.island.y} width={b.island.w} height={b.island.h} rx={b.island.r} fill="#0d0e12" fillOpacity="0.78" />}
      {b.arcs?.map((d) => <path key={d} d={d} fill="none" stroke="#fff" strokeOpacity="0.55" strokeWidth="2.4" strokeLinecap="round" />)}
      {b.lenses.map(([cx, cy, r]) => (
        <g key={`${cx}-${cy}`}>
          <circle cx={cx} cy={cy} r={r} fill="#14151b" stroke="#6a6e7f" strokeWidth="1.3" />
          <circle cx={cx} cy={cy} r={r * 0.52} fill="#05060a" stroke="#2b3145" strokeWidth="1" />
          <circle cx={cx - r * 0.22} cy={cy - r * 0.24} r={r * 0.15} fill="#aebbe6" fillOpacity="0.8" />
        </g>
      ))}
      {b.flash && <circle cx={b.flash[0]} cy={b.flash[1]} r="3" fill="#fdf6d8" fillOpacity="0.9" />}
      <text x="60" y="210" textAnchor="middle" fontSize="9" fontWeight="600" fill="#fff" fillOpacity="0.6" fontFamily="var(--font-sans)">{brand ?? ""}</text>
    </svg>
  );
}
