/**
 * Compliant data-import pipeline.
 *
 *   npm run data:import -- data/import/my-licensed-phones.json [--write]
 *
 * Input: a JSON array of phone records in the same shape as src/lib/types.ts `Phone`
 * (supply them from a licensed dataset, a permitted API, or manual entry from official specs).
 * The script validates every record, REFUSES records that lack a source URL / licence note, flags suspicious values,
 * and with --write saves them to Supabase (if configured) or src/data/imported.json.
 *
 * It never scrapes websites. NanoReview's terms must be respected: obtain written permission or a licensed feed first.
 */
import { readFileSync, writeFileSync } from "fs";
import type { Phone } from "../src/lib/types";

const file = process.argv[2];
const write = process.argv.includes("--write");
if (!file) { console.error("Usage: npm run data:import -- <file.json> [--write]"); process.exit(1); }

const num = (v: unknown, lo: number, hi: number) => typeof v === "number" && v >= lo && v <= hi;
function check(p: Partial<Phone>, i: number): string[] {
  const e: string[] = [];
  const at = `#${i} ${p.id ?? "(no id)"}`;
  if (!p.id || !/^[a-z0-9-]+$/.test(p.id)) e.push(`${at}: id must be lowercase-kebab`);
  if (!p.brand || !p.model) e.push(`${at}: brand and model required`);
  if (!num(p.priceInr, 1000, 500000)) e.push(`${at}: priceInr out of range (₹1,000–₹5,00,000)`);
  for (const k of ["perf", "gpu", "thermal", "endurance"] as const) if (!num(p[k], 0, 100)) e.push(`${at}: ${k} must be 0-100`);
  if (!num(p.batteryMah, 1500, 12000)) e.push(`${at}: batteryMah out of range`);
  if (!num(p.chargeW, 5, 300)) e.push(`${at}: chargeW out of range`);
  if (!p.display || !num(p.display.hz, 30, 240)) e.push(`${at}: display.hz invalid`);
  if (!p.source?.url || !/^https?:\/\//.test(p.source.url)) e.push(`${at}: source.url is required (attribution)`);
  if (!p.source?.note) e.push(`${at}: source.note must describe the licence/permission or official-spec origin`);
  if (!p.lastUpdated || !/^\d{4}-\d{2}-\d{2}$/.test(p.lastUpdated)) e.push(`${at}: lastUpdated must be YYYY-MM-DD`);
  if (!["verified", "sourced", "sample"].includes(p.dataQuality ?? "")) e.push(`${at}: dataQuality must be 'verified', 'sourced' or 'sample'`);
  return e;
}

async function main() {
  const rows = JSON.parse(readFileSync(file, "utf8")) as Partial<Phone>[];
  const errors = rows.flatMap(check);
  if (errors.length) { console.error(errors.join("\n")); console.error(`\n${errors.length} problem(s). Nothing written.`); process.exit(1); }
  console.log(`${rows.length} records valid.`);
  if (!write) return console.log("Dry run. Re-run with --write to save.");
  const url = process.env.SUPABASE_URL, key = process.env.SUPABASE_SERVICE_KEY;
  if (url && key) {
    const payload = rows.map((p) => ({ id: p.id, brand: p.brand, model: p.model, price_inr: p.priceInr, chipset: p.chipset, source_url: p.source!.url, data_quality: p.dataQuality, last_updated: p.lastUpdated, data: p }));
    const res = await fetch(`${url}/rest/v1/phones`, { method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", Prefer: "resolution=merge-duplicates,return=minimal" }, body: JSON.stringify(payload) });
    if (!res.ok) { console.error(res.status, await res.text()); process.exit(1); }
    console.log("Upserted into Supabase.");
  } else {
    writeFileSync("src/data/imported.json", JSON.stringify(rows, null, 2));
    console.log("Supabase not configured: wrote src/data/imported.json. The site picks it up on the next build.");
  }
}
main();
