import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { ChipArt } from "@/components/ChipArt";
import { TiltCard } from "@/components/ui/TiltCard";
import { ScoreBar } from "@/components/ScoreBar";
import { getChip, phonesWithChip, rankChips } from "@/lib/chips";
import { inr } from "@/lib/format";
import { getPhones } from "@/lib/repo";
import { gamingLabel, priceLabel } from "@/lib/specs";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const c = getChip((await params).id);
  return { title: c ? `${c.name} benchmarks and phones – PickMyPhone` : "Processor not found" };
}

const num = (n: number | null) => (n === null ? "Not tested" : new Intl.NumberFormat("en-IN").format(n));

export default async function ProcessorPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ranked = rankChips();
  const c = ranked.find((x) => x.id === id);
  if (!c) notFound();
  const { phones, note } = await getPhones();
  const rival = ranked[c.rank] ?? ranked[c.rank - 2]; // the next one down the list
  const using = phonesWithChip(c, phones).sort((a, b) => b.launch.localeCompare(a.launch));
  const rows: [string, string][] = [
    ["Maker", c.maker],
    ["First year on sale", String(c.year)],
    ["Geekbench 6 single-core", num(c.gb6Single)],
    ["Geekbench 6 multi-core", num(c.gb6Multi)],
    ["AnTuTu graphics", num(c.graphics)],
    ["AnTuTu total", num(c.antutu)],
    ["Gaming", c.gpu === null ? "Graphics not tested" : gamingLabel(c.gpu)],
    ["Measured on", c.measuredOn.join(", ")],
  ];
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <Link href="/processors" className="text-sm text-muted hover:text-fg">Back to processor ranking</Link>
        <div className="mt-6 grid items-center gap-8 md:grid-cols-[260px_1fr] md:gap-12">
          <TiltCard className="mx-auto w-full max-w-[260px]"><div className="rounded-[2rem] border border-line bg-card/75 p-6 shadow-2xl shadow-black/20"><ChipArt rating={c.rating} maker={c.maker} className="w-full" /></div></TiltCard>
          <div>
            <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl">{c.name}</h1>
            <p className="mt-4 text-xl">Number {c.rank} of {ranked.length} <span className="text-muted">· {c.label} · rated {c.rating.toFixed(1)}/100</span></p>
            {rival && <Link href={`/processors/compare?a=${c.id}&b=${rival.id}`} className="mt-4 inline-block rounded-full border border-line px-4 py-2 text-sm font-semibold hover:bg-fg/10">Compare with {rival.name}</Link>}
            <div className="mt-7 grid max-w-xl grid-cols-2 gap-6">
              <ScoreBar label="CPU" value={c.cpu} />
              {c.gpu !== null && <ScoreBar label="Graphics" value={c.gpu} />}
            </div>
          </div>
        </div>
        <section className="mt-10 rounded-3xl border border-line bg-card/75 p-6" aria-labelledby="results">
          <h2 id="results" className="text-2xl font-semibold">Test results</h2>
          <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">
            {rows.map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line/50 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}
          </dl>
          <p className="mt-4 text-sm text-muted">Source: <a className="underline hover:text-fg" href={c.sourceUrl} rel="noopener noreferrer" target="_blank">Beebom Gadgets</a>. With several phones, the middle result is used.</p>
        </section>
        <section className="mt-10" aria-labelledby="using">
          <h2 id="using" className="text-2xl font-semibold">Phones with this chip</h2>
          {using.length === 0 ? <p className="mt-3 text-muted">None of the phones we track use it yet.</p> : (
            <ul className="mt-4 divide-y divide-line/60 rounded-3xl border border-line bg-card/75">
              {using.map((p) => (
                <li key={p.id}>
                  <Link href={`/phone/${p.id}`} className="flex flex-wrap items-baseline justify-between gap-x-4 px-5 py-4 hover:bg-bg2/60">
                    <span className="font-semibold">{p.model}</span>
                    <span className="tabular-nums">{inr(p.priceInr)} <span className="text-xs text-muted">{priceLabel(p)}</span></span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
      <Footer note={note} />
    </>
  );
}
