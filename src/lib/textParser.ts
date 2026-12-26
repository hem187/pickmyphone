import type { CatKey, DealbreakerId } from "./types";
import { BRANDS } from "./quizConfig";

export interface ParsedNotes {
  weightDeltas: Partial<Record<CatKey, number>>;
  gamingFloor?: "casual" | "bgmi" | "heavy" | "competitive";
  /** The note says the person does not play games */
  noGaming?: boolean;
  minUpdateYears?: number;
  dealbreakers: DealbreakerId[];
  mustHave: string[]; // feature ids from Q12
  excludeBrands: string[];
  maxWeightG?: number;
  understood: string[];
}

const clean = (s: string) => ` ${s.toLowerCase().replace(/[^a-z0-9₹+\s.-]/g, " ").replace(/\s+/g, " ").trim()} `;

/** Splits a note where the meaning can turn around, so a "don't" only affects its own part. */
function clauses(raw: string): string[] {
  return raw
    .split(/[,;!?\n]+|\.(?!\d)|\b(?:but|however|although|though|just|instead)\b|\band (?=(?:i |we )?(?:want|need|like|love|prefer|would|must|should|do|don|play|use|take|with |a |an |good|great|excellent|strong|long|fast|best)\b)|(?<!\w)(?=i (?:want|need|love|like|prefer|play|mostly|only|also)\b)/i)
    .map(clean).filter((c) => c.trim());
}

const NOT = /\b(?:don ?t|do not|doesn ?t|didn ?t|isn ?t|aren ?t|won ?t|not|no|never|without|avoid|hate|hates|dislike|rarely|hardly|except|nahi|nahin|nahii)\b/g;
/** Phrases that contain a "not" but ask for the thing. */
const STILL_WANTED = /\b(?:not (?:only|just)|no (?:problem|issue|issues|limit|compromise)|(?:can ?t|cannot|can not|not|never) (?:live |do |go )?without|(?:don ?t|do not|not|no|never) (?:want to |wanna )?(?:compromise|compromises|compromising|skimp|forget|ignore|miss)|don ?t mind)\b/g;
const WEAK = /\b(?:bad|poor|weak|slow|small|short|average|terrible|mediocre|blurry)\b/;

/** true when the word at `at` is ruled out: "I don't play games", "no gaming", "gaming nahi karta". */
function negatedAt(clause: string, at: number): boolean {
  const c = clause.replace(STILL_WANTED, (m) => " ".repeat(m.length));
  const before = c.slice(0, at);
  if (/\bnahi+n?\b/.test(c.slice(at))) return true;
  const m = Array.from(before.matchAll(NOT)).pop();
  if (!m) return false;
  // "I don't want a bad camera" asks for a good one
  return !WEAK.test(before.slice(m.index));
}

