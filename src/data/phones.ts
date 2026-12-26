import type { DisplayType, Phone, PhoneVersion, Resolution } from "@/lib/types";
import { cpuIndex, findChip, scoringGpu } from "@/lib/chips";
import { photoUrl } from "./photos";
import imported from "./imported.json";
import raw from "./phones.json";
import prices from "./price-history.json";

/**
 * Phones sold in India, newest first.
 * phones.json holds only facts from the cited page of each phone, plus two fields of our own: `cameraEstimate` (0-100) and
 * `popularity` (1-10). For most phones both come from a formula fitted to about 100 phones judged by hand, so treat them as rough.
 * null means the source did not say. `versions` lists [RAM, storage, price, last known price only]; the first one is the version
 * `priceInr` is for, and it is missing when the page did not say which version that is.
 * Everything else on the 0-100 scale is worked out below with the same rule for every phone, so no brand is scored by hand.
 */
const SPECS_READ_ON = "2026-12-26";
/** The day each phone's price was last looked up. `npm run prices:record` adds a new one each time it runs. */
const checkedOn = new Map(Object.entries(prices.phones as unknown as Record<string, [string, number, string][]>).map(([id, rows]) => [id, rows.filter((r) => r[2] === "check" || r[2] === "last").pop()?.[0]]));
/** The newest price check of any phone */
export const CHECKED_ON = Array.from(checkedOn.values()).reduce<string>((a, d) => (d && d > a ? d : a), SPECS_READ_ON);

interface Raw {
  id: string; brand: string; model: string; launch: string; priceInr: number; inStock: boolean; retired?: boolean; chipset: string;
  ram: number[]; storage: number[]; fastStorage: boolean;
  display: { type: string; sizeIn: number; res: string; hz: number | null; nits: number | null; curved: boolean };
  batteryMah: number; chargeW: number | null; wireless: boolean;
  mainMp: number; ois: boolean | null; ultrawideMp: number | null; teleMp: number | null; telephotoX: number; selfieMp: number | null; video: string | null;
  cameraEstimate: number; os: string; ui: string; updateYears: number | null; securityYears: number | null;
  ip: string | null; glass: string | null; weightG: number | null; foldable: boolean;
  stereo: boolean | null; fingerprint: string | null; nfc: boolean | null; expandable: boolean; fiveG: boolean;
  popularity: number; color: string; sourceUrl: string;
  versions?: (number | boolean)[][];
}

const clamp = (n: number, a = 0, b = 100) => Math.round(Math.max(a, Math.min(b, n)));
function line(x: number, t: [number, number][]): number {
  if (x <= t[0][0]) return t[0][1];
  for (let i = 1; i < t.length; i++) if (x <= t[i][0]) return t[i - 1][1] + ((x - t[i - 1][0]) / (t[i][0] - t[i - 1][0])) * (t[i][1] - t[i - 1][1]);
  return t[t.length - 1][1];
}

/** How little the software adds on top of Android (clean) and how much it lets you change (customization). */
const SOFTWARE: Record<string, [clean: number, customization: number]> = {
  Google: [98, 55], Nothing: [91, 75], Motorola: [88, 55], Lava: [88, 45], Apple: [85, 58], OnePlus: [70, 82], Samsung: [66, 88],
  Xiaomi: [55, 70], Vivo: [55, 68], iQOO: [54, 70], OPPO: [52, 80], Redmi: [48, 62], POCO: [48, 65], Realme: [50, 80],
  Nokia: [92, 42], HMD: [88, 45], Sony: [86, 58], Asus: [74, 72], Honor: [54, 65], Infinix: [46, 66], Tecno: [44, 64], Itel: [56, 45],
};

const video = (v: string | null) => (v ? (/^\d+K$/.test(v) ? v : v.replace(/(\d+)\s*fps/i, "$1fps")) : "Not confirmed");

