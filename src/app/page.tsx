import Link from "next/link";
import { ArrowRight, Check, Crosshair, Flame, Puzzle } from "lucide-react";
import { fullName } from "@/components/name";
import { getPhones } from "@/lib/repo";
import { neutralRating, valueMap } from "@/lib/engine";
import type { Phone } from "@/lib/types";
import { PhoneArt } from "@/components/PhoneArt";
import { PhoneTile } from "@/components/PhoneTile";
import { ScoreBar } from "@/components/ScoreBar";
import { Footer } from "@/components/Footer";
import { Hero } from "@/components/Hero";
import { HomeSearch } from "@/components/HomeSearch";
import { GlowGroup } from "@/components/ui/GlowGroup";
import { HoverGrid } from "@/components/ui/HoverGrid";
import { Lamp } from "@/components/ui/Lamp";
import { Marquee } from "@/components/ui/Marquee";
import { MovingBorderLink } from "@/components/ui/MovingBorder";
import { inr } from "@/lib/format";

type Scored = { p: Phone; r: number };

export default async function Home() {
  const { phones, note } = await getPhones();
  const vm = valueMap(phones);
  const all: Scored[] = phones.map((p) => ({ p, r: neutralRating(p, vm) }));
  const popular = all.filter((x) => !x.p.retired).sort((a, b) => b.p.popularity * 1.2 + b.r - (a.p.popularity * 1.2 + a.r)).slice(0, 6);
  const strip = [...phones].sort((a, b) => b.launch.localeCompare(a.launch)).slice(0, 14);

  return (
    <>
      <Hero />

      <section aria-labelledby="newest">
        <div className="mx-auto mb-4 flex max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <h2 id="newest" className="text-xl font-bold sm:text-2xl">Newest phones</h2>
          <Link href="/explore" className="inline-flex shrink-0 items-center gap-2 rounded-full border border-line bg-card/75 px-4 py-2.5 text-sm font-semibold hover:border-accent">Browse all {phones.length} <ArrowRight size={16} /></Link>
        </div>
        <Marquee label="Newest phones" seconds={70}>
          {strip.map((p) => (
            <Link key={p.id} href={`/phone/${p.id}`} className="mr-3 flex items-center gap-3 rounded-2xl border border-line bg-card/75 py-2.5 pl-3 pr-5 hover:border-accent">
              <PhoneArt color={p.color} brand={p.brand} imageUrl={p.imageUrl} alt="" className="h-14 w-auto" />
              <span className="whitespace-nowrap"><span className="block font-semibold leading-tight">{fullName(p)}</span><span className="text-sm tabular-nums text-muted">{inr(p.priceInr)}</span></span>
            </Link>
          ))}
        </Marquee>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="how">
        <h2 id="how" className="text-3xl font-bold sm:text-4xl">How we find your phone</h2>
        <GlowGroup className="mt-8">
          <ol className="grid gap-4 md:grid-cols-6">
            <li className="glow flex flex-col rounded-3xl border border-line bg-card/75 p-6 md:col-span-4 md:flex-row md:items-center md:gap-8 md:p-8">
              <div className="md:flex-1">
                <h3 className="text-xl font-semibold">1. You answer in plain words</h3>
                <p className="mt-2 text-muted">We ask how you game, take photos and charge. We never ask about processors or panel types.</p>
              </div>
              <div className="mt-6 space-y-2 md:mt-0 md:flex-1" aria-hidden="true">
                <p className="font-semibold">How seriously do you game?</p>
                {[{ i: Puzzle, t: "Casual games like Candy Crush" }, { i: Crosshair, t: "Games like BGMI and COD Mobile", on: true }, { i: Flame, t: "Heavy gaming with high graphics" }].map((o) => (
                  <div key={o.t} className={`flex items-center gap-3 rounded-2xl border p-3 text-sm ${o.on ? "border-accent bg-accent/15" : "border-line"}`}><o.i size={18} className="text-accent" /><span className="flex-1">{o.t}</span>{o.on && <Check size={16} className="text-accent" />}</div>
                ))}
              </div>
            </li>
            <li className="glow rounded-3xl border border-line bg-card/75 p-6 md:col-span-2 md:p-8">
              <h3 className="text-xl font-semibold">2. Your answers set the weights</h3>
              <p className="mt-2 text-muted">A gamer and a photographer see different rankings from the same phones.</p>
              <div className="mt-6 space-y-3" aria-hidden="true"><ScoreBar label="Performance" value={38} /><ScoreBar label="Battery" value={24} /><ScoreBar label="Camera" value={12} /></div>
            </li>
            <li className="glow rounded-3xl border border-line bg-card/75 p-6 md:col-span-6 md:grid md:grid-cols-2 md:items-center md:gap-8 md:p-8">
              <div>
                <h3 className="text-xl font-semibold">3. You get a shortlist with reasons</h3>
                <p className="mt-2 max-w-md text-muted">Each match says why it fits and what you give up, so you can disagree with us.</p>
              </div>
              <ul className="mt-6 space-y-2 md:mt-0" aria-hidden="true">
                <li className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-good" />Smooth in BGMI-class games</li>
                <li className="flex gap-2"><Check size={18} className="mt-0.5 shrink-0 text-good" />Battery that lasts a full day</li>
                <li className="flex gap-2 text-muted"><span className="w-[18px] shrink-0 text-center font-bold text-warn">!</span>The camera is good, but not the best at this price</li>
              </ul>
            </li>
          </ol>
        </GlowGroup>
      </section>

      <section className="mx-auto mt-24 max-w-6xl px-4 sm:px-6" aria-labelledby="popular">
        <div className="flex flex-wrap items-end justify-between gap-5">
          <h2 id="popular" className="text-3xl font-bold sm:text-4xl">Popular picks</h2>
          <HomeSearch examples={popular.slice(0, 4).map(({ p }) => `Try “${p.model}”`)} />
        </div>
        <HoverGrid className="-mx-2 mt-6 grid sm:grid-cols-2 lg:grid-cols-3">
          {popular.map(({ p, r }) => <PhoneTile key={p.id} phone={p} rating={r} detail={p.pros[0]} />)}
        </HoverGrid>
      </section>

      <section className="mt-24">
        <Lamp>
          <h2 className="mx-auto max-w-2xl px-4 text-3xl font-bold sm:text-5xl">Two minutes now, or two weeks of reviews</h2>
          <div className="mt-8"><MovingBorderLink href="/quiz?new=1">Find my phone <ArrowRight size={18} /></MovingBorderLink></div>
        </Lamp>
      </section>
      <Footer note={note} />
    </>
  );
}
