import { CHIPS } from "@/data/chips";
import type { Phone } from "./types";

export interface Chip {
  id: string;
  name: string;
  maker: "Apple" | "Qualcomm" | "MediaTek" | "Samsung" | "Google" | "Unisoc" | "HiSilicon";
  /** Year the chip first shipped in a phone */
  year: number;
  /** Geekbench 6 CPU results */
  gb6Single: number;
  gb6Multi: number;
  /** AnTuTu total and its graphics part. null = no result found */
  antutu: number | null;
  graphics: number | null;
  /** Phones the numbers were measured on. With several phones the middle value is used. */
  measuredOn: string[];
  sourceUrl: string;
}

/** Straight lines between fixed points on a log scale, so doubling the speed always moves the index by a similar step. */
function curve(x: number, points: [number, number][]): number {
  const lx = Math.log(x);
  const p = points.map(([v, i]) => [Math.log(v), i] as const);
  if (lx <= p[0][0]) return p[0][1];
  for (let i = 1; i < p.length; i++) {
    if (lx <= p[i][0]) return p[i - 1][1] + ((lx - p[i - 1][0]) / (p[i][0] - p[i - 1][0])) * (p[i][1] - p[i - 1][1]);
  }
  return 100;
}

// Fixed points keep the 0-100 scale the quiz already uses (22 = entry 5G, 52 = mid-range, 80 = fast, 90+ = flagship).
// Raise the last point when a faster chip arrives.
const CPU_POINTS: [number, number][] = [[230, 1], [880, 8], [1380, 22], [2180, 52], [4110, 80], [5760, 91], [8330, 100]];
const GPU_POINTS: [number, number][] = [[9000, 1], [26000, 10], [36000, 16], [80000, 28], [148000, 42], [201000, 48], [310000, 58], [660000, 75], [820000, 80], [1090000, 90], [1450000, 95], [1800000, 100]];

/** Blend of single-core (40%) and multi-core (60%) Geekbench 6 on the 0-100 index. */
export const cpuIndex = (c: Chip) => Math.round(curve(c.gb6Single ** 0.4 * c.gb6Multi ** 0.6, CPU_POINTS));
export const gpuIndex = (c: Chip) => (c.graphics === null ? null : Math.round(curve(c.graphics, GPU_POINTS)));

/** The graphics index chips of a given CPU index usually reach: the middle values of the chips that have both. */
const USUAL_GPU: [number, number][] = [[1, 1], [9, 8], [22, 20], [30, 22], [40, 33], [51, 42], [67, 64], [82, 75], [92, 87], [100, 97]];
function usualGpu(cpu: number): number {
  const i = Math.max(1, USUAL_GPU.findIndex(([c]) => cpu <= c));
  const [[c0, g0], [c1, g1]] = [USUAL_GPU[i - 1], USUAL_GPU[i]];
  return g0 + ((cpu - c0) / (c1 - c0)) * (g1 - g0);
}
/** For scoring phones: the measured graphics index, or the usual one for a CPU this fast. */
export const scoringGpu = (c: Chip) => gpuIndex(c) ?? Math.round(usualGpu(cpuIndex(c)));

/** Overall chip rating: 60% CPU, 40% graphics. Without a graphics result, the usual graphics level for that CPU speed is assumed. */
export function chipRating(c: Chip): number {
  const cpu = curve(c.gb6Single ** 0.4 * c.gb6Multi ** 0.6, CPU_POINTS);
  const gpu = c.graphics === null ? usualGpu(cpu) : curve(c.graphics, GPU_POINTS);
  return Math.round((cpu * 0.6 + gpu * 0.4) * 10) / 10;
}

export function chipGrade(rating: number): { grade: string; label: string } {
  if (rating >= 93) return { grade: "A+", label: "Top flagship" };
  if (rating >= 85) return { grade: "A", label: "Flagship" };
  if (rating >= 70) return { grade: "B+", label: "Fast" };
  if (rating >= 50) return { grade: "B", label: "Upper mid-range" };
  if (rating >= 35) return { grade: "C", label: "Mid-range" };
  if (rating >= 20) return { grade: "D", label: "Everyday use" };
  return { grade: "E", label: "Basic" };
}

/** Brand editions such as "Dimensity 8500 Ultra" or "Snapdragon 8 Elite for Galaxy" are the same chip with small tweaks. */
const EDITIONS: Record<string, string> = { "dimensity 7300 pro": "dimensity 7300" };
const strip = (s: string) => s.toLowerCase().replace(/^apple /, "").replace(/ for galaxy$/, "").replace(/ (ultra|ultimate|extreme|apex|turbo|energy|max|(extreme|super|monster) edition)$/, "").trim();
const normalise = (s: string) => EDITIONS[strip(s)] ?? strip(s);
const byName = new Map(CHIPS.map((c) => [normalise(c.name), c]));

export const findChip = (chipset: string): Chip | undefined => byName.get(normalise(chipset));
export const getChip = (id: string): Chip | undefined => CHIPS.find((c) => c.id === id);
export const phonesWithChip = (c: Chip, phones: Phone[]) => phones.filter((p) => findChip(p.chipset)?.id === c.id);

export interface RankedChip extends Chip { rank: number; rating: number; grade: string; label: string; cpu: number; gpu: number | null }
export function rankChips(): RankedChip[] {
  return CHIPS.map((c) => { const rating = chipRating(c); return { ...c, rating, ...chipGrade(rating), cpu: cpuIndex(c), gpu: gpuIndex(c) }; })
    .sort((a, b) => b.rating - a.rating || b.gb6Multi - a.gb6Multi)
    .map((c, i) => ({ ...c, rank: i + 1 }));
}
