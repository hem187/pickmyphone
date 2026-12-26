import { Footer } from "@/components/Footer";
import { getPhones } from "@/lib/repo";

export const dynamic = "force-dynamic";
export const metadata = { title: "Disclaimer – PickMyPhone", description: "Where PickMyPhone's specs, prices and photos come from, which scores are estimates, and what to check before you buy." };

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 text-2xl font-semibold">{children}</h2>;

export default async function Disclaimer() {
  const { phones } = await getPhones();
  // One note for all phones. Each phone's own source stays in the data files.
  const sites = new Map(phones.flatMap((p) => [p.source, ...(p.moreSources ?? [])]).filter((s) => s.url).map((s) => [s.name, new URL(s.url).origin]));
  const names = new Intl.ListFormat("en").formatToParts(Array.from(sites.keys()));

  return (
    <>
      <article className="mx-auto max-w-2xl px-4 pt-10 leading-relaxed sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">Disclaimer</h1>
        <p className="mt-4 text-lg text-muted">PickMyPhone helps you narrow down a choice. Check the price and any spec that matters to you with the maker or a shop before you buy.</p>
        <H>Specs and prices</H>
        <p className="mt-3">
          {sites.size > 0 && <>Specs, India prices, benchmark results and photos come mainly from {names.map((n) => n.type === "element" ? <a key={n.value} href={sites.get(n.value)} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-accent">{n.value}</a> : n.value)}. </>}
          Some older phones use approximate launch specs that haven&apos;t been checked. Prices and stock change often and may already be different. Price history charts show launch prices, reported price changes and the prices we recorded ourselves, so they miss anything in between.
        </p>
        <H>Scores and rankings</H>
        <p className="mt-3">Camera, battery-life and cooling scores are PickMyPhone estimates, not lab tests. Ratings and rankings are worked out from those estimates together with specs, benchmarks and price.</p>
        <H>Photos and names</H>
        <p className="mt-3">Phone photos are used for educational purposes, and rights to them belong to their owners. Phone and brand names are trademarks of their companies. PickMyPhone isn&apos;t connected to any of them.</p>
      </article>
      <Footer />
    </>
  );
}
