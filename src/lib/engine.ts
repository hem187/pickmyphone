import { CATS, CAT_LABEL } from "./types";
import type { Answers, CatKey, DealbreakerId, Phone, Rec, RecommendResponse, UpsellOption, WhyLine } from "./types";
import { parseNotes, type ParsedNotes } from "./textParser";
import { QUESTIONS } from "./quizConfig";
import { emptyAnswers } from "./types";
import { inr, gb, midSentence } from "./format";
import { offerFor } from "./versions";

/* ------------------------------------------------------------------ helpers */
const clamp = (n: number, a = 0, b = 100) => Math.max(a, Math.min(b, n));
function interp(x: number, t: [number, number][]): number {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) {
    if (x <= t[i][0]) {
      const [x0, y0] = t[i - 1], [x1, y1] = t[i];
      return y0 + ((x - x0) / (x1 - x0)) * (y1 - y0);
    }
  }
  return t[t.length - 1][1];
}
const mean = (a: number[]) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
const maxOf = (a: number[]) => Math.max(...a);

export const BASE_WEIGHTS: Record<CatKey, number> = {
  performance: 25, camera: 20, battery: 15, display: 10, software: 10, build: 5, charging: 5, value: 10,
};

const GPU_NEED: Record<string, number> = { none: 0, casual: 25, bgmi: 50, heavy: 70, competitive: 85 };
const THERMAL_NEED: Record<string, number> = { none: 0, casual: 0, bgmi: 45, heavy: 60, competitive: 70 };
const PERF_NEED: Record<string, number> = { basic: 15, social: 30, many: 45, heavy: 62, flagship: 85 };
const RAM_NEED: Record<string, number> = { basic: 4, social: 6, many: 8, heavy: 8, flagship: 12 };
const ENDURANCE_NEED: Record<string, number> = { normal: 50, heavy: 62, oneplus: 72, two: 84, any: 0 };
const CHARGE_NEED: Record<string, number> = { none: 0, normal: 18, fast: 33, thirty: 65, must: 80 };
const GAMING_LABEL: Record<string, string> = {
  casual: "casual games", bgmi: "BGMI, COD Mobile and Free Fire", heavy: "heavy, high-graphics gaming", competitive: "competitive gaming",
};

/* ------------------------------------------------------------------ profile */
export interface Profile {
  answers: Answers;
  notes: ParsedNotes;
  weights: Record<CatKey, number>;
  gaming: string;
  gpuNeed: number;
  thermalNeed: number;
  perfNeed: number;
  ramNeed: number;
  enduranceNeed: number;
  chargeNeed: number;
  storageNeed: number;
  sizePref: "compact" | "large" | null;
  mustHave: string[];
  minUpdateYears: number;
  brandIn: string[];
  brandOut: string[];
  dealbreakers: DealbreakerId[];
  budgetMax: number | null;
  budgetMin: number;
}

