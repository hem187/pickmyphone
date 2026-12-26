import Link from "next/link";
import { notFound } from "next/navigation";
import { Footer } from "@/components/Footer";
import { PhoneArt } from "@/components/PhoneArt";
import { fullName } from "@/components/name";
import { BEST, bestPhones } from "@/lib/best";
import { inr, midSentence } from "@/lib/format";
import { getPhones } from "@/lib/repo";
import { vsPath } from "@/lib/similar";
import { priceLabel } from "@/lib/specs";

export const dynamic = "force-dynamic";
type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug } = await params;
  const b = BEST.find((x) => x.slug === slug);
  if (!b) return { title: "Page not found" };
  const { phones } = await getPhones();
  const title = `${b.title} in India – PickMyPhone`;
  const description = `Our top picks: ${bestPhones(b, phones, 3).map((x) => fullName(x.phone)).join(", ")}. ${b.intro}`;
  return { title, description, alternates: { canonical: `/best/${b.slug}` }, openGraph: { title, description } };
}

export default async function BestPage({ params }: Props) {
  const { slug } = await params;
  const b = BEST.find((x) => x.slug === slug);
  if (!b) notFound();
  const { phones, note } = await getPhones();
  const top = bestPhones(b, phones);
  return (
    <>
      <div className="mx-auto max-w-4xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">{b.title}</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted">{b.intro} Only phones that were in stock when we checked are listed.</p>
        {top.length === 0 ? <p className="mt-8">No phones we track fit this list right now. <Link href="/explore" className="font-semibold text-accent">See all phones</Link></p> : (
          <ol className="mt-8 divide-y divide-line/60 rounded-3xl border border-line bg-card/75">
            {top.map(({ phone: p, score }, i) => (
              <li key={p.id} className="grid grid-cols-[2rem_auto_1fr_auto] items-center gap-4 px-4 py-5 sm:px-6">
                <span className={`font-display tabular-nums ${i < 3 ? "text-3xl font-bold text-accent" : "text-xl text-muted"}`}>{i + 1}</span>
                <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-20 w-auto" />
                <div className="min-w-0">
                  <h2 className="text-lg font-semibold leading-tight"><Link href={`/phone/${p.id}`} className="hover:underline">{fullName(p)}</Link></h2>
                  <p className="tabular-nums">{inr(p.priceInr)} <span className="text-sm text-muted">{priceLabel(p)}</span></p>
                  <p className="mt-1 text-sm text-muted">{p.pros[0]}. But: {midSentence(p.cons[0])}.</p>
                </div>
                <p className="text-right"><span className="block font-display text-2xl font-bold tabular-nums">{score.toFixed(b.by === "overall" ? 1 : 0)}</span><span className="text-xs text-muted">{b.scoreLabel}</span></p>
              </li>
            ))}
          </ol>
        )}
        <div className="mt-6 flex flex-wrap gap-3">
          {top.length > 1 && <Link href={vsPath(top[0].phone.id, top[1].phone.id)} className="rounded-full border border-line px-5 py-3 font-semibold hover:bg-fg/10">Compare the top two</Link>}
          <Link href="/quiz?new=1" className="rounded-full bg-accent px-5 py-3 font-semibold text-accent-fg">Find the one for me</Link>
        </div>
        <nav aria-labelledby="more-lists" className="mt-14">
          <h2 id="more-lists" className="text-2xl font-semibold">More lists</h2>
          <ul className="mt-4 flex flex-wrap gap-2">{BEST.filter((x) => x.slug !== b.slug).map((x) => <li key={x.slug}><Link href={`/best/${x.slug}`} className="block rounded-full border border-line px-4 py-2 text-sm hover:bg-fg/10">{x.title}</Link></li>)}</ul>
        </nav>
      </div>
      <Footer note={note} />
    </>
  );
}
