import Link from "next/link";
import { Footer } from "@/components/Footer";
import { phonesWithChip, rankChips } from "@/lib/chips";
import { getPhones } from "@/lib/repo";
import { gamingLabel } from "@/lib/specs";

export const dynamic = "force-dynamic";
type Props = { searchParams: Promise<{ a?: string | string[]; b?: string | string[] }> };

async function pick(searchParams: Props["searchParams"]) {
  const q = await searchParams;
  const chips = rankChips();
  const get = (v: string | string[] | undefined) => chips.find((c) => c.id === (Array.isArray(v) ? v[0] : v));
  return { chips, a: get(q.a), b: get(q.b) };
}

export async function generateMetadata({ searchParams }: Props) {
  const { a, b } = await pick(searchParams);
  return { title: `${a && b ? `${a.name} vs ${b.name}` : "Compare processors"} – PickMyPhone`, description: "Two phone processors side by side: CPU, graphics and the phones that use them." };
}

const num = (n: number | null) => (n === null ? "Not tested" : new Intl.NumberFormat("en-IN").format(n));

export default async function CompareProcessors({ searchParams }: Props) {
  const { chips, a, b } = await pick(searchParams);
  const { phones, note } = await getPhones();
  const two = a && b && a.id !== b.id ? [a, b] : null;
  type C = (typeof chips)[number];
  const rows: { label: string; get: (c: C) => number | null; text?: (c: C) => string }[] = [
    { label: "Overall rating", get: (c) => c.rating, text: (c) => `${c.rating.toFixed(1)}/100, number ${c.rank} of ${chips.length}` },
    { label: "Single-core (Geekbench 6)", get: (c) => c.gb6Single },
    { label: "Multi-core (Geekbench 6)", get: (c) => c.gb6Multi },
    { label: "Graphics (AnTuTu)", get: (c) => c.graphics },
    { label: "AnTuTu total", get: (c) => c.antutu },
    { label: "Gaming", get: (c) => c.gpu, text: (c) => (c.gpu === null ? "Not tested" : gamingLabel(c.gpu)) },
    { label: "First year on sale", get: () => null, text: (c) => String(c.year) },
  ];
  const faster = two && Math.abs(two[0].rating - two[1].rating) >= 1 ? (two[0].rating > two[1].rating ? two : [two[1], two[0]]) : null;
  return (
    <>
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 sm:pt-14">
        <Link href="/processors" className="text-sm text-muted hover:text-fg">Back to processor ranking</Link>
        <h1 className="mt-4 text-3xl font-bold sm:text-5xl">{two ? `${two[0].name} vs ${two[1].name}` : "Compare processors"}</h1>
        <form className="mt-8 grid items-end gap-4 sm:grid-cols-[1fr_1fr_auto]">
          {([["a", "First processor", a?.id ?? chips[0].id], ["b", "Second processor", b?.id ?? chips[1].id]] as const).map(([name, label, value]) => (
            <div key={name}>
              <label htmlFor={`chip-${name}`} className="text-sm text-muted">{label}</label>
              <select key={value} id={`chip-${name}`} name={name} defaultValue={value} className="mt-1 block w-full rounded-full border border-line bg-card px-4 py-3">{chips.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
            </div>
          ))}
          <button className="rounded-full bg-accent px-6 py-3 font-semibold text-accent-fg">Compare</button>
        </form>
        {a && b && !two && <p className="mt-6 text-muted">Choose two different processors.</p>}
        {two && (
          <>
            <p className="mt-8 text-lg">{faster ? `${faster[0].name} is faster overall, by ${(faster[0].rating - faster[1].rating).toFixed(1)} points.` : "These two are about equally fast."}</p>
            <div className="mt-4 overflow-x-auto rounded-3xl border border-line bg-card">
              <table className="w-full min-w-[520px] text-sm">
                <thead><tr><th className="p-4"><span className="sr-only">Test</span></th>{two.map((c) => <th key={c.id} scope="col" className="p-4 text-left text-base font-semibold"><Link href={`/processors/${c.id}`} className="hover:underline">{c.name}</Link></th>)}</tr></thead>
                <tbody>
                  {rows.map((r) => {
                    const v = two.map(r.get);
                    const best = v[0] !== null && v[1] !== null && v[0] !== v[1] ? (v[0] > v[1] ? 0 : 1) : -1;
                    return <tr key={r.label} className="border-t border-line/60"><th scope="row" className="p-4 text-left font-normal text-muted">{r.label}</th>{two.map((c, i) => <td key={c.id} className={`p-4 tabular-nums ${best === i ? "bg-accent/10 font-semibold" : ""}`}>{r.text ? r.text(c) : num(r.get(c))}{best === i && <span className="ml-2 text-xs text-accent">Better</span>}</td>)}</tr>;
                  })}
                  <tr className="border-t border-line/60"><th scope="row" className="p-4 text-left align-top font-normal text-muted">Phones that use it</th>
                    {two.map((c) => { const list = phonesWithChip(c, phones); return <td key={c.id} className="p-4 align-top">{list.length ? <ul className="space-y-1">{list.slice(0, 5).map((p) => <li key={p.id}><Link href={`/phone/${p.id}`} className="hover:underline">{p.model}</Link></li>)}{list.length > 5 && <li className="text-muted">and {list.length - 5} more</li>}</ul> : "None we track"}</td>; })}</tr>
                </tbody>
              </table>
            </div>
          </>
        )}
      </div>
      <Footer note={note} />
    </>
  );
}