export function buildProfile(a: Answers, extraDealbreakers: DealbreakerId[] = []): Profile {
  const notes = parseNotes(a.notes || "");
  const w = { ...BASE_WEIGHTS };
  const add = (c: CatKey, n: number) => { w[c] += n; };

  for (const u of a.usage) {
    if (u === "gaming") { add("performance", 12); add("battery", 3); add("display", 3); add("camera", -6); add("software", -3); }
    if (u === "photo") { add("camera", 18); add("performance", -4); add("battery", -1); }
    if (u === "social") { add("camera", 4); add("display", 4); add("battery", 2); }
    if (u === "video") { add("display", 10); add("battery", 3); add("camera", -2); }
    if (u === "work") { add("performance", 6); add("software", 5); add("battery", 3); }
    if (u === "study") { add("value", 6); add("battery", 4); }
  }
  const gaming = a.usage.includes("gaming") || a.usage.includes("all") || notes.gamingFloor ? (a.gaming ?? "none") : "none";
  let gamingEff = gaming;
  if (notes.gamingFloor) {
    const order = ["none", "casual", "bgmi", "heavy", "competitive"];
    if (order.indexOf(notes.gamingFloor) > order.indexOf(gamingEff)) gamingEff = notes.gamingFloor;
  }
  if (notes.noGaming && gamingEff === "none") add("performance", -4);
  if (gamingEff === "bgmi") add("performance", 4);
  if (gamingEff === "heavy") add("performance", 8);
  if (gamingEff === "competitive") add("performance", 12);

  const chg = a.charging ?? "normal";
  add("charging", { none: -3, normal: 0, fast: 2, thirty: 5, must: 8 }[chg] ?? 0);
  const bat = a.battery ?? "normal";
  add("battery", { normal: 0, heavy: 2, oneplus: 3, two: 6, any: -4 }[bat] ?? 0);
  if (a.software === "updates") add("software", 4);
  if (a.software === "clean") add("software", 3);
  if (a.software === "custom") add("software", 2);
  if (a.size === "premium") add("build", 3);
  if (a.size === "durable") add("build", 5);
  if (a.perf === "flagship") add("performance", 6);
  if (a.perf === "heavy") add("performance", 4);
  if (a.perf === "basic") add("performance", -4);
  if (a.camera.length && !a.camera.includes("decent")) add("camera", 3);
  if (a.display === "smooth" || a.display === "sharp" || a.display === "vivid") add("display", 3);

  const map: Record<string, CatKey> = { performance: "performance", camera: "camera", battery: "battery", display: "display", software: "software", design: "build", durability: "build", value: "value" };
  const boosts = [16, 10, 5];
  a.priorities.slice(0, 3).forEach((p, i) => {
    const c = map[p]; if (!c) return;
    add(c, boosts[i]);
    if (p === "battery") add("charging", 2);
  });
  for (const [c, n] of Object.entries(notes.weightDeltas)) add(c as CatKey, n as number);

  for (const c of CATS) w[c] = Math.max(2, w[c]);
  const sum = CATS.reduce((s, c) => s + w[c], 0);
  for (const c of CATS) w[c] = (w[c] / sum) * 100;

  const storageNeed = ((): number => {
    const s = a.storage;
    if (s && s !== "auto") return parseInt(s, 10);
    const heavyUse = a.usage.includes("photo") || a.usage.includes("video") || gamingEff === "heavy" || gamingEff === "competitive";
    return heavyUse ? 256 : 128;
  })();

  const mustHave = Array.from(new Set([...(a.features || []).filter((f) => f !== "any"), ...notes.mustHave]));
  const minUpdateYears = notes.minUpdateYears ?? (a.features.includes("updates") ? 5 : 0);
  const sizePref = a.size === "compact" || a.display === "compact" || notes.maxWeightG ? "compact"
    : a.size === "large" || a.display === "large" ? "large" : null;

  return {
    answers: a, notes, weights: w, gaming: gamingEff,
    gpuNeed: GPU_NEED[gamingEff] ?? 0, thermalNeed: THERMAL_NEED[gamingEff] ?? 0,
    perfNeed: PERF_NEED[a.perf ?? "social"] ?? 30, ramNeed: RAM_NEED[a.perf ?? "social"] ?? 6,
    enduranceNeed: ENDURANCE_NEED[bat] ?? 0, chargeNeed: CHARGE_NEED[chg] ?? 18,
    storageNeed, sizePref, mustHave, minUpdateYears,
    brandIn: a.brands.include, brandOut: Array.from(new Set([...a.brands.exclude, ...notes.excludeBrands])),
    dealbreakers: Array.from(new Set([...extraDealbreakers, ...notes.dealbreakers])),
    budgetMax: a.budget ? a.budget.max : null, budgetMin: a.budget?.min ?? 0,
  };
}

/* ------------------------------------------------------------------ category scores */
const RES: Record<string, number> = { "HD+": 40, "FHD+": 75, "1.5K": 88, "QHD+": 100 };
const TYPE: Record<string, number> = { "LTPO AMOLED": 100, AMOLED: 88, LCD: 50 };
const chargeScore = (w: number) => interp(w, [[10, 15], [18, 32], [25, 42], [33, 55], [45, 68], [67, 82], [80, 90], [100, 96], [120, 100]]);
const hzScore = (hz: number) => interp(hz, [[60, 35], [90, 62], [120, 88], [144, 100]]);
const sizeLarge = (s: number) => clamp(((s - 5.8) / (6.9 - 5.8)) * 100);
const sizeSmall = (s: number) => clamp(((6.9 - s) / (6.9 - 6.1)) * 100);
const yearsScore = (p: Phone) => clamp(((0.6 * p.software.updateYears + 0.4 * p.software.securityYears) / 7) * 100);

export function cameraParts(p: Phone, prefs: string[]): number[] {
  const c = p.camera;
  const parts: number[] = [];
  for (const k of prefs) {
    if (k === "portrait") parts.push(c.portrait);
    else if (k === "landscape") parts.push(mean([c.quality, c.ultrawide ? 88 : 35]));
    else if (k === "night") parts.push(c.lowLight);
    else if (k === "selfie") parts.push(c.selfie);
    else if (k === "video") parts.push(c.videoScore);
    else if (k === "zoom") parts.push(c.telephotoX > 0 ? mean([c.zoom, 90]) : c.zoom * 0.7);
    else parts.push(c.quality);
  }
  return parts;
}

