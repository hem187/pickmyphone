import type { Phone } from "./types";
import raw from "@/data/price-history.json";

/**
 * launch = launch price, sale = price on the first day of sale, offer = price during a shop's festival sale, change = a reported price change, check = price seen in a shop,
 * last = the phone was out of stock on that day, so this is the last price seen and its own date is not known.
 */
export type PriceKind = "launch" | "sale" | "offer" | "change" | "check" | "last";
export interface PricePoint {
  date: string; // YYYY-MM-DD
  priceInr: number;
  kind: PriceKind;
  /** Only for a change: the price right before it */
  before?: number;
}

type Row = [date: string, priceInr: number, kind: PriceKind, before?: number];
const ROWS = raw.phones as unknown as Record<string, Row[]>;

/** Every known price of a phone, oldest first. Only recorded prices: nothing is filled in between them. */
export function priceHistory(p: Phone): PricePoint[] {
  const points = (ROWS[p.id] ?? []).map(([date, priceInr, kind, before]) => ({ date, priceInr, kind, ...(before ? { before } : {}) }));
  if (points.length || !p.priceChecked) return points;
  return [{ date: p.priceChecked, priceInr: p.priceInr, kind: p.inStock === false ? "last" : "check" }];
}

export interface PriceSummary { lowest: number; highest: number; launch?: number; latest: PricePoint }
export function summarize(points: PricePoint[]): PriceSummary | null {
  const latest = points[points.length - 1];
  if (!latest) return null;
  const all = points.flatMap((x) => [x.priceInr, ...(x.before ? [x.before] : [])]);
  return { lowest: Math.min(...all), highest: Math.max(...all), launch: points.find((x) => x.kind === "launch")?.priceInr, latest };
}
