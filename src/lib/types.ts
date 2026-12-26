export type DisplayType = "LTPO AMOLED" | "AMOLED" | "LCD";
export type Resolution = "HD+" | "FHD+" | "1.5K" | "QHD+";

/** One RAM + storage version. The first one of a phone has no price of its own: it is the version `priceInr` is for. */
export interface PhoneVersion { ram: number; storage: number; priceInr?: number; lastKnown?: boolean }

/** `url` may be empty when there is no page to link to. `note` says what was taken from it. */
export interface PhoneSource { name: string; url: string; note: string }

export interface Phone {
  id: string;
  brand: string;
  model: string;
  launch: string; // YYYY-MM
  priceInr: number;
  chipset: string;
  /** 0-100 indices. perf and gpu are derived from the chip's benchmarks (src/data/chips.ts) when we have them; thermal is always our estimate. */
  perf: number;
  gpu: number;
  thermal: number;
  ramOptions: number[];
  storageOptions: number[];
  fastStorage: boolean;
  display: { type: DisplayType; sizeIn: number; res: Resolution; hz: number; nits: number; curved: boolean };
  batteryMah: number;
  chargeW: number;
  wireless: boolean;
  /** 0-100 real-world endurance index (estimate in sample data) */
  endurance: number;
  camera: {
    mainMp: number;
    ultrawide: boolean;
    telephotoX: number; // 0 = none
    selfieMp: number;
    ois: boolean;
    video: string;
    quality: number;
    lowLight: number;
    videoScore: number;
    selfie: number;
    zoom: number;
    portrait: number;
  };
  software: { os: string; ui: string; clean: number; customization: number; updateYears: number; securityYears: number };
  build: { ip: string | null; glass: string; premium: number; rugged: number; weightG: number };
  features: { stereo: boolean; inDisplayFp: boolean; nfc: boolean; expandable: boolean; fiveG: boolean };
  /** 1-10, how mainstream the phone is (used for the Hidden Gems feature) */
  popularity: number;
  pros: string[];
  cons: string[];
  imageUrl?: string;
  color: string;
  source: PhoneSource;
  /** Further pages that specs or prices were taken from. /disclaimer names every site used. */
  moreSources?: PhoneSource[];
  lastUpdated: string;
  /** sample = approximate demo values; sourced = specs, price and benchmarks from the cited page, 0-100 scores are our estimates; verified = checked by hand */
  dataQuality: "sample" | "sourced" | "verified";
  /** false = listed as out of stock when the price was checked */
  inStock?: boolean;
  /** true = an older phone. Listed and comparable, but never recommended, and its price is the last one seen. */
  retired?: boolean;
  priceChecked?: string; // YYYY-MM-DD
  versions?: PhoneVersion[];
  foldable?: boolean;
  fingerprint?: string;
  /** Features the source did not state either way, shown as "Not confirmed" instead of "No" */
  unknown?: ("nfc" | "stereo" | "securityYears" | "video" | "ois" | "nits" | "weightG" | "chargeW" | "updateYears" | "selfieMp" | "hz")[];
}

export interface Answers {
  budget?: { id: string; min: number; max: number | null };
  usage: string[];
  gaming?: string;
  camera: string[];
  battery?: string;
  display?: string;
  perf?: string;
  storage?: string;
  charging?: string;
  software?: string;
  size?: string;
  features: string[];
  brands: { include: string[]; exclude: string[] };
  priorities: string[];
  notes: string;
  /** true = short quiz; the questions that were not asked stay empty */
  quick?: boolean;
}

export const emptyAnswers = (): Answers => ({
  usage: [],
  camera: [],
  features: [],
  brands: { include: [], exclude: [] },
  priorities: [],
  notes: "",
});

export type CatKey = "performance" | "camera" | "battery" | "display" | "software" | "build" | "charging" | "value";
export const CATS: CatKey[] = ["performance", "camera", "battery", "display", "software", "build", "charging", "value"];
export const CAT_LABEL: Record<CatKey, string> = {
  performance: "Performance",
  camera: "Camera",
  battery: "Battery",
  display: "Display",
  software: "Software",
  build: "Build & durability",
  charging: "Charging",
  value: "Value for money",
};

export interface WhyLine {
  topic: string;
  answer: string;
  verdict: "good" | "ok" | "warn";
  detail: string;
}

export interface Rec {
  phone: Phone;
  match: number;
  overall: number; // 0-10
  scores: Record<CatKey, number>;
  contributions: { cat: CatKey; weight: number; score: number; points: number }[];
  penalties: { label: string; pts: number }[];
  reasons: string[];
  tradeoff: string;
  why: WhyLine[];
  /** The version the price is for, e.g. "12GB + 256GB" */
  version?: string;
  /** Something to know about that price */
  versionNote?: string;
}

export interface UpsellOption {
  extra: number;
  budget: number;
  verdict: "better" | "same";
  headline: string;
  rec?: Rec;
  gains: string[];
}

export interface RecommendResponse {
  results: Rec[];
  hiddenGems: (Rec & { gemNote: string })[];
  upsell: UpsellOption[];
  surprisePool: string[];
  surprise?: Rec;
  weights: Record<CatKey, number>;
  understood: string[];
  candidates: number;
  excluded: number;
  /** Shown with `empty`: phones that miss just some of the must-haves */
  closest: Rec[];
  /** Set when too few phones cost at least the chosen minimum, so cheaper ones were included */
  widened: boolean;
  /** A phone below the chosen range that fits as well as the top pick */
  saver?: Rec;
  empty?: { reason: string; hint: string };
  dataNote: string;
}

export const DEALBREAKERS = [
  { id: "noUltrawide", label: "No ultrawide camera" },
  { id: "lowLight", label: "Poor low-light photography" },
  { id: "slowCharging", label: "Slow charging" },
  { id: "curved", label: "Curved display" },
  { id: "noExpandable", label: "No expandable storage" },
  { id: "shortSupport", label: "Short software support" },
] as const;
export type DealbreakerId = (typeof DEALBREAKERS)[number]["id"];
