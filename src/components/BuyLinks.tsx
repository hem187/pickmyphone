import { ExternalLink } from "lucide-react";
import { earnsCommission, shopLinks } from "@/lib/shops";
import { fullName } from "./name";

export function BuyLinks({ phone, className = "" }: { phone: { brand: string; model: string }; className?: string }) {
  return (
    <div className={className}>
      <div className="flex flex-wrap items-center gap-2">
        {shopLinks(phone).map((s) => (
          <a key={s.shop} href={s.href} target="_blank" rel={`noopener noreferrer nofollow${s.paid ? " sponsored" : ""}`} aria-label={`Find ${fullName(phone)} on ${s.shop} (opens in a new tab)`}
            className="inline-flex items-center gap-1.5 rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">Find on {s.shop} <ExternalLink size={14} /></a>
        ))}
      </div>
      {earnsCommission && <p className="mt-2 text-xs text-muted">We may earn a commission if you buy through these links. It never changes our rankings.</p>}
    </div>
  );
}
