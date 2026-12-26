/** Reads the India price, stock state and dated price news from a Beebom Gadgets phone page. */
import type { PriceKind } from "../src/lib/priceHistory";

export type Row = [date: string, priceInr: number, kind: PriceKind, before?: number];
export interface PageFacts {
  priceInr: number | null;
  inStock: boolean;
  /** The version the page says the price is for */
  version: { ram: number; storage: number } | null;
  launch: Row | null;
  news: Row[];
  /** Lines that mention a rupee price but were not understood, for checking by hand */
  unread: string[];
}

const ENT: Record<string, string> = { quot: '"', amp: "&", lt: "<", gt: ">", apos: "'", nbsp: " " };
const decode = (s: string) => s.replace(/&(?:#x([0-9a-f]+)|#(\d+)|(\w+));/gi, (m, h, d, n) => (h ? String.fromCodePoint(parseInt(h, 16)) : d ? String.fromCodePoint(+d) : ENT[n] ?? m));
const plain = (s: string) => decode(s.replace(/<[^>]+>/g, "")).replace(/\s+/g, " ").trim();
const rupees = (s: string) => Number(s.replace(/,/g, ""));
const MONTHS = "janfebmaraprmayjunjulaugsepoctnovdec";

/** "Nov 16, 2026" and "16 Nov 2026" to "2026-11-16" */
export function isoDate(s: string): string | null {
  const m = /([A-Za-z]{3})[a-z]*\.? (\d{1,2}), (\d{4})/.exec(s), n = m ? null : /(\d{1,2}) ([A-Za-z]{3})[a-z]*\.? (\d{4})/.exec(s);
  const [d, mon, y] = m ? [m[2], m[1], m[3]] : n ? [n[1], n[2], n[3]] : [];
  const i = mon ? MONTHS.indexOf(mon.toLowerCase()) : -1;
  return i < 0 || i % 3 ? null : `${y}-${String(i / 3 + 1).padStart(2, "0")}-${d!.padStart(2, "0")}`;
}

const MONEY = "(?:₹|Rs\\.?|INR)\\s?([\\d,]*\\d)";
const re = (s: string) => new RegExp(s.replace(/₹₹/g, MONEY), "i");
const CHANGE: [RegExp, before: number, after: number][] = [
  [re("from ₹₹ to ₹₹"), 1, 2],
  [re("(?:to|at) ₹₹(?:(?: in)? India)?,? (?:up from|down from|from|instead of|compared to) ₹₹"), 2, 1],
];
const RUMOUR = /expected|leak|rumou?r|tipped|may be|might|could|likely|reportedly|around ₹/i;
const OFFER = /\b(?:bank|offers?|effective|exchange|discounts?|coupons?|cashback|introductory|no-cost EMI)\b/i;
/** The launch price comes from the page's own launch block, so launch lines are not needed. */
const LAUNCH = /launch(?:ed|es)|gone official|now official|officially/i;
const VERSION = /(\d+)\s?GB(?: RAM)?(?: \+ | and |\/)(\d+)\s?(GB|TB)/i;
const FESTIVAL = new RegExp(`with an offer price of ${MONEY} during`, "i");
const SALE = /on sale|sale (?:is|has|starts|begins|went)|available (?:for|to) (?:purchase|buy)|open for purchase|up for (?:sale|grabs)|with sale|first sale/i;

/**
 * One dated news line. null = no price in it, undefined = there is one but the line is not clear enough to use.
 * `base` is the version the site's price is for: news about another version is left out.
 */
export function readNews(date: string, text: string, base?: { ram: number; storage: number } | null): Row | null | undefined {
  const money = text.match(new RegExp(MONEY, "gi"));
  if (!money || RUMOUR.test(text)) return null;
  const iso = isoDate(date);
  const v = VERSION.exec(text);
  if (v && (!base || +v[1] !== base.ram || +v[2] * (/tb/i.test(v[3]) ? 1024 : 1) !== base.storage)) return undefined;
  const f = FESTIVAL.exec(text);
  if (iso && f && money.length === 1) return [iso, rupees(f[1]), "offer"];
  if (!iso || OFFER.test(text)) return LAUNCH.test(text) ? null : undefined;
  for (const [r, b, a] of CHANGE) { const m = r.exec(text); if (m) return [iso, rupees(m[a]), "change", rupees(m[b])]; }
  if (SALE.test(text) && money.length === 1) return [iso, rupees(new RegExp(MONEY, "i").exec(text)![1]), "sale"];
  return LAUNCH.test(text) ? null : undefined;
}

/** The page keeps the older timeline lines in a data attribute, as nested [type, value] pairs. */
function hiddenNews(section: string): [string, string][] {
  const m = /props="([^"]*hiddenTimelines[^"]*)"/.exec(section);
  if (!m) return [];
  const un = (v: unknown): unknown => (Array.isArray(v) && v.length === 2 && v[0] === 1 ? (v[1] as unknown[]).map(un) : Array.isArray(v) && v.length === 2 && v[0] === 0 ? un(v[1]) : v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, un(x)])) : v);
  const list = (un(JSON.parse(decode(m[1]))) as { hiddenTimelines?: { date: string; description: string }[] }).hiddenTimelines ?? [];
  return list.map((e) => [e.date, e.description]);
}

export function readPage(html: string, base?: { ram: number; storage: number } | null): PageFacts {
  const schema = /<script id="product-schema"[^>]*>([\s\S]*?)<\/script>/.exec(html);
  let offered: number | null = null;
  try { const o = schema && JSON.parse(schema[1]).offers; offered = o?.priceCurrency === "INR" && Number(o.price) > 0 ? Number(o.price) : null; } catch { /* no usable price block */ }
  const text = plain(html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " "));
  const now = /lowest price right now is ₹([\d,]+)/.exec(text), ver = /starts at ₹[\d,]+ for the (\d+)\s*GB \+ (\d+)\s*(GB|TB)/.exec(text);
  const launchPrice = /&quot;launchDetails&quot;:\[0,\{&quot;price&quot;:\[0,&quot;₹([\d,]+)&quot;\]/.exec(html), launchedOn = /Launched on: ?(\d{1,2} [A-Z][a-z]{2} \d{4})/.exec(text);
  const launchDate = launchedOn && isoDate(launchedOn[1]);
  const start = html.indexOf('id="timeline"'), end = html.indexOf("<section", start + 1);
  const section = start < 0 ? "" : html.slice(start, end < 0 ? undefined : end);
  const shown = Array.from(section.matchAll(/timelineDate[^>]*>([^<]*)<\/span><p[^>]*>([\s\S]*?)<\/p>/g), (m): [string, string] => [plain(m[1]), plain(m[2])]);
  const news: Row[] = [], unread: string[] = [];
  for (const [d, t] of [...shown, ...hiddenNews(section)]) {
    const r = readNews(d, plain(t), base);
    if (r) news.push(r); else if (r === undefined) unread.push(`${d}: ${plain(t)}`);
  }
  return {
    priceInr: offered ?? (now ? rupees(now[1]) : null),
    inStock: /Market status: ?(?:In Stock|Launched|Offline Only)/i.test(text),
    version: ver ? { ram: +ver[1], storage: ver[3] === "TB" ? +ver[2] * 1024 : +ver[2] } : null,
    launch: launchPrice && launchDate ? [launchDate, rupees(launchPrice[1]), "launch"] : null,
    news, unread,
  };
}
