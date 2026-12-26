import { NextResponse } from "next/server";
import { rankChips } from "@/lib/chips";
import { getPhones } from "@/lib/repo";
import type { Phone } from "@/lib/types";

export const dynamic = "force-dynamic";

export type IndexPhone = Pick<Phone, "id" | "brand" | "model" | "color" | "imageUrl" | "priceInr">;
export interface SiteIndex { phones: IndexPhone[]; chips: { id: string; name: string; rating: number }[] }

/** GET /api/index: the short list behind the header search and the compare dock. Newest phones first. */
export async function GET() {
  const { phones } = await getPhones();
  const body: SiteIndex = {
    phones: [...phones].sort((a, b) => b.launch.localeCompare(a.launch)).map(({ id, brand, model, color, imageUrl, priceInr }) => ({ id, brand, model, color, imageUrl, priceInr })),
    chips: rankChips().map(({ id, name, rating }) => ({ id, name, rating })),
  };
  return NextResponse.json(body, { headers: { "Cache-Control": "public, max-age=300" } });
}
