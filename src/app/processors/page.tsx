import Link from "next/link";
import { ChipTable } from "@/components/ChipTable";
import { Footer } from "@/components/Footer";
import { CHIPS_CHECKED_ON } from "@/data/chips";
import { phonesWithChip, rankChips } from "@/lib/chips";
import { getPhones } from "@/lib/repo";

export const metadata = { title: "Mobile processor ranking – PickMyPhone", description: "Phone processors ranked by CPU and graphics speed, with the phones that use each one." };
export const dynamic = "force-dynamic";

export default async function Processors() {
  const { phones, note } = await getPhones();
  const chips = rankChips().map((c) => ({ ...c, phoneCount: phonesWithChip(c, phones).length }));
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">Processor ranking</h1>
        <p className="mt-3 max-w-2xl text-muted">The chip decides how fast a phone feels and how well it runs games. Tap a processor to see its results and the phones that use it, or <Link href="/processors/compare" className="font-semibold text-accent hover:underline">compare two processors</Link>.</p>
        <div className="mt-8"><ChipTable chips={chips} /></div>
        <section className="mt-10 max-w-3xl text-sm text-muted" aria-labelledby="chip-method">
          <h2 id="chip-method" className="text-xl font-semibold text-fg">How the rating works</h2>
          <p className="mt-3">60% of the rating is CPU speed from Geekbench 6 (multi-core counts a little more than single-core) and 40% is the graphics part of AnTuTu. Chips from before 2023 have no graphics figure, because they were tested with older AnTuTu versions that can&apos;t be compared. For those, the rating assumes the graphics level that chips of the same CPU speed usually have.</p>
          <p className="mt-3">Results were measured on retail phones by Beebom Gadgets and collected on {CHIPS_CHECKED_ON}. They vary with cooling and app version, so treat gaps of a point or two as a tie. AnTuTu results from iPhones and Android phones are not strictly comparable.</p>
        </section>
      </div>
      <Footer note={note} />
    </>
  );
}
