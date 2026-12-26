import { DEALBREAKERS, emptyAnswers } from "./types";
import type { Answers, DealbreakerId } from "./types";
import { QUESTIONS } from "./quizConfig";

const allowed = Object.fromEntries(QUESTIONS.map((q) => [q.key, new Set(q.options.map((o) => o.id))])) as Record<string, Set<string>>;

/** Keeps only answers the quiz can produce. Used for API requests and for shared links, which anyone can edit. */
export function sanitizeAnswers(raw: unknown): Answers {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const list = (key: string, v: unknown) => (Array.isArray(v) ? Array.from(new Set(v.filter((x): x is string => typeof x === "string" && allowed[key].has(x)))) : []);
  const one = (key: string) => (typeof r[key] === "string" && allowed[key].has(r[key] as string) ? (r[key] as string) : undefined);
  const b = r.budget as { id?: unknown; min?: unknown; max?: unknown } | undefined;
  const brands = (r.brands ?? {}) as { include?: unknown; exclude?: unknown };
  return {
    ...emptyAnswers(),
    budget: b && typeof b === "object" && !Array.isArray(b)
      ? {
          id: typeof b.id === "string" ? b.id.slice(0, 12) : "custom",
          min: Math.max(0, Number.isFinite(Number(b.min)) ? Number(b.min) : 0),
          max: b.max === null ? null : Math.max(0, Number.isFinite(Number(b.max)) ? Number(b.max) : 0),
        }
      : undefined,
    usage: list("usage", r.usage), camera: list("camera", r.camera), features: list("features", r.features), priorities: list("priorities", r.priorities).slice(0, 3),
    brands: { include: list("brands", brands.include), exclude: list("brands", brands.exclude) },
    gaming: one("gaming"), battery: one("battery"), display: one("display"), perf: one("perf"), storage: one("storage"),
    charging: one("charging"), software: one("software"), size: one("size"),
    notes: typeof r.notes === "string" ? r.notes.slice(0, 500) : "",
    ...(r.quick === true ? { quick: true } : {}),
  };
}

const ids = new Set<string>(DEALBREAKERS.map((d) => d.id));
export const sanitizeDealbreakers = (raw: unknown): DealbreakerId[] => Array.from(new Set((Array.isArray(raw) ? raw : []).filter((d): d is DealbreakerId => typeof d === "string" && ids.has(d))));
