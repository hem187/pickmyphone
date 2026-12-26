import type { Answers, DealbreakerId } from "./types";
import { sanitizeAnswers, sanitizeDealbreakers } from "./sanitize";

/** Packs answers into a link, so nothing about a shared result has to be stored on the server. */
export function encodeShare(answers: Answers, dealbreakers: DealbreakerId[]): string {
  const bytes = new TextEncoder().encode(JSON.stringify({ a: answers, d: dealbreakers }));
  return btoa(Array.from(bytes, (b) => String.fromCharCode(b)).join("")).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

export function decodeShare(code: string): { answers: Answers; dealbreakers: DealbreakerId[] } | null {
  try {
    const b64 = code.replace(/-/g, "+").replace(/_/g, "/");
    const padded = b64 + "=".repeat((4 - (b64.length % 4)) % 4);
    const bytes = Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
    const { a, d } = JSON.parse(new TextDecoder().decode(bytes));
    const answers = sanitizeAnswers(a);
    return answers.budget ? { answers, dealbreakers: sanitizeDealbreakers(d) } : null;
  } catch { return null; }
}
