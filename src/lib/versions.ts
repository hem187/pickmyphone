import type { Phone } from "./types";
import { gb } from "./format";

export interface Offer {
  priceInr: number;
  /** e.g. "12GB + 256GB". Missing when the source did not say which version the price is for. */
  label?: string;
  /** true = a version with enough storage exists, but we only have the price of a smaller one */
  unconfirmed: boolean;
  lastKnown: boolean;
}

/** The cheapest version of a phone with at least `storageGb`, and what it costs. */
export function offerFor(p: Phone, storageGb: number): Offer {
  const [base, ...dearer] = p.versions ?? [];
  const label = (v: { ram: number; storage: number }) => `${v.ram}GB + ${gb(v.storage)}`;
  const baseStorage = base?.storage ?? Math.min(...p.storageOptions);
  const main = { priceInr: p.priceInr, label: base && label(base), lastKnown: false };
  if (baseStorage >= storageGb) return { ...main, unconfirmed: false };
  const fit = dearer.filter((v) => v.storage >= storageGb && v.priceInr).sort((a, b) => a.priceInr! - b.priceInr!)[0];
  if (fit) return { priceInr: fit.priceInr!, label: label(fit), unconfirmed: false, lastKnown: !!fit.lastKnown };
  return { ...main, unconfirmed: Math.max(...p.storageOptions) >= storageGb };
}
