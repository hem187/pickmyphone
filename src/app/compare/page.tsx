import { getPhones } from "@/lib/repo";
import { CompareClient } from "@/components/CompareClient";
import { Footer } from "@/components/Footer";

export const metadata = { title: "Compare phones – PickMyPhone" };
export const dynamic = "force-dynamic";

export default async function ComparePage({ searchParams }: { searchParams: Promise<{ ids?: string | string[] }> }) {
  const { phones, note } = await getPhones();
  const initialIds = String((await searchParams).ids ?? "").split(",").filter(Boolean).slice(0, 4);
  return (
    <>
      <div className="mx-auto max-w-6xl px-4 pt-10 sm:px-6 sm:pt-14">
        <h1 className="text-4xl font-bold sm:text-5xl">Compare phones</h1>
        <p className="mt-3 text-muted">Up to four phones side by side. The best value in each row is highlighted.</p>
        <div className="mt-8"><CompareClient key={initialIds.join()} initial={initialIds.flatMap((id) => phones.find((p) => p.id === id) ?? [])} /></div>
      </div>
      <Footer note={note} />
    </>
  );
}
