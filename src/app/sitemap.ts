import type { MetadataRoute } from "next";
import { BEST } from "@/lib/best";
import { rankChips } from "@/lib/chips";
import { getPhones } from "@/lib/repo";
import { similarPhones, vsPath } from "@/lib/similar";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { phones } = await getPhones();
  const pairs = new Set(phones.flatMap((p) => similarPhones(p, phones, 3).map((o) => vsPath(p.id, o.id))));
  return [
    ...["", "/quiz", "/explore", "/rankings", "/processors", "/compare", "/privacy", "/disclaimer"].map((path) => ({ url: SITE_URL + path })),
    ...BEST.map((b) => ({ url: `${SITE_URL}/best/${b.slug}` })),
    ...phones.map((p) => ({ url: `${SITE_URL}/phone/${p.id}`, lastModified: p.lastUpdated })),
    ...rankChips().map((c) => ({ url: `${SITE_URL}/processors/${c.id}` })),
    ...Array.from(pairs, (path) => ({ url: SITE_URL + path })),
  ];
}