/** Rule-based natural-language reader. Deterministic, works offline, no external API. */
export function parseNotes(raw: string): ParsedNotes {
  const out: ParsedNotes = { weightDeltas: {}, dealbreakers: [], mustHave: [], excludeBrands: [], understood: [] };
  if (!raw.trim()) return out;
  const t = clean(raw);
  const parts = clauses(raw);
  /** "yes" = asked for, "no" = ruled out, null = not mentioned. Asking for it anywhere in the note wins. */
  const said = (...words: string[]): "yes" | "no" | null => {
    let found: "no" | null = null;
    for (const c of parts) for (const w of words) for (let at = c.indexOf(w); at >= 0; at = c.indexOf(w, at + 1)) {
      if (!negatedAt(c, at + (w.startsWith(" ") ? 1 : 0))) return "yes";
      found = "no";
    }
    return found;
  };
  const has = (...k: string[]) => k.some((x) => t.includes(x));
  const bump = (c: CatKey, n: number) => { out.weightDeltas[c] = (out.weightDeltas[c] ?? 0) + n; };
  const topic = (words: string[], c: CatKey, n: number, yes: string, no: string) => {
    const s = said(...words);
    if (s === "yes") { bump(c, n); out.understood.push(yes); }
    if (s === "no") { bump(c, -n); out.understood.push(no); }
  };
  const must = (id: string, label: string, ...words: string[]) => {
    const s = said(...words);
    if (s === "yes") { out.mustHave.push(id); out.understood.push(`${label} is treated as a must-have`); }
    if (s === "no") out.understood.push(`You don't need ${label.toLowerCase() === "nfc" ? "NFC" : label.toLowerCase()}`);
  };

  const heavyWords = ["genshin", "high graphics", "competitive", "esports"];
  const gaming = said(" bgmi", " pubg", "cod mobile", "free fire", "call of duty", "genshin", "gaming", "gamer", " games ", " game ");
  if (gaming === "yes") {
    bump("performance", 8); out.gamingFloor = said(...heavyWords) === "yes" ? "heavy" : "bgmi";
    out.understood.push("You play demanding games, so performance and cooling count for more");
  } else if (gaming === "no") {
    out.noGaming = true; out.understood.push("You don't play games, so gaming power counts for less");
  }
  if (has("college", "student", "study", "school")) { bump("value", 4); bump("battery", 3); out.understood.push("Student use: value and battery get a small boost"); }
  if (said("office", "work from", "productivity", "editing") === "yes") { bump("performance", 4); bump("software", 3); out.understood.push("Work use: speed and software count for a bit more"); }
  topic(["camera", "photo", "pictures"], "camera", 8, "Camera quality counts for more", "The camera counts for less");
  if (said("vlog", "youtube", "reels", "instagram", "content creat") === "yes") { bump("camera", 5); out.understood.push("Content creation: camera and video count for more"); }
  topic(["battery", "lasts long", "long lasting", "all day", "two days", "2 days"], "battery", 8, "Battery life counts for more", "Battery life counts for less");
  topic(["fast charg", "quick charg", "charges fast"], "charging", 8, "Charging speed counts for more", "Charging speed counts for less");
  must("wireless", "Wireless charging", "wireless charg");
  if (said("amoled", "oled", "bright screen", "good display", "good screen") === "yes") { bump("display", 6); out.understood.push("Display quality counts for more"); }
  if (said("cheap", "budget friendly", "value", "best bang", "paisa vasool", "affordable") === "yes") { bump("value", 8); out.understood.push("Value for money counts for more"); }
  if (has("bloat", "preinstalled", "pre installed", "pre-installed", "no ads", "clean software", "stock android", "clean ui")) {
    bump("software", 8); out.understood.push("You want clean software with few preinstalled apps");
  }
  const yrs = t.match(/(?:at least|atleast|minimum|min|for|stays? fast|last(?:s)?)\s*(?:for\s*)?(?:at least\s*)?(\d{1,2}|two|three|four|five|six|seven)\s*(?:\+)?\s*(?:years|yrs|year)/);
  if (yrs) {
    const map: Record<string, number> = { two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7 };
    const n = map[yrs[1]] ?? parseInt(yrs[1], 10);
    if (n >= 2 && n <= 8) {
      out.minUpdateYears = Math.min(n, 7);
      bump("software", 6); bump("performance", 3);
      out.understood.push(`You want the phone to stay fast and supported for about ${n} years`);
    }
  } else if (has("future proof", "future-proof", "long term", "long-term")) {
    out.minUpdateYears = 5; bump("software", 6); bump("performance", 3);
    out.understood.push("Long-term use: software support and speed count for more");
  }
  if (said("curved") === "no") { out.dealbreakers.push("curved"); out.understood.push("Curved displays are excluded"); }
  if (said("one hand", "compact", "small phone", "pocket") === "yes") { out.maxWeightG = 195; out.understood.push("You'd like a compact, lighter phone"); }
  must("ip", "Water resistance", "waterproof", "water resist", "splash");
  must("nfc", "NFC", " nfc", "tap to pay");
  must("sd", "Expandable storage", "sd card", "memory card", "expandable");
  must("stereo", "Stereo sound", "stereo", "speaker");

  for (const b of BRANDS) {
    const w = ` ${b.toLowerCase()} `;
    for (const c of parts) {
      const at = c.indexOf(w);
      if (at < 0 || /\b(?:my|old|current|previous)\b/.test(c.slice(0, at)) || !negatedAt(c, at + 1)) continue;
      out.excludeBrands.push(b); out.understood.push(`${b} is excluded`);
      break;
    }
  }
  out.understood = Array.from(new Set(out.understood));
  return out;
}