function prosAndCons(r: Raw, gpu: number): { pros: string[]; cons: string[] } {
  const pros: [number, string][] = [];
  const { chargeW: watts, updateYears: years } = r, hz = r.display.hz ?? 60;
  const cons: [number, string][] = [];
  const d = r.display;
  if (gpu >= 90) pros.push([90, `Flagship speed from the ${r.chipset}`]);
  else if (gpu >= 72) pros.push([84, `Strong gaming chip (${r.chipset})`]);
  else if (gpu < 30) cons.push([80, "Not made for demanding games"]);
  else if (r.priceInr >= 35000 && gpu < 60) cons.push([78, "Chip is mid-range for the price"]);
  if (r.batteryMah >= 7000 && !r.foldable) pros.push([70 + (r.batteryMah - 7000) / 150, `Very large ${r.batteryMah}mAh battery`]);
  else if (r.batteryMah < 4500 && r.brand !== "Apple") cons.push([60, `Small ${r.batteryMah}mAh battery`]);
  if (watts && watts >= 80) pros.push([66, `Fast ${watts}W charging`]);
  else if (watts && watts <= 30) cons.push([r.priceInr > 30000 ? 66 : 50, `Slow ${watts}W charging`]);
  if (r.retired) cons.push([90, "An older model, so updates may have ended"]);
  else if (years === null) { /* not stated */ }
  else if (years >= 6) pros.push([years >= 7 ? 82 : 76, `${years} years of OS updates`]);
  else if (years === 0) cons.push([73, "No Android version updates promised"]);
  else if (years <= 2) cons.push([72, `Only ${years} OS update${years === 1 ? "" : "s"}`]);
  else if (years === 3) cons.push([r.priceInr > 40000 ? 68 : 48, "Only 3 OS updates"]);
  if (r.telephotoX >= 2.5) pros.push([r.cameraEstimate >= 90 ? 88 : 80, `${r.telephotoX}x optical zoom camera`]);
  else if (r.priceInr >= 45000) cons.push([58, "No telephoto camera for zoom"]);
  if (r.cameraEstimate >= 92) pros.push([92, "Among the best camera systems here"]);
  if (d.type === "LCD") cons.push([64, `${d.res} LCD screen instead of AMOLED`]);
  else if (hz >= 144) pros.push([58, `Smooth ${hz}Hz AMOLED display`]);
  else pros.push([44, hz > 60 ? `${hz}Hz AMOLED display` : "AMOLED display"]);
  if (d.hz !== null && hz <= 60) cons.push([74, "Only a 60Hz screen"]);
  if (r.ip === "IP69" || r.ip === "IP68" || r.ip === "IP67") pros.push([56, `${r.ip} water and dust resistance`]);
  else if (r.ip === "IP52" || r.ip === "IP54") cons.push([46, `${r.ip} covers light splashes only`]);
  if (r.wireless) pros.push([50, "Wireless charging"]);
  if (r.foldable) { pros.push([95, d.sizeIn > 7.2 ? `Opens into a ${d.sizeIn}″ screen` : "Folds in half to fit small pockets"]); cons.push([55, "Folding screens need more care"]); }
  if (r.ultrawideMp === null) cons.push([54, "No ultrawide camera"]);
  if (r.weightG && r.weightG >= 218) cons.push([52, `Heavy at ${r.weightG}g`]);
  if (r.priceInr >= 100000) cons.push([53, "Very expensive"]);
  if (r.expandable) pros.push([42, "Expandable storage"]);
  if (d.type === "LCD" && hz >= 90) pros.push([hz >= 120 ? 38 : 30, `${hz}Hz screen`]);
  if (r.stereo) pros.push([36, "Stereo speakers"]);
  if (r.fiveG && r.priceInr < 20000) pros.push([40, "5G at a low price"]);
  pros.push([20, /^(Android|iOS)/.test(r.ui) ? `Runs ${r.os}` : `${r.ui} on ${r.os}`]);
  if (r.ip) pros.push([18, "Some water and dust protection"]);
  pros.push([12, `${r.display.sizeIn}″ screen`]);
  const top = (a: [number, string][], n: number) => a.sort((x, y) => y[0] - x[0]).slice(0, n).map((x) => x[1]);
  const c = top(cons, 2);
  return { pros: top(pros, 3), cons: c.length ? c : ["No major weak spot in its specs"] };
}