function baseCats(p: Phone, prof: Profile): Record<Exclude<CatKey, "value">, number> {
  const a = prof.answers;
  const g = prof.gaming;
  const wt = g === "competitive" ? [0.25, 0.4, 0.25, 0.1] : g === "heavy" ? [0.3, 0.4, 0.2, 0.1] : g === "bgmi" ? [0.4, 0.35, 0.15, 0.1] : [0.6, 0.2, 0.1, 0.1];
  const ramScore = clamp((maxOf(p.ramOptions) / 16) * 100);
  const performance = wt[0] * p.perf + wt[1] * p.gpu + wt[2] * p.thermal + wt[3] * (0.7 * ramScore + 0.3 * (p.fastStorage ? 100 : 50));

  const cam = a.camera.length ? cameraParts(p, a.camera) : [];
  const generic = mean([p.camera.quality, p.camera.lowLight, p.camera.videoScore]);
  const camera = cam.length ? 0.7 * mean(cam) + 0.3 * p.camera.quality : generic;

  const battery = 0.7 * p.endurance + 0.3 * clamp((p.batteryMah - 3500) / 35);
  const charging = clamp(chargeScore(p.chargeW) + (p.wireless ? 5 : 0));

  const d = p.display;
  const parts: [number, number][] = [];
  const type = TYPE[d.type], hz = hzScore(d.hz), nits = clamp(d.nits / 22), res = RES[d.res];
  const pref = a.display;
  if (pref === "smooth") parts.push([type, 0.2], [hz, 0.45], [nits, 0.2], [res, 0.15]);
  else if (pref === "vivid") parts.push([type, 0.4], [hz, 0.15], [nits, 0.35], [res, 0.1]);
  else if (pref === "sharp") parts.push([type, 0.3], [hz, 0.15], [nits, 0.2], [res, 0.35]);
  else if (pref === "large") parts.push([type, 0.2], [hz, 0.15], [nits, 0.15], [res, 0.15], [sizeLarge(d.sizeIn), 0.35]);
  else if (pref === "compact") parts.push([type, 0.2], [hz, 0.15], [nits, 0.15], [res, 0.15], [sizeSmall(d.sizeIn), 0.35]);
  else parts.push([type, 0.3], [hz, 0.25], [nits, 0.25], [res, 0.2]);
  const display = parts.reduce((s, [v, w]) => s + v * w, 0);

  const s = p.software;
  const yrs = yearsScore(p);
  let sw: number;
  switch (a.software) {
    case "clean": sw = 0.6 * s.clean + 0.1 * s.customization + 0.3 * yrs; break;
    case "custom": sw = 0.2 * s.clean + 0.5 * s.customization + 0.3 * yrs; break;
    case "updates": sw = 0.15 * s.clean + 0.05 * s.customization + 0.8 * yrs; break;
    case "smooth": sw = 0.5 * s.clean + 0.1 * s.customization + 0.4 * yrs; break;
    default: sw = 0.35 * s.clean + 0.2 * s.customization + 0.45 * yrs;
  }
  if (prof.minUpdateYears > 0) sw = 0.7 * sw + 0.3 * clamp((s.updateYears / prof.minUpdateYears) * 100);
  const software = sw;

  const ipBonus = p.build.ip ? (p.build.ip.includes("68") || p.build.ip.includes("69") ? 12 : 6) : 0;
  const lightScore = clamp(((230 - p.build.weightG) / 70) * 100);
  let build: number;
  if (a.size === "premium") build = 0.7 * p.build.premium + 0.3 * p.build.rugged;
  else if (a.size === "durable") build = 0.65 * p.build.rugged + 0.35 * p.build.premium + ipBonus * 1.3;
  else if (prof.sizePref === "compact") build = 0.35 * p.build.premium + 0.25 * p.build.rugged + 0.4 * lightScore;
  else build = 0.5 * p.build.premium + 0.5 * p.build.rugged;
  build = clamp(build + ipBonus * 0.8);

  return { performance: clamp(performance), camera: clamp(camera), battery: clamp(battery), display: clamp(display), software: clamp(software), build, charging };
}

const NEUTRAL = buildProfile(emptyAnswers());
const qualityOf = (c: Record<Exclude<CatKey, "value">, number>) => mean(Object.values(c));

const valueCache = new WeakMap<Phone[], Map<string, number>>();
export function valueMap(phones: Phone[]): Map<string, number> {
  const hit = valueCache.get(phones);
  if (hit) return hit;
  const pts = phones.map((p) => ({ id: p.id, x: Math.log(p.priceInr), q: qualityOf(baseCats(p, NEUTRAL)) }));
  // Only phones still on sale set the going rate. The last price of an old phone says little about value today.
  const now = pts.filter((_, i) => !phones[i].retired);
  const mx = mean(now.map((p) => p.x)), my = mean(now.map((p) => p.q));
  const b = now.reduce((s, p) => s + (p.x - mx) * (p.q - my), 0) / Math.max(1e-9, now.reduce((s, p) => s + (p.x - mx) ** 2, 0));
  const a = my - b * mx;
  const m = new Map<string, number>();
  for (const p of pts) m.set(p.id, clamp(55 + (p.q - (a + b * p.x)) * 3.2, 15, 100));
  valueCache.set(phones, m);
  return m;
}

export function overallRating(p: Phone, vm: Map<string, number>): number {
  const q = qualityOf(baseCats(p, NEUTRAL));
  return Math.round(((q * 0.85 + (vm.get(p.id) ?? 50) * 0.15) / 10) * 10) / 10;
}

/* ------------------------------------------------------------------ filters & penalties */
const DB_TEST: Record<DealbreakerId, (p: Phone) => boolean> = {
  noUltrawide: (p) => !p.camera.ultrawide,
  lowLight: (p) => p.camera.lowLight < 60,
  slowCharging: (p) => p.chargeW < 33,
  curved: (p) => p.display.curved,
  noExpandable: (p) => !p.features.expandable,
  shortSupport: (p) => p.software.updateYears < 4,
};

