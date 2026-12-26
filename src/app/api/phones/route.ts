import { NextResponse } from "next/server";
import { getPhones } from "@/lib/repo";

export const dynamic = "force-dynamic";

/** GET /api/phones?q=&brand=&max=&ids=a,b,c&limit=&offset= */
export async function GET(req: Request) {
  const u = new URL(req.url);
  const { phones, note, source } = await getPhones();
  const q = (u.searchParams.get("q") || "").toLowerCase().trim();
  const brand = u.searchParams.get("brand");
  const maxParam = u.searchParams.get("max");
  let max = Infinity;
  if (maxParam !== null && maxParam.trim() !== "") {
    const parsed = Number(maxParam);
    if (!Number.isFinite(parsed) || parsed < 0) {
      return NextResponse.json({ error: "max must be a non-negative number." }, { status: 400 });
    }
    max = parsed;
  }
  const ids = u.searchParams.get("ids")?.split(",").filter(Boolean);
  let list = phones.filter((p) => p.priceInr <= max);
  if (q) list = list.filter((p) => `${p.brand} ${p.model} ${p.chipset}`.toLowerCase().includes(q));
  if (brand) list = list.filter((p) => p.brand.toLowerCase() === brand.toLowerCase());
  if (ids) {
    const byId = new Map(list.map((p) => [p.id, p]));
    list = ids.map((id) => byId.get(id)).filter((p): p is NonNullable<typeof p> => !!p);
  }
  const count = list.length;
  const offset = Math.max(0, Number.parseInt(u.searchParams.get("offset") || "0", 10) || 0);
  const limitParam = u.searchParams.get("limit");
  if (limitParam !== null && limitParam.trim() !== "") {
    const limit = Math.max(0, Number.parseInt(limitParam, 10) || 0);
    list = list.slice(offset, offset + limit);
  } else if (offset > 0) {
    list = list.slice(offset);
  }
  return NextResponse.json({ phones: list, note, source, count });
}