function build(r: Raw): Phone {
  const chip = findChip(r.chipset);
  if (!chip) throw new Error(`${r.id}: no benchmark entry for ${r.chipset} in src/data/chips.ts`);
  const versions = r.versions?.map(([ram, storage, priceInr, lastKnown]) => ({ ram, storage, ...(priceInr ? { priceInr } : {}), ...(lastKnown ? { lastKnown } : {}) }) as PhoneVersion);
  const perf = cpuIndex(chip);
  const gpu = scoringGpu(chip);
  const apple = r.brand === "Apple";
  const q = r.cameraEstimate;
  const [clean, customization] = SOFTWARE[r.brand] ?? [55, 60];
  const unknown = [
    ...(["nfc", "stereo", "securityYears", "video", "ois", "weightG", "chargeW", "updateYears", "selfieMp"] as const).filter((k) => r[k] === null),
    ...(["nits", "hz"] as const).filter((k) => r.display[k] === null),
  ];
  // Cautious stand-ins for scoring only. The pages show these as not confirmed.
  const chargeW = r.chargeW ?? 10, updateYears = r.updateYears ?? 1, selfieMp = r.selfieMp ?? 8, weightG = r.weightG ?? 195;
  const hz = r.display.hz ?? 60, nits = r.display.nits ?? (r.display.type === "LCD" ? 450 : 800);

  const thermal = clamp((perf >= 85 ? 82 : perf >= 70 ? 76 : perf >= 45 ? 62 : 50) + (["iQOO", "OnePlus", "POCO"].includes(r.brand) ? 4 : 0) - (r.brand === "Google" ? 12 : 0) - (r.foldable ? 12 : 0));
  // Apple phones last longer per mAh; folding phones light a larger screen from the same battery.
  const endurance = clamp(line(r.batteryMah, [[2500, 40], [4000, 62], [5000, 71], [6000, 83], [7000, 90], [8000, 94], [10000, 99]]) + (apple ? 15 : 0) - (r.foldable ? 8 : 0));
  const rugged = clamp((r.ip === "IP69" ? 78 : r.ip === "IP68" ? 74 : r.ip === "IP65" || r.ip === "IP64" ? 56 : r.ip ? 46 : 38) + (/Victus|Ceramic|Armou?r|Crystal/.test(r.glass ?? "") ? 5 : 0) - (r.foldable ? 25 : 0));

  return {
    id: r.id, brand: r.brand, model: r.model, launch: r.launch, priceInr: r.priceInr, chipset: r.chipset, ...(r.retired ? { retired: true } : {}), ...(versions ? { versions } : {}), perf, gpu, thermal,
    ramOptions: r.ram, storageOptions: r.storage, fastStorage: r.fastStorage,
    display: { ...r.display, hz, nits, type: r.display.type as DisplayType, res: r.display.res as Resolution },
    batteryMah: r.batteryMah, chargeW, wireless: r.wireless, endurance,
    camera: {
      mainMp: r.mainMp, ultrawide: r.ultrawideMp !== null, telephotoX: r.telephotoX, selfieMp, ois: r.ois === true, video: video(r.video),
      quality: q,
      lowLight: clamp(q - (q >= 80 ? 3 : 8) - (r.ois === true ? 0 : 6)),
      videoScore: clamp(q - 4 + (apple ? 7 : 0)),
      selfie: clamp(q - 14 + (selfieMp >= 40 ? 12 : selfieMp >= 30 ? 7 : apple && selfieMp >= 18 ? 9 : selfieMp < 8 ? -8 : 0)),
      zoom: r.telephotoX > 0 ? clamp(36 + Math.min(r.telephotoX, 8) * 3 + (q - 60) * 0.9 + ((r.teleMp ?? 0) >= 48 ? 6 : 0)) : clamp(20 + (q - 40) * 0.5),
      portrait: q,
    },
    software: { os: r.os, ui: r.ui, clean, customization, updateYears, securityYears: r.securityYears ?? updateYears },
    build: { ip: r.ip, glass: r.glass && r.glass !== "Glass" ? r.glass : "Basic", premium: clamp(line(r.priceInr, [[10000, 30], [20000, 48], [35000, 62], [50000, 74], [80000, 86], [120000, 92], [180000, 97]])), rugged, weightG },
    features: { stereo: r.stereo === true, inDisplayFp: /under/.test(r.fingerprint ?? ""), nfc: r.nfc === true, expandable: r.expandable, fiveG: r.fiveG },
    popularity: r.popularity, ...prosAndCons(r, gpu), color: r.color,
    source: { name: "Beebom Gadgets", url: r.sourceUrl, note: "Specs, India price and benchmark results as listed there. Camera, battery-life and cooling scores are PickMyPhone estimates." },
    lastUpdated: checkedOn.get(r.id) ?? SPECS_READ_ON, dataQuality: "sourced",
    inStock: r.inStock, priceChecked: checkedOn.get(r.id) ?? SPECS_READ_ON, foldable: r.foldable, fingerprint: r.fingerprint ? r.fingerprint.charAt(0).toUpperCase() + r.fingerprint.slice(1) : "Not confirmed", unknown,
  };
}

/** Phones added with `npm run data:import -- file.json --write`. A phone with the same id replaces the built-in one. */
const IMPORTED = imported as unknown as Phone[];
const importedIds = new Set(IMPORTED.map((p) => p.id));

export const PHONES: Phone[] = [...IMPORTED, ...(raw as unknown as Raw[]).filter((r) => !importedIds.has(r.id)).map(build)].map((p) => ({ ...p, imageUrl: p.imageUrl ?? photoUrl(p.id) }));

export const DATA_NOTE = `Prices were last checked on ${CHECKED_ON} and change often, so check a retailer before buying. Some scores are approximate.`;
