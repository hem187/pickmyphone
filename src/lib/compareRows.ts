import type { Phone } from "./types";
import { inr } from "./format";
import { buildText, chargingText, displayText, gamingLabel, priceLabel, updatesText } from "./specs";

export interface Row { label: string; value: (p: Phone) => string; score?: (p: Phone) => number; lowerBetter?: boolean }
export const COMPARE_ROWS: Row[] = [
  { label: "Price", value: (p) => `${inr(p.priceInr)}, ${priceLabel(p)}`, score: (p) => p.priceInr, lowerBetter: true },
  { label: "Processor", value: (p) => p.chipset, score: (p) => p.perf },
  { label: "Gaming performance", value: (p) => `${gamingLabel(p.gpu)} (graphics ${p.gpu}, cooling ${p.thermal})`, score: (p) => p.gpu * 0.7 + p.thermal * 0.3 },
  { label: "Camera", value: (p) => `${p.camera.mainMp}MP${p.camera.ois ? " OIS" : ""}${p.camera.ultrawide ? " + ultrawide" : ""}${p.camera.telephotoX ? ` + ${p.camera.telephotoX}x tele` : ""} · quality ${p.camera.quality}, low-light ${p.camera.lowLight}`, score: (p) => (p.camera.quality + p.camera.lowLight + p.camera.videoScore) / 3 },
  { label: "Battery", value: (p) => `${p.batteryMah}mAh · endurance ${p.endurance}/100`, score: (p) => p.endurance },
  { label: "Display", value: (p) => displayText(p), score: (p) => (p.display.type === "LCD" ? 50 : 85) + p.display.hz / 10 + p.display.nits / 400 },
  { label: "Charging", value: (p) => chargingText(p), score: (p) => p.chargeW + (p.wireless ? 10 : 0) },
  { label: "Software updates", value: (p) => updatesText(p), score: (p) => p.software.updateYears * 2 + p.software.securityYears },
  { label: "Build quality", value: (p) => buildText(p), score: (p) => p.build.premium + p.build.rugged + (p.build.ip ? 15 : 0) },
];

/** Which phones win a row. Nobody wins when all are equal. */
export function winners(r: Row, phones: Phone[]): boolean[] {
  const scores = phones.map((p) => r.score?.(p) ?? 0);
  const best = r.lowerBetter ? Math.min(...scores) : Math.max(...scores);
  return scores.map((x) => x === best && scores.some((y) => y !== best));
}
export const rowDiffers = (r: Row, phones: Phone[]) => new Set(phones.map((p) => r.value(p))).size > 1;
