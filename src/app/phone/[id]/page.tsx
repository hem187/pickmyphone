import Link from "next/link";
import { Check, Minus } from "lucide-react";
import { notFound } from "next/navigation";
import { fullName } from "@/components/name";
import { getPhones } from "@/lib/repo";
import { neutralRating, neutralScores } from "@/lib/engine";
import { priceLabel, specRows, stockNote } from "@/lib/specs";
import { inr } from "@/lib/format";
import { CAT_LABEL, CATS } from "@/lib/types";
import { PhoneArt } from "@/components/PhoneArt";
import { ScoreBar } from "@/components/ScoreBar";
import { Footer } from "@/components/Footer";
import { ChipLink } from "@/components/ChipLink";
import { TiltCard } from "@/components/ui/TiltCard";
import { MovingBorderLink } from "@/components/ui/MovingBorder";
import { CompareButton } from "@/components/CompareButton";
import { valueMap } from "@/lib/engine";
import { similarPhones, vsPath } from "@/lib/similar";
import { SITE_URL } from "@/lib/site";
import { gb } from "@/lib/format";
import { BuyLinks } from "@/components/BuyLinks";
import { PriceHistory } from "@/components/PriceHistory";
import { priceHistory, summarize } from "@/lib/priceHistory";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { phones } = await getPhones();
  const p = phones.find((x) => x.id === id);
  if (!p) return { title: "Phone not found" };
  const title = `${fullName(p)} price in India, specs and ratings – PickMyPhone`;
  const description = `${fullName(p)} at ${inr(p.priceInr)}: ${p.chipset}, ${p.batteryMah}mAh battery, ${p.display.sizeIn}″ display. ${p.pros[0]}. See its ratings and closest rivals.`;
  return { title, description, alternates: { canonical: `/phone/${p.id}` }, openGraph: { title, description } };
}

export default async function PhonePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { phones, note } = await getPhones();
  const p = phones.find((x) => x.id === id);
  if (!p) notFound();
  const s = neutralScores(p, phones);
  const rating = neutralRating(p, valueMap(phones));
  const similar = similarPhones(p, phones);
  const [base, ...dearer] = p.versions ?? [];
  const priced = dearer.filter((v) => v.priceInr);
  const history = priceHistory(p), prices = summarize(history);
  const seen = prices?.latest.kind === "check" || prices?.latest.kind === "last";
  const sinceLaunch = seen && prices?.launch ? prices.latest.priceInr - prices.launch : null;
  const priceStory = !prices ? "" : history.length === 1 ? "Only one price is recorded so far." : [
    sinceLaunch !== null && `${prices.latest.kind === "last" ? "Last seen at" : "Now"} ${sinceLaunch ? `${inr(Math.abs(sinceLaunch))} ${sinceLaunch < 0 ? "less" : "more"} than at launch` : "the same price as at launch"}.`,
    prices.lowest < prices.highest && `Recorded between ${inr(prices.lowest)} and ${inr(prices.highest)}.`,
  ].filter(Boolean).join(" ");
  const crumbs = { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [["Phones", "/explore"], [fullName(p), `/phone/${p.id}`]].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: SITE_URL + path })) };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(crumbs).replace(/</g, "\\u003c") }} />
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <Link href="/explore" className="text-sm text-muted hover:text-fg">Back to all phones</Link>
        <div className="mt-6 grid items-center gap-8 md:grid-cols-[320px_1fr] md:gap-12">
          <TiltCard className="mx-auto w-full max-w-xs">
            <div className="grid place-items-center rounded-[2rem] border border-line bg-card/75 py-10 shadow-2xl shadow-black/20"><PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt={fullName(p)} className="h-72 w-auto drop-shadow-2xl sm:h-80" /></div>
          </TiltCard>
          <div>
            <p className="text-lg text-muted">{p.brand}</p>
            <h1 className="text-4xl font-bold leading-[1.05] sm:text-5xl">{p.model}</h1>
            <p className="mt-4 text-3xl font-semibold tabular-nums">{inr(p.priceInr)} <span className="text-base font-normal text-muted">{base ? `${base.ram}GB + ${gb(base.storage)}, ` : ""}{priceLabel(p)}</span></p>
            {stockNote(p) && <p className="mt-1 text-warn">{stockNote(p)}</p>}
            {priced.length > 0 && <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-muted">{priced.map((v) => <li key={`${v.ram}-${v.storage}`}>{v.ram}GB + {gb(v.storage)}: <span className="font-semibold tabular-nums text-fg">{inr(v.priceInr!)}</span>{v.lastKnown && " (last known)"}</li>)}</ul>}
            <p className="mt-2 text-muted">Rated <span className="font-semibold text-fg">{rating.toFixed(1)}/10</span>, runs on <span className="text-fg"><ChipLink chipset={p.chipset} /></span></p>
            <div className="mt-7 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">{CATS.map((c) => <ScoreBar key={c} label={CAT_LABEL[c]} value={s[c]} />)}</div>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <MovingBorderLink href="/quiz?new=1">{p.retired ? "Find a newer phone" : "See how it matches me"}</MovingBorderLink>
              <CompareButton id={p.id} />
            </div>
            <BuyLinks phone={p} className="mt-4" />
          </div>
        </div>
        <div className="mt-10 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border border-line bg-card/75 p-6"><h2 className="text-2xl font-semibold">What&apos;s good</h2><ul className="mt-3 space-y-2 text-muted">{p.pros.map((x) => <li key={x} className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-good" />{x}</li>)}</ul></div>
          <div className="rounded-3xl border border-line bg-card/75 p-6"><h2 className="text-2xl font-semibold">What to consider</h2><ul className="mt-3 space-y-2 text-muted">{p.cons.map((x) => <li key={x} className="flex gap-2"><Minus size={18} className="mt-0.5 shrink-0 text-warn" />{x}</li>)}</ul></div>
        </div>
        {prices && (
          <section className="mt-10 rounded-3xl border border-line bg-card/75 p-6" aria-labelledby="price-history">
            <h2 id="price-history" className="text-2xl font-semibold">Price history</h2>
            <p className="mt-1 text-muted">{priceStory}</p>
            <PriceHistory points={history} />
          </section>
        )}
        <section className="mt-10 rounded-3xl border border-line bg-card/75 p-6" aria-labelledby="specs">
          <h2 id="specs" className="text-2xl font-semibold">Specifications</h2>
          <dl className="mt-3 grid gap-x-10 sm:grid-cols-2">{specRows(p).map(([k, v]) => <div key={k} className="flex justify-between gap-4 border-b border-line/50 py-2.5"><dt className="text-muted">{k}</dt><dd className="text-right">{v}</dd></div>)}</dl>
        </section>
        <section className="mt-14" aria-labelledby="similar">
          <h2 id="similar" className="text-2xl font-semibold">Similar phones</h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {similar.map((o) => (
              <li key={o.id} className="flex flex-col rounded-3xl border border-line bg-card/75 p-4">
                <PhoneArt color={o.color} brand={o.brand} imageUrl={o.imageUrl} alt="" className="h-28 w-auto self-start" />
                <p className="mt-3 text-sm text-muted">{o.brand}</p>
                <p className="font-semibold leading-tight"><Link href={`/phone/${o.id}`} className="hover:underline">{o.model}</Link></p>
                <p className="mb-3 mt-1 tabular-nums">{inr(o.priceInr)}</p>
                <Link href={vsPath(p.id, o.id)} aria-label={`${fullName(p)} vs ${fullName(o)}`} className="mt-auto text-sm font-semibold text-accent hover:underline">Compare the two</Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <Footer note={note} />
    </>
  );
}