const FEATURE_TEST: Record<string, { label: string; ok: (p: Phone) => boolean; unsure?: (p: Phone) => boolean }> = {
  ip: { label: "Water and dust resistance", ok: (p) => !!p.build.ip },
  glass: { label: "Strong glass protection", ok: (p) => p.build.glass !== "Basic" },
  stereo: { label: "Stereo speakers", ok: (p) => p.features.stereo, unsure: (p) => !!p.unknown?.includes("stereo") },
  fp: { label: "In-display fingerprint sensor", ok: (p) => p.features.inDisplayFp },
  wireless: { label: "Wireless charging", ok: (p) => p.wireless },
  "5g": { label: "5G", ok: (p) => p.features.fiveG },
  nfc: { label: "NFC", ok: (p) => p.features.nfc, unsure: (p) => !!p.unknown?.includes("nfc") },
  sd: { label: "Expandable storage", ok: (p) => p.features.expandable },
  updates: { label: "Long software support", ok: (p) => p.software.updateYears >= 5 },
};

/** Phones up to 15% below the chosen range stay in, because prices drop and a slightly cheaper phone is often the better buy. */
const MIN_SLACK = 0.85;

/** Must-haves the phone is known to lack. Features the source did not mention are flagged instead of ruled out. */
const missingMustHaves = (p: Phone, prof: Profile) => prof.mustHave.filter((f) => { const t = FEATURE_TEST[f]; return t && !t.ok(p) && !t.unsure?.(p); });

function passesHardFilters(p: Phone, prof: Profile, budget: number | null, budgetMin: number, ignoreMustHaves: boolean): boolean {
  if (budget !== null && p.priceInr > budget) return false;
  if (p.priceInr < budgetMin * MIN_SLACK) return false;
  if (!ignoreMustHaves && missingMustHaves(p, prof).length) return false;
  if (prof.brandIn.length && !prof.brandIn.includes(p.brand)) return false;
  if (prof.brandOut.includes(p.brand)) return false;
  for (const d of prof.dealbreakers) if (DB_TEST[d](p)) return false;
  return true;
}

function penaltiesFor(p: Phone, prof: Profile, s: Record<CatKey, number>): { label: string; pts: number }[] {
  const out: { label: string; pts: number }[] = [];
  const a = prof.answers;
  for (const f of prof.mustHave) {
    const t = FEATURE_TEST[f];
    if (t && !t.ok(p)) out.push(t.unsure?.(p) ? { label: `${t.label} not confirmed`, pts: 4 } : { label: `Missing ${t.label.toLowerCase()}`, pts: 7 });
  }
  if (prof.gpuNeed && p.gpu < prof.gpuNeed) out.push({ label: "Graphics power below your gaming need", pts: (prof.gpuNeed - p.gpu) * 0.25 });
  if (prof.thermalNeed && p.thermal < prof.thermalNeed) out.push({ label: "Cooling below your gaming need", pts: (prof.thermalNeed - p.thermal) * 0.15 });
  if (p.perf < prof.perfNeed) out.push({ label: "Chip slower than your multitasking need", pts: (prof.perfNeed - p.perf) * 0.15 });
  const ram = maxOf(p.ramOptions);
  if (ram < prof.ramNeed) out.push({ label: "Less RAM than ideal", pts: Math.min(10, ((prof.ramNeed - ram) / 2) * 3) });
  if (prof.enduranceNeed && p.endurance < prof.enduranceNeed) out.push({ label: "Battery endurance below your target", pts: (prof.enduranceNeed - p.endurance) * 0.25 });
  if (prof.chargeNeed && p.chargeW < prof.chargeNeed) {
    const k = a.charging === "must" ? 1.4 : 1;
    out.push({ label: "Charging slower than you wanted", pts: (1 - p.chargeW / prof.chargeNeed) * 14 * k });
  }
  const maxSto = maxOf(p.storageOptions);
  if (maxSto < prof.storageNeed) out.push({ label: "Less storage than you need", pts: Math.min(12, Math.log2(prof.storageNeed / maxSto) * 5) });
  if (prof.sizePref === "compact") {
    const pen = Math.max(0, (p.display.sizeIn - 6.45) * 10) + (prof.notes.maxWeightG ? Math.max(0, (p.build.weightG - prof.notes.maxWeightG) * 0.15) : 0);
    if (pen > 0.5) out.push({ label: "Larger than a compact phone", pts: Math.min(10, pen) });
  }
  if (prof.sizePref === "large" && p.display.sizeIn < 6.6) out.push({ label: "Smaller screen than you wanted", pts: Math.min(8, (6.6 - p.display.sizeIn) * 8) });
  if (a.size === "durable" && !p.build.ip) out.push({ label: "No water or dust rating for rough use", pts: 6 });
  if (prof.minUpdateYears && p.software.updateYears < prof.minUpdateYears) out.push({ label: `Fewer than ${prof.minUpdateYears} years of updates`, pts: Math.min(10, (prof.minUpdateYears - p.software.updateYears) * 3) });
  if (p.inStock === false) out.push({ label: "Out of stock when we last checked", pts: 8 });
  void s;
  return out.filter((x) => x.pts > 0.01);
}

/* ------------------------------------------------------------------ explanations */
const CAM_LABEL: Record<string, string> = { portrait: "Portraits", landscape: "Landscape and travel", night: "Night photos", selfie: "Selfies", video: "Video and vlogging", zoom: "Zoom", decent: "A decent camera" };

