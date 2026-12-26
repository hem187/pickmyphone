/**
 * Looks up today's price of every phone and adds it to the price history.
 *
 *   npm run prices:record                    all phones, about 20 minutes, one page at a time
 *   npm run prices:record -- vivo-v80 poco-x8   only these phones
 *   npm run prices:record -- --dry           show what would change, write nothing
 *
 * It reads each phone's own source page (`sourceUrl` in src/data/phones.json) and updates two files:
 *   src/data/price-history.json   one more dated price per phone, plus price changes reported since launch
 *   src/data/phones.json          the price and stock state shown on the site
 * A phone that is out of stock, whose page fails, or whose page has a price for another version keeps its old price.
 * Phones sold only in shops have no online price to record. Nothing is ever guessed.
 * Check that the source site still allows this before you run it for a public site.
 * --from <folder> --date YYYY-MM-DD reads saved pages (<slug>.html.gz) instead of the web.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import path from "node:path";
import { readPage, type Row } from "./price-page";

const HISTORY = "src/data/price-history.json", PHONES = "src/data/phones.json";
interface RawPhone { id: string; priceInr: number; inStock: boolean; sourceUrl: string; versions?: (number | boolean)[][] }
const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(n); return i < 0 ? undefined : args.splice(i, 2)[1]; };
const from = opt("--from"), given = opt("--date"), dry = args.includes("--dry"), only = new Set(args.filter((a) => !a.startsWith("--")));
const today = given ?? new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function load(url: string): Promise<string> {
  const slug = path.basename(new URL(url).pathname);
  if (from) return gunzipSync(readFileSync(path.join(from, `${slug}.html.gz`))).toString("utf8");
  await wait(700);
  const res = await fetch(url, { signal: AbortSignal.timeout(40000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.text();
}

const order = { launch: 0, sale: 1, offer: 2, change: 2, last: 3, check: 3 };
/** Sorted, without repeats. Between two checks at the same price only the first and the newest are kept, so the file stays small. */
export function tidy(rows: Row[]): Row[] {
  const seen = new Map<string, Row>();
  for (const r of rows) seen.set(r[2] === "check" || r[2] === "last" ? `${r[0]} seen` : r[2] === "launch" ? "launch" : `${r[0]} ${r[2]}`, r);
  const launch = seen.get("launch");
  if (launch && seen.get(`${launch[0]} sale`)?.[1] === launch[1]) seen.delete(`${launch[0]} sale`);
  const all = Array.from(seen.values()).sort((a, b) => a[0].localeCompare(b[0]) || order[a[2]] - order[b[2]]);
  return all.filter((r, i) => {
    const p = all[i - 1], n = all[i + 1];
    return !(p && n && r[2] === p[2] && r[2] === n[2] && (r[2] === "check" || r[2] === "last") && r[1] === p[1] && r[1] === n[1]);
  });
}

async function main() {
  const phones = JSON.parse(readFileSync(PHONES, "utf8")) as RawPhone[];
  const history = JSON.parse(readFileSync(HISTORY, "utf8")) as { phones: Record<string, Row[]> };
  const list = only.size ? phones.filter((p) => only.has(p.id)) : phones;
  if (!list.length) throw new Error("No phone with that id");
  let read = 0, moved = 0, failsInARow = 0;
  const problems: string[] = [];
  for (const p of list) {
    try {
      const base = p.versions?.[0];
      const f = readPage(await load(p.sourceUrl), base ? { ram: Number(base[0]), storage: Number(base[1]) } : null);
      failsInARow = 0;
      const launchPrice = f.launch?.[1] ?? p.priceInr;
      const sane = (n: number) => n >= launchPrice * 0.3 && n <= launchPrice * 2.5;
      // A first sale far below the launch price is the price of a smaller model in the same series.
      const otherModel = (r: Row) => r[2] === "sale" && r[1] < launchPrice * 0.75 && !!f.launch && Date.parse(r[0]) - Date.parse(f.launch[0]) < 60 * 86400000;
      const rows = [...(history.phones[p.id] ?? []), ...(f.launch ? [f.launch] : []), ...f.news.filter((r) => sane(r[1]) && (!r[3] || sane(r[3])) && r[0] >= (f.launch?.[0] ?? "") && !otherModel(r))];
      for (const u of f.unread) problems.push(`${p.id}: not used, check by hand: ${u}`);
      const other = f.version && base && (f.version.ram !== base[0] || f.version.storage !== base[1]);
      // The figures on an out-of-stock page are old and often disagree, so the price we already had stays.
      const price = f.inStock ? f.priceInr : p.priceInr;
      if (other) problems.push(`${p.id}: the page's price is for another version, not recorded`);
      else if (price === null || !sane(price)) problems.push(`${p.id}: no usable price on the page${price === null ? "" : ` (${price})`}`);
      else {
        rows.push([today, price, f.inStock ? "check" : "last"]);
        if (price !== p.priceInr) { moved++; console.log(`${p.id}: ${p.priceInr} -> ${price}`); }
        p.priceInr = price; p.inStock = f.inStock; read++;
      }
      history.phones[p.id] = tidy(rows);
    } catch (e) {
      problems.push(`${p.id}: ${(e as Error).message}`);
      if (++failsInARow >= 6) { problems.push("Stopped: six pages in a row failed."); break; }
    }
  }
  if (problems.length) console.log(problems.join("\n"));
  console.log(`${read} of ${list.length} prices recorded for ${today}, ${moved} changed, ${problems.length} notes.`);
  if (dry || !read) return;
  const lines = Object.entries(history.phones).map(([id, r]) => `${JSON.stringify(id)}:${JSON.stringify(r)}`);
  writeFileSync(HISTORY, `{"phones":{\n${lines.join(",\n")}\n}}\n`);
  writeFileSync(PHONES, `[\n${phones.map((p) => `  ${JSON.stringify(p)}`).join(",\n")}\n]\n`);
}
if (process.argv[1]?.includes("record-prices")) main().catch((e) => { console.error(e); process.exit(1); });
