import type { Answers, Phone } from "./types";
import { PHONES, DATA_NOTE } from "@/data/phones";

/**
 * Data access layer.
 * - If SUPABASE_URL + SUPABASE_SERVICE_KEY are set: phones are read from the `phones` table (column `data` holds the full record)
 *   and quiz sessions / recommendation results are written to Postgres.
 * - Otherwise: the bundled sample dataset is used and sessions are appended to .data/sessions.jsonl (best effort).
 */
const URL_ = process.env.SUPABASE_URL;
const KEY = process.env.SUPABASE_SERVICE_KEY;
export const usingDatabase = !!(URL_ && KEY);

async function sb(path: string, init?: RequestInit): Promise<Response> {
  return fetch(`${URL_}/rest/v1/${path}`, {
    ...init,
    headers: { apikey: KEY!, Authorization: `Bearer ${KEY}`, "Content-Type": "application/json", Prefer: "return=minimal", ...(init?.headers || {}) },
    cache: "no-store",
  });
}

export async function getPhones(): Promise<{ phones: Phone[]; note: string; source: "supabase" | "sample" }> {
  if (usingDatabase) {
    try {
      const res = await sb("phones?select=data&order=price_inr.asc", { headers: { Prefer: "" } });
      if (res.ok) {
        const rows = (await res.json()) as { data: Phone }[];
        const phones = rows.map((r) => r.data);
        if (phones.length) {
          const sample = phones.some((p) => p.dataQuality === "sample");
          const newest = phones.map((p) => p.lastUpdated).sort().pop();
          return { phones, source: "supabase", note: `${sample ? "Contains sample records. " : ""}Phone data last updated ${newest}.` };
        }
      }
    } catch { /* fall through to sample */ }
  }
  return { phones: PHONES, note: DATA_NOTE, source: "sample" };
}

export async function getPhone(id: string): Promise<Phone | null> {
  const { phones } = await getPhones();
  return phones.find((p) => p.id === id) ?? null;
}

export async function saveSession(answers: Answers, dealbreakers: string[], topIds: string[]): Promise<void> {
  const record = { answers, dealbreakers, top_phone_ids: topIds, created_at: new Date().toISOString() };
  try {
    if (usingDatabase) {
      await sb("quiz_sessions", { method: "POST", body: JSON.stringify({ answers, dealbreakers, top_phone_ids: topIds }) });
      return;
    }
    const fs = await import("fs/promises");
    await fs.mkdir(".data", { recursive: true });
    await fs.appendFile(".data/sessions.jsonl", JSON.stringify(record) + "\n");
  } catch { /* storage is best effort, never block recommendations */ }
}