function camDetail(p: Phone, k: string): [number, string] {
  const c = p.camera;
  switch (k) {
    case "portrait": return [c.portrait, `Portrait index ${c.portrait}/100, ${c.mainMp}MP main${c.ois ? " with OIS" : ""}`];
    case "landscape": return [mean([c.quality, c.ultrawide ? 88 : 35]), c.ultrawide ? "Has an ultrawide camera for wide scenes" : "No ultrawide camera for wide scenes"];
    case "night": return [c.lowLight, `Low-light index ${c.lowLight}/100`];
    case "selfie": return [c.selfie, `${c.selfieMp}MP selfie camera, index ${c.selfie}/100`];
    case "video": return [c.videoScore, `Records up to ${c.video}, video index ${c.videoScore}/100`];
    case "zoom": return [c.telephotoX > 0 ? mean([c.zoom, 90]) : c.zoom * 0.7, c.telephotoX > 0 ? `${c.telephotoX}x telephoto lens` : "No telephoto lens (digital zoom only)"];
    default: return [c.quality, `Main camera index ${c.quality}/100`];
  }
}

function explain(p: Phone, prof: Profile, s: Record<CatKey, number>): WhyLine[] {
  const a = prof.answers;
  const L: WhyLine[] = [];
  const v = (x: number, hi = 75, mid = 60): WhyLine["verdict"] => (x >= hi ? "good" : x >= mid ? "ok" : "warn");
  const budgetLabel = a.budget ? (a.budget.max === null ? "No limit" : `Up to ${inr(a.budget.max)}`) : "";
  if (a.budget) L.push({ topic: "Budget", answer: budgetLabel, verdict: "good", detail: a.budget.max === null ? `${inr(p.priceInr)}` : `${inr(p.priceInr)}, ${inr(a.budget.max - p.priceInr)} under your limit` });
  if (prof.gaming !== "none") {
    const ok = p.gpu >= prof.gpuNeed + 10 ? "good" : p.gpu >= prof.gpuNeed ? "ok" : "warn";
    L.push({ topic: "Gaming", answer: GAMING_LABEL[prof.gaming], verdict: ok, detail: `${p.chipset}: graphics ${p.gpu}/100, cooling ${p.thermal}/100` });
  }
  if (a.camera.length) for (const k of a.camera) { const [sc, d] = camDetail(p, k); L.push({ topic: "Camera", answer: CAM_LABEL[k], verdict: v(sc), detail: d }); }
  if (a.battery && a.battery !== "any") L.push({ topic: "Battery", answer: QUESTIONS.find((q) => q.key === "battery")!.options.find((o) => o.id === a.battery)!.label.replace(/\.$/, ""), verdict: p.endurance >= prof.enduranceNeed + 8 ? "good" : p.endurance >= prof.enduranceNeed ? "ok" : "warn", detail: `${p.batteryMah}mAh, endurance index ${p.endurance}/100` });
  if (a.charging && a.charging !== "none") L.push({ topic: "Charging", answer: QUESTIONS.find((q) => q.key === "charging")!.options.find((o) => o.id === a.charging)!.label.replace(/\.$/, ""), verdict: p.chargeW >= prof.chargeNeed ? "good" : p.chargeW >= prof.chargeNeed * 0.6 ? "ok" : "warn", detail: `${p.chargeW}W wired${p.wireless ? " + wireless" : ""}` });
  if (a.display && a.display !== "any") L.push({ topic: "Display", answer: QUESTIONS.find((q) => q.key === "display")!.options.find((o) => o.id === a.display)!.label.replace(/\.$/, ""), verdict: v(s.display), detail: `${p.display.sizeIn}" ${p.display.type}, ${p.display.hz}Hz, ${p.unknown?.includes("nits") ? "" : `${p.display.nits} nits, `}${p.display.res}` });
  if (a.perf) L.push({ topic: "Multitasking", answer: QUESTIONS.find((q) => q.key === "perf")!.options.find((o) => o.id === a.perf)!.label.replace(/\.$/, ""), verdict: p.perf >= prof.perfNeed + 10 ? "good" : p.perf >= prof.perfNeed ? "ok" : "warn", detail: `${p.chipset} with up to ${maxOf(p.ramOptions)}GB RAM` });
  if (a.storage) L.push({ topic: "Storage", answer: a.storage === "auto" ? `We suggested ${gb(prof.storageNeed)}` : gb(prof.storageNeed), verdict: maxOf(p.storageOptions) >= prof.storageNeed ? "good" : "warn", detail: `Available in ${p.storageOptions.map(gb).join(" / ")}` });
  if (a.software && a.software !== "any") L.push({ topic: "Software", answer: QUESTIONS.find((q) => q.key === "software")!.options.find((o) => o.id === a.software)!.label.replace(/\.$/, ""), verdict: v(s.software), detail: `${p.software.ui}, ${p.software.updateYears} OS updates, ${p.software.securityYears} years of security patches` });
  if (a.size && a.size !== "any") L.push({ topic: "Size and feel", answer: QUESTIONS.find((q) => q.key === "size")!.options.find((o) => o.id === a.size)!.label.replace(/\.$/, ""), verdict: v(s.build, 72, 58), detail: `${p.display.sizeIn}" screen, ${p.build.weightG}g${p.build.ip ? `, ${p.build.ip}` : ""}` });
  for (const f of prof.mustHave) { const t = FEATURE_TEST[f]; if (t) L.push({ topic: "Must-have", answer: t.label, verdict: t.ok(p) ? "good" : "warn", detail: t.ok(p) ? "Included" : t.unsure?.(p) ? "Not confirmed by our source, so check before you buy" : "Not included" }); }
  if (prof.brandIn.length) L.push({ topic: "Brand", answer: prof.brandIn.join(", "), verdict: "good", detail: `${p.brand} is one of your chosen brands` });
  const catOfPriority: Record<string, CatKey> = { performance: "performance", camera: "camera", battery: "battery", display: "display", software: "software", design: "build", durability: "build", value: "value" };
  a.priorities.slice(0, 3).forEach((pr, i) => { const c = catOfPriority[pr]; if (c) L.push({ topic: `Priority ${i + 1}`, answer: CAT_LABEL[c], verdict: v(s[c]), detail: `Scores ${Math.round(s[c])}/100 here` }); });
  for (const u of prof.notes.understood) L.push({ topic: "Your note", answer: u, verdict: "ok", detail: "Applied to scoring" });
  return L;
}

