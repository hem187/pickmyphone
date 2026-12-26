import { neutralScores } from "./engine";
import { CATS } from "./types";
import type { Phone } from "./types";

const yearsApart = (a: Phone, b: Phone) => Math.abs(Number(a.launch.slice(0, 4)) - Number(b.launch.slice(0, 4)));

/** Phones someone looking at `p` would also consider: close in price first, then close in what they are good at. */
export function similarPhones(p: Phone, phones: Phone[], count = 4): Phone[] {
  const mine = neutralScores(p, phones);
  return phones
    .filter((o) => o.id !== p.id && !!o.foldable === !!p.foldable && (p.retired || !o.retired))
    .map((o) => {
      const s = neutralScores(o, phones);
      const gap = CATS.reduce((t, c) => t + Math.abs(s[c] - mine[c]), 0) / CATS.length;
      return { o, d: Math.abs(Math.log(o.priceInr / p.priceInr)) * 100 + gap + (o.inStock === false ? 12 : 0) + (p.retired ? yearsApart(p, o) * 15 : 0) };
    })
    .sort((a, b) => a.d - b.d).slice(0, count).map((x) => x.o);
}

/** One address per pair, whichever phone comes first. */
export const vsPath = (a: string, b: string) => `/vs/${[a, b].sort().join("-vs-")}`;
