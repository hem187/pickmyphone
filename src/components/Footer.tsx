import Link from "next/link";
import { earnsCommission } from "@/lib/shops";
import { BEST } from "@/lib/best";
import { NAV } from "./nav";
import { OutlineText } from "./ui/OutlineText";

export function Footer({ note }: { note?: string }) {
  return (
    <footer className="mt-28 border-t border-line/60">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 pt-12 sm:grid-cols-[1fr_1.4fr] sm:px-6">
        <nav aria-label="Footer">
          <ul className="grid max-w-xs grid-cols-2 gap-x-6 gap-y-3 text-muted">
            <li><Link className="hover:text-fg" href="/quiz?new=1">Find my phone</Link></li>
            {NAV.map((n) => <li key={n.href}><Link className="hover:text-fg" href={n.href}>{n.label}</Link></li>)}
            <li><Link className="hover:text-fg" href="/privacy">Privacy</Link></li>
            <li><Link className="hover:text-fg" href="/disclaimer">Disclaimer</Link></li>
          </ul>
        </nav>
        <div className="text-sm text-muted">
          <p className="text-base font-semibold text-fg">How we rank</p>
          <p className="mt-2 max-w-prose">Rankings come only from your answers and the data. No brand pays to be here{earnsCommission ? ". Some shop links earn us a commission, which never changes a ranking." : " and nothing is sponsored."}</p>
          <p className="mt-2 max-w-prose">{note ?? "Specs and prices are approximate. Check with the manufacturer or a retailer before you buy."} <Link className="underline underline-offset-4 hover:text-fg" href="/disclaimer">Disclaimer</Link></p>
        </div>
      </div>
      <nav aria-label="Best phone lists" className="mx-auto max-w-6xl px-4 pt-10 sm:px-6">
        <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted">{BEST.map((b) => <li key={b.slug}><Link className="hover:text-fg" href={`/best/${b.slug}`}>{b.title}</Link></li>)}</ul>
      </nav>
      <div className="mx-auto max-w-6xl px-4 pb-44 pt-10 md:pb-28 sm:px-6"><OutlineText text="PickMyPhone" /></div>
    </footer>
  );
}