function reasonFor(c: CatKey, p: Phone, prof: Profile, s: Record<CatKey, number>): string {
  const a = prof.answers;
  switch (c) {
    case "performance":
      return prof.gpuNeed >= 50
        ? `Handles ${GAMING_LABEL[prof.gaming]} well: ${p.chipset} with ${p.thermal >= 75 ? "strong" : p.thermal >= 60 ? "good" : "adequate"} cooling`
        : `${p.chipset} keeps apps fast and responsive`;
    case "camera": {
      const k = a.camera.find((x) => x !== "decent");
      if (k === "night") return `Strong low-light camera (index ${p.camera.lowLight}/100)`;
      if (k === "portrait") return `Natural portraits from a ${p.camera.mainMp}MP main camera${p.camera.ois ? " with OIS" : ""}`;
      if (k === "zoom") return p.camera.telephotoX ? `${p.camera.telephotoX}x telephoto for real zoom photos` : "Capable main camera for everyday shots";
      if (k === "selfie") return `${p.camera.selfieMp}MP selfie camera that suits social content`;
      if (k === "video") return `Records ${p.camera.video} with solid stabilisation`;
      if (k === "landscape") return p.camera.ultrawide ? "Ultrawide plus main camera for travel and landscapes" : "Good main camera for scenery";
      return `Reliable ${p.camera.mainMp}MP main camera${p.camera.ois ? " with OIS" : ""}`;
    }
    case "battery": return p.endurance >= 85 ? `${p.batteryMah}mAh battery that comfortably lasts more than a day` : `${p.batteryMah}mAh battery with dependable real-world endurance`;
    case "display": return `${p.display.hz}Hz ${p.display.type} display${p.unknown?.includes("nits") ? "" : ` up to ${p.display.nits} nits`}`;
    case "software": return a.software === "clean" || p.software.clean >= 85 ? `Clean ${p.software.ui} with few preinstalled apps` : `${p.software.updateYears} OS updates and ${p.software.securityYears} years of security patches`;
    case "build": return p.build.ip ? `${p.build.ip} water and dust resistance with ${p.build.glass === "Basic" ? "solid" : p.build.glass} build` : "Well-built and comfortable to hold";
    case "charging": return `${p.chargeW}W fast charging${p.wireless ? " plus wireless charging" : ""}`;
    case "value": return `Better overall quality than most phones near ${inr(p.priceInr)}`;
  }
  void s;
}

function tradeoffFor(c: CatKey, p: Phone, s: number): string {
  switch (c) {
    case "performance": return s < 60 ? "its chip is mid-range, so very demanding games may need lower settings." : "it is fast for most things, but not the fastest option available.";
    case "camera": return "its camera is good, but not the best in this price range.";
    case "battery": return "battery life is average, so heavy users may need a top-up during the day.";
    case "display": return "its screen is fine, but not as bright or smooth as some alternatives.";
    case "software": return p.software.updateYears < 4 ? `software support is shorter than rivals (${p.software.updateYears} OS updates).` : "it ships with some extra preinstalled apps you may want to remove.";
    case "build": return p.build.ip ? "the build is sturdy but not especially premium." : "it has no formal water or dust resistance rating.";
    case "charging": return `charging tops out at ${p.chargeW}W, slower than many phones at this price.`;
    case "value": return "you pay a little extra compared with similar phones.";
  }
}

