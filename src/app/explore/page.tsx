import { getPhones } from "@/lib/repo";
import { neutralRating, neutralScores, valueMap } from "@/lib/engine";
import { PhoneList, type ListItem } from "@/components/PhoneList";
import { findChip } from "@/lib/chips";
import { Footer } from "@/components/Footer";

export const metadata = { title: "Explore all phones – PickMyPhone" };
export const dynamic = "force-dynamic";

export default async function Explore({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const raw = (await searchParams).q;
  const q = Array.isArray(raw) ? raw[0] : raw;
  const { phones, note } = await getPhones();
  const vm = valueMap(phones);
  const items: ListItem[] = phones.map((p) => {
    const s = neutralScores(p, phones), r = Math.round;
    return {
      phone: { id: p.id, brand: p.brand, model: p.model, color: p.color, imageUrl: p.imageUrl, priceInr: p.priceInr, inStock: p.inStock, retired: p.retired, launch: p.launch, chipset: p.chipset, batteryMah: p.batteryMah, foldable: p.foldable,
        chipMaker: findChip(p.chipset)?.maker, maxRam: Math.max(...p.ramOptions), maxStorage: Math.max(...p.storageOptions), sizeIn: p.display.sizeIn, mainMp: p.camera.mainMp, fiveG: p.features.fiveG },
      rating: neutralRating(p, vm), scores: { performance: r(s.performance), camera: r(s.camera), battery: r(s.battery), display: r(s.display) },
    };
  });
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">All phones</h1>
        <p className="mt-3 max-w-2xl text-muted">Search and filter the whole list. Ratings here are general-purpose; take the quiz for a ranking built around you.</p>
        <div className="mt-8"><PhoneList key={q ?? ""} items={items} initialQuery={q ?? ""} /></div>
      </div>
      <Footer note={note} />
    </>
  );
}
