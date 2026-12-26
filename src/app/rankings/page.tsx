import Link from "next/link";
import { Footer } from "@/components/Footer";
import { PhoneRanking, type RankingItem } from "@/components/PhoneRanking";
import { findChip } from "@/lib/chips";
import { neutralRating, neutralScores, valueMap } from "@/lib/engine";
import { getPhones } from "@/lib/repo";

export const metadata = { title: "Phone rankings – PickMyPhone", description: "Phones sold in India ranked overall and by performance, camera, battery, display and value." };
export const dynamic = "force-dynamic";

export default async function Rankings() {
  const { phones, note } = await getPhones();
  const vm = valueMap(phones);
  const items: RankingItem[] = phones.map((p) => {
    const s = neutralScores(p, phones), r = (n: number) => Math.round(n * 10) / 10;
    return { id: p.id, brand: p.brand, model: p.model, color: p.color, imageUrl: p.imageUrl, launch: p.launch, priceInr: p.priceInr, chipset: p.chipset, chipId: findChip(p.chipset)?.id, inStock: p.inStock !== false, retired: p.retired,
      scores: { overall: neutralRating(p, vm), performance: r(s.performance), camera: r(s.camera), battery: r(s.battery), display: r(s.display), value: r(s.value) } };
  });
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">Phone rankings</h1>
        <p className="mt-3 max-w-2xl text-muted">Phones sold in India, ranked the same way for everyone. For a list built around you, <Link href="/quiz?new=1" className="font-semibold text-accent hover:underline">take the quiz</Link>.</p>
        <div className="mt-8"><PhoneRanking items={items} /></div>
      </div>
      <Footer note={note} />
    </>
  );
}