/** Value for money judged against what THIS user cares about: quality is weighted by their own priorities. */
function personalValue(phones: Phone[], base: Map<string, Record<Exclude<CatKey, "value">, number>>, prof: Profile): Map<string, number> {
  const cats = CATS.filter((c) => c !== "value") as Exclude<CatKey, "value">[];
  const wsum = cats.reduce((s, c) => s + prof.weights[c], 0);
  const pts = phones.map((p) => ({ id: p.id, x: Math.log(p.priceInr), q: cats.reduce((s, c) => s + prof.weights[c] * base.get(p.id)![c], 0) / wsum }));
  const mx = mean(pts.map((p) => p.x)), my = mean(pts.map((p) => p.q));
  const b = pts.reduce((s, p) => s + (p.x - mx) * (p.q - my), 0) / Math.max(1e-9, pts.reduce((s, p) => s + (p.x - mx) ** 2, 0));
  const a = my - b * mx;
  return new Map(pts.map((p) => [p.id, clamp(55 + (p.q - (a + b * p.x)) * 3.2, 15, 100)]));
}

/* ------------------------------------------------------------------ ranking */
export interface RankOpts { dealbreakers?: DealbreakerId[]; budgetOverride?: number | null; minOverride?: number; ignoreMustHaves?: boolean }
export interface RankOut { recs: Rec[]; prof: Profile; candidates: number; excluded: number; budgetOnlyCount: number }

export function rankPhones(phones: Phone[], a: Answers, opts: RankOpts = {}): RankOut {
  const prof = buildProfile(a, opts.dealbreakers ?? []);
  const budget = opts.budgetOverride !== undefined ? opts.budgetOverride : prof.budgetMax;
  const budgetMin = opts.minOverride ?? prof.budgetMin;
  const vm = valueMap(phones); // neutral map, used for the overall rating only
  // Price every phone as the version this person needs, so a 256GB request is not judged on a 128GB price.
  const offers = new Map(phones.map((p) => [p.id, offerFor(p, prof.storageNeed)]));
  const priced = phones.map((p) => ({ ...p, priceInr: offers.get(p.id)!.priceInr }));
  const baseAll = new Map(phones.map((p) => [p.id, baseCats(p, prof)]));
  const valueFor = personalValue(priced, baseAll, prof);
  const budgetOnlyCount = priced.filter((p) => budget === null || p.priceInr <= budget).length;
  const pool = priced.filter((p) => passesHardFilters(p, prof, budget, budgetMin, !!opts.ignoreMustHaves));
  const recs: Rec[] = pool.map((p) => {
    const base = baseAll.get(p.id)!;
    const scores = { ...base, value: valueFor.get(p.id) ?? 50 } as Record<CatKey, number>;
    const contributions = CATS.map((cat) => ({ cat, weight: prof.weights[cat], score: scores[cat], points: (prof.weights[cat] * scores[cat]) / 100 }));
    const raw = contributions.reduce((x, c) => x + c.points, 0);
    const offer = offers.get(p.id)!;
    const penalties = penaltiesFor(p, prof, scores);
    if (offer.unconfirmed) penalties.push({ label: `Price of the ${gb(prof.storageNeed)} version not confirmed`, pts: 3 });
    const pen = penalties.reduce((x, y) => x + y.pts, 0);
    const match = clamp(Math.round(35 + (raw - pen - 40) * 1.25), 1, 99);

    const ranked = [...contributions].sort((x, y) => y.points - x.points);
    const goodCats = ranked.filter((c) => (c.cat === "value" ? c.score >= 68 : c.score >= 62) && c.weight >= 5).slice(0, 3);
    const reasons = goodCats.map((c) => reasonFor(c.cat, p, prof, scores));
    if (a.budget) reasons.push(a.budget.max === null ? `Priced at ${inr(p.priceInr)}` : `Fits your budget at ${inr(p.priceInr)}`);
    const weak = contributions.filter((c) => c.weight >= 7).sort((x, y) => x.score - y.score)[0];
    const tradeoff = weak && weak.score < 72 ? `One thing to consider: ${tradeoffFor(weak.cat, p, weak.score)}` : `One thing to consider: ${midSentence(p.cons[0])}.`;
    return { phone: p, match, overall: overallRating(p, vm), scores, contributions, penalties, reasons, tradeoff, why: explain(p, prof, scores), version: offer.label,
      versionNote: offer.unconfirmed ? `This price is for ${offer.label ?? "the lowest version"}. The ${gb(prof.storageNeed)} version costs more.` : offer.lastKnown ? "Last known price of this version, so check a shop." : undefined };
  }).sort((x, y) => y.match - x.match || x.phone.priceInr - y.phone.priceInr);
  return { recs, prof, candidates: pool.length, excluded: phones.length - pool.length, budgetOnlyCount };
}

/** Phones worth recommending: everything except older models that shops no longer sell. */
const onSaleCache = new WeakMap<Phone[], Phone[]>();
export function onSale(phones: Phone[]): Phone[] {
  let list = onSaleCache.get(phones);
  if (!list) onSaleCache.set(phones, (list = phones.filter((p) => !p.retired)));
  return list;
}

const scoreCache = new WeakMap<Phone[], Map<string, Record<CatKey, number>>>();
export function neutralScores(p: Phone, phones: Phone[]): Record<CatKey, number> {
  let m = scoreCache.get(phones);
  if (!m) scoreCache.set(phones, (m = new Map()));
  let s = m.get(p.id);
  if (!s) m.set(p.id, (s = { ...baseCats(p, NEUTRAL), value: valueMap(phones).get(p.id) ?? 50 } as Record<CatKey, number>));
  return s;
}
export { overallRating as neutralRating };

