import Link from "next/link";
import { notFound, permanentRedirect } from "next/navigation";
import { BuyLinks } from "@/components/BuyLinks";
import { Footer } from "@/components/Footer";
import { PhoneArt } from "@/components/PhoneArt";
import { fullName } from "@/components/name";
import { COMPARE_ROWS, winners } from "@/lib/compareRows";
import { neutralRating, neutralScores, valueMap } from "@/lib/engine";
import { inr } from "@/lib/format";
import { getPhones } from "@/lib/repo";
import { stockNote } from "@/lib/specs";
import { similarPhones, vsPath } from "@/lib/similar";
import { CATS, CAT_LABEL } from "@/lib/types";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ pair: string }> };

async function load(params: Props["params"]) {
  const { pair } = await params;
  const { phones, note } = await getPhones();
  const [a, b] = pair.split("-vs-").map((id) => phones.find((p) => p.id === id));
  return a && b && a.id !== b.id ? { a, b, phones, note, pair } : null;
}

export async function generateMetadata({ params }: Props) {
  const x = await load(params);
  if (!x) return { title: "Comparison not found" };
  const title = `${fullName(x.a)} vs ${fullName(x.b)} – PickMyPhone`;
  const description = `${fullName(x.a)} (${inr(x.a.priceInr)}) or ${fullName(x.b)} (${inr(x.b.priceInr)})? See which is better for speed, camera, battery, display and value.`;
  return { title, description, alternates: { canonical: vsPath(x.a.id, x.b.id) }, openGraph: { title, description } };
}

export default async function VsPage({ params }: Props) {
  const x = await load(params);
  if (!x) notFound();
  const { a, b, phones, note, pair } = x;
  if (`/vs/${pair}` !== vsPath(a.id, b.id)) permanentRedirect(vsPath(a.id, b.id));
  const vm = valueMap(phones);
  const both = [a, b];
  const scores = both.map((p) => neutralScores(p, phones));
  const better = (i: number) => CATS.filter((c) => scores[i][c] - scores[1 - i][c] >= 4).sort((p, q) => scores[i][q] - scores[1 - i][q] - (scores[i][p] - scores[1 - i][p]));
  return (
    <>
      <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-3xl font-bold sm:text-5xl">{fullName(a)} <span className="text-muted">vs</span> {fullName(b)}</h1>
        <div className="mt-8 grid gap-4 sm:grid-cols-2">
          {both.map((p, i) => (
            <section key={p.id} aria-labelledby={`pick-${i}`} className="flex flex-col rounded-3xl border border-line bg-card/75 p-5 sm:p-6">
              <div className="flex gap-5">
                <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-36 w-auto shrink-0" />
                <div>
                  <h2 id={`pick-${i}`} className="text-xl font-semibold leading-tight"><Link href={`/phone/${p.id}`} className="hover:underline">{p.model}</Link></h2>
                  <p className="mt-1 text-lg font-semibold tabular-nums">{inr(p.priceInr)}</p>
                  <p className="text-sm text-muted">Rated {neutralRating(p, vm).toFixed(1)}/10</p>
                  {stockNote(p) && <p className="text-sm text-warn">{stockNote(p)}</p>}
                </div>
              </div>
              <p className="mt-4 font-semibold">Pick it for</p>
              {better(i).length ? <ul className="mt-1 space-y-1 text-muted">{better(i).map((c) => <li key={c}>{CAT_LABEL[c]} <span className="tabular-nums">({Math.round(scores[i][c])} vs {Math.round(scores[1 - i][c])})</span></li>)}</ul> : <p className="mt-1 text-muted">No clear lead in any area.</p>}
              <BuyLinks phone={p} className="mt-auto pt-5" />
            </section>
          ))}
        </div>
        <div className="mt-8 overflow-x-auto rounded-3xl border border-line bg-card">
          <table className="w-full min-w-[560px] text-sm">
            <caption className="sr-only">{fullName(a)} and {fullName(b)} side by side</caption>
            <thead><tr><th className="w-32 p-4"><span className="sr-only">Feature</span></th>{both.map((p) => <th key={p.id} scope="col" className="p-4 text-left text-base font-semibold">{p.model}</th>)}</tr></thead>
            <tbody>
              {COMPARE_ROWS.map((r) => {
                const win = winners(r, both);
                return (
                  <tr key={r.label} className="border-t border-line/60">
                    <th scope="row" className="p-4 text-left align-top font-normal text-muted">{r.label}</th>
                    {both.map((p, i) => <td key={p.id} className={`p-4 align-top ${win[i] ? "bg-accent/10 font-semibold" : ""}`}>{r.value(p)}{win[i] && <span className="mt-1 block text-xs text-accent">Better</span>}</td>)}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href={`/compare?ids=${a.id},${b.id}`} className="rounded-full border border-line px-5 py-3 font-semibold hover:bg-fg/10">Add more phones</Link>
          <Link href="/quiz?new=1" className="rounded-full bg-accent px-5 py-3 font-semibold text-accent-fg">Which one suits me?</Link>
        </div>
        <nav aria-labelledby="more-vs" className="mt-14">
          <h2 id="more-vs" className="text-2xl font-semibold">More comparisons</h2>
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {both.flatMap((p) => similarPhones(p, phones, 4).filter((o) => o.id !== a.id && o.id !== b.id).slice(0, 3).map((o) => <li key={`${p.id}-${o.id}`}><Link href={vsPath(p.id, o.id)} className="hover:text-accent hover:underline">{fullName(p)} vs {fullName(o)}</Link></li>))}
          </ul>
        </nav>
      </div>
      <Footer note={note} />
    </>
  );
}
