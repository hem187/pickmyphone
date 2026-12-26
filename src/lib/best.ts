import { neutralRating, neutralScores, valueMap } from "./engine";
import type { CatKey, Phone } from "./types";
import { inr } from "./format";

export interface BestList { slug: string; title: string; intro: string; scoreLabel: string; max: number; min: number; by: CatKey | "overall" }

const under = (max: number, min: number): BestList => ({
  slug: `phones-under-${max}`, title: `Best phones under ${inr(max)}`, max, min, by: "overall", scoreLabel: "overall",
  intro: `Phones from ${inr(min)} to ${inr(max)}, ranked by our overall rating: speed, camera, battery, display, software, build, charging and value.`,
});
const kind = (slug: string, name: string, by: CatKey, max: number, intro: string): BestList => ({ slug: `${slug}-under-${max}`, title: `Best ${name} under ${inr(max)}`, max, min: 0, by, scoreLabel: by, intro });

export const BEST: BestList[] = [
  under(15000, 7000), under(20000, 12000), under(25000, 17000), under(30000, 20000), under(40000, 28000), under(50000, 35000),
  kind("gaming-phones", "gaming phones", "performance", 30000, "Ranked by chip speed, graphics, memory and cooling."),
  kind("gaming-phones", "gaming phones", "performance", 50000, "Ranked by chip speed, graphics, memory and cooling."),
  kind("camera-phones", "camera phones", "camera", 30000, "Ranked by our camera estimate, which looks at the hardware and how each brand's photos usually turn out. It is not a lab test."),
  kind("camera-phones", "camera phones", "camera", 60000, "Ranked by our camera estimate, which looks at the hardware and how each brand's photos usually turn out. It is not a lab test."),
  kind("battery-phones", "battery phones", "battery", 25000, "Ranked by battery size and our estimate of how long each phone lasts."),
];

export function bestPhones(list: BestList, phones: Phone[], count = 10): { phone: Phone; score: number; rating: number }[] {
  const vm = valueMap(phones);
  return phones
    .filter((p) => p.priceInr <= list.max && p.priceInr >= list.min && p.inStock !== false && !p.retired)
    .map((phone) => { const rating = neutralRating(phone, vm); return { phone, rating, score: list.by === "overall" ? rating : neutralScores(phone, phones)[list.by] }; })
    .sort((a, b) => b.score - a.score || a.phone.priceInr - b.phone.priceInr).slice(0, count);
}