export function recommend(allPhones: Phone[], a: Answers, dealbreakers: DealbreakerId[] = [], dataNote = "", surprise = false): RecommendResponse {
  const phones = onSale(allPhones);
  let ranked = rankPhones(phones, a, { dealbreakers });
  const min = ranked.prof.budgetMin;
  // Too few phones in the chosen range: include cheaper ones rather than show a near-empty page.
  let widened = false;
  let cheaper: Rec[] = [];
  if (min > 0) {
    const all = rankPhones(phones, a, { dealbreakers, minOverride: 0 });
    if (ranked.recs.length < 3 && all.recs.length > ranked.recs.length) { ranked = all; widened = true; }
    else cheaper = all.recs.filter((r) => r.phone.priceInr < min * MIN_SLACK);
  }
  const { recs, prof, candidates, excluded, budgetOnlyCount } = ranked;
  const results = recs.slice(0, 8);
  const top = recs[0];
  const saver = top ? cheaper.find((r) => r.match >= top.match) : undefined;

  let empty: RecommendResponse["empty"];
  let closest: Rec[] = [];
  if (!recs.length) {
    const cheapest = [...phones].sort((x, y) => x.priceInr - y.priceInr)[0];
    const wanted = prof.mustHave.map((f) => FEATURE_TEST[f]?.label.toLowerCase()).filter(Boolean);
    if (budgetOnlyCount === 0) empty = { reason: `No phone in our list costs ${inr(prof.budgetMax ?? 0)} or less.`, hint: `The cheapest we track is ${cheapest.model} at ${inr(cheapest.priceInr)}. Try raising your budget.` };
    else {
      if (wanted.length) closest = rankPhones(phones, a, { dealbreakers, ignoreMustHaves: true, minOverride: 0 }).recs.slice(0, 3);
      empty = closest.length
        ? { reason: `No phone in your budget has everything you must have: ${wanted.join(", ")}.`, hint: "The closest phones are below. Each one says what it lacks." }
        : { reason: "Your brand or deal-breaker filters removed every phone.", hint: "Remove a deal breaker or clear a brand filter to see more options." };
    }
  }

  const hiddenGems: RecommendResponse["hiddenGems"] = [];
  if (top) {
    const cutoff = top.match - 14;
    for (const r of recs) {
      if (hiddenGems.length >= 3) break;
      if (r.phone.popularity > 6 || r.match < cutoff) continue;
      const rival = recs.filter((o) => o.phone.popularity >= 8 && o.match < r.match && Math.abs(o.phone.priceInr - r.phone.priceInr) <= r.phone.priceInr * 0.25).sort((x, y) => y.match - x.match)[0];
      if (rival) hiddenGems.push({ ...r, gemNote: `Matches you ${r.match - rival.match} points better than the more popular ${rival.phone.model}, at a similar price.` });
      else if (r.scores.value >= 70) hiddenGems.push({ ...r, gemNote: "Strong specs for the price compared with better-known phones in this range." });
    }
  }

  const upsell: UpsellOption[] = [];
  if (prof.budgetMax !== null) {
    for (const extra of [2000, 5000, 10000]) {
      const b = prof.budgetMax + extra;
      const alt = rankPhones(phones, a, { dealbreakers, budgetOverride: b, minOverride: widened ? 0 : undefined }).recs[0];
      if (alt && (!top || (alt.phone.id !== top.phone.id && alt.match >= top.match + 3))) {
        const gains = top ? CATS.map((c) => ({ c, d: alt.scores[c] - top.scores[c] })).filter((x) => x.d >= 8 && x.c !== "value").sort((x, y) => y.d - x.d).slice(0, 3).map((x) => `${CAT_LABEL[x.c]} +${Math.round(x.d)}`) : [];
        upsell.push({ extra, budget: b, verdict: "better", rec: alt, gains, headline: top ? `Worth it: ${alt.phone.model} at ${inr(alt.phone.priceInr)} is a ${alt.match}% match (${top.match}% now).` : `Unlocks ${alt.phone.model} at ${inr(alt.phone.priceInr)}, a ${alt.match}% match.` });
      } else {
        upsell.push({ extra, budget: b, verdict: "same", gains: [], headline: top ? `Not worth it: ${top.phone.model} is still your best fit.` : "No match yet at this budget either." });
      }
    }
  }

  const surprisePool = recs.filter((r) => !r.penalties.some((x) => x.label.startsWith("Missing")) && r.match >= 45).slice(0, 25).map((r) => r.phone.id);

  let surprisePick: Rec | undefined;
  if (surprise && surprisePool.length) {
    const id = surprisePool[Math.floor(Math.random() * surprisePool.length)];
    surprisePick = recs.find((r) => r.phone.id === id);
  }

  const weights = Object.fromEntries(CATS.map((c) => [c, Math.round(prof.weights[c] * 10) / 10])) as Record<CatKey, number>;
  return { results, hiddenGems, upsell, surprisePool, surprise: surprisePick, weights, understood: prof.notes.understood, candidates, excluded, closest, widened, saver, empty, dataNote };
}

export { FEATURE_TEST };
