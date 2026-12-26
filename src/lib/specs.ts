import type { Phone } from "./types";
import { gb, inr } from "./format";

export function gamingLabel(gpu: number): string {
  if (gpu >= 85) return "Flagship gaming";
  if (gpu >= 68) return "Excellent for gaming";
  if (gpu >= 48) return "Good, handles BGMI-class games";
  if (gpu >= 28) return "Casual games";
  return "Light games only";
}

/** Short note shown next to a price. */
export function priceLabel(p: Phone): string {
  const month = p.priceChecked && new Date(p.priceChecked + "T00:00:00Z").toLocaleDateString("en-IN", { month: "short", year: "numeric", timeZone: "UTC" });
  if (!month) return "approx. launch price, not rechecked";
  if (p.retired) return `older model, last price seen ${month}`;
  return p.inStock === false ? `last price seen, out of stock ${month}` : `lowest price seen, ${month}`;
}

/** Stock line under a price. Empty when the phone was in stock. */
export const stockNote = (p: { inStock?: boolean; retired?: boolean }): string => (p.retired ? (p.inStock === false ? "Older model, no longer on sale" : "Older model") : p.inStock === false ? "Out of stock when checked" : "");

const UNSURE = "Not confirmed";
const says = (p: Phone, k: NonNullable<Phone["unknown"]>[number], text: string, otherwise = UNSURE) => (p.unknown?.includes(k) ? otherwise : text);
export const chargingText = (p: Phone) => (p.unknown?.includes("chargeW") ? (p.wireless ? "Wireless, wired speed not confirmed" : UNSURE) : `${p.chargeW}W wired${p.wireless ? " + wireless" : ""}`);
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
export const updatesText = (p: Phone) => `${says(p, "updateYears", count(p.software.updateYears, "OS update", "OS updates"), "OS updates not confirmed")}, ${says(p, "securityYears", count(p.software.securityYears, "year of security patches", "years of security patches"), "security period not confirmed")}`.replace("OS updates not confirmed, security period not confirmed", UNSURE);
export const displayText = (p: Phone) => [`${p.display.sizeIn}″ ${p.display.type}`, p.display.res, says(p, "hz", `${p.display.hz}Hz`, ""), says(p, "nits", `${p.display.nits} nits peak`, "")].filter(Boolean).join(", ");
export const buildText = (p: Phone) => [p.build.ip ?? "No IP rating", p.build.glass === "Basic" ? "standard glass" : p.build.glass, says(p, "weightG", `${p.build.weightG}g`, "")].filter(Boolean).join(", ");

export function specRows(p: Phone): [string, string][] {
  const unsure = (k: NonNullable<Phone["unknown"]>[number]) => p.unknown?.includes(k);
  const c = p.camera, s = p.software;
  return [
    ["Price", `${inr(p.priceInr)} (${priceLabel(p)})`],
    ["Launched", p.launch],
    ["Processor", p.chipset],
    ["RAM", p.ramOptions.map((r) => `${r}GB`).join(" / ")],
    ["Storage", p.storageOptions.map(gb).join(" / ")],
    ["Display", `${displayText(p)}${p.display.curved ? ", curved" : ", flat"}`],
    ["Battery", `${p.batteryMah}mAh`],
    ["Charging", chargingText(p)],
    ["Main camera", `${c.mainMp}MP${c.ois ? " with OIS" : ""}`],
    ["Ultrawide", c.ultrawide ? "Yes" : "No"],
    ["Telephoto", c.telephotoX ? `${c.telephotoX}x optical` : "No"],
    ["Selfie camera", unsure("selfieMp") ? UNSURE : `${c.selfieMp}MP`],
    ["Video", unsure("video") ? UNSURE : c.video],
    ["Software", `${s.os}, ${s.ui}`],
    ["Updates", updatesText(p)],
    ["Build", buildText(p)],
    ["Speakers", unsure("stereo") ? UNSURE : p.features.stereo ? "Stereo" : "Mono"],
    ["Unlock", p.fingerprint ?? (p.features.inDisplayFp ? "In-display" : "Side / other")],
    ["NFC", unsure("nfc") ? UNSURE : p.features.nfc ? "Yes" : "No"],
    ["Expandable storage", p.features.expandable ? "Yes" : "No"],
    ["5G", p.features.fiveG ? "Yes" : "No"],
  ];
}
