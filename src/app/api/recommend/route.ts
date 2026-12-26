import { NextResponse } from "next/server";
import { getPhones, saveSession } from "@/lib/repo";
import { recommend } from "@/lib/engine";
import { sanitizeAnswers, sanitizeDealbreakers } from "@/lib/sanitize";
import { QUESTIONS, validate } from "@/lib/quizConfig";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  let body: { answers?: unknown; dealbreakers?: unknown; surprise?: unknown };
  try { body = await req.json(); } catch { return NextResponse.json({ error: "Request body must be JSON." }, { status: 400 }); }
  const answers = sanitizeAnswers(body.answers);
  const budgetQ = QUESTIONS[0];
  const err = validate(budgetQ, answers);
  if (err) return NextResponse.json({ error: err, field: "budget" }, { status: 400 });
  const dealbreakers = sanitizeDealbreakers(body.dealbreakers);
  try {
    const { phones, note } = await getPhones();
    const result = recommend(phones, answers, dealbreakers, note, body.surprise === true);
    void saveSession(answers, dealbreakers, result.results.map((r) => r.phone.id)).catch((err) => console.error("saveSession failed:", err));
    return NextResponse.json(result);
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Something went wrong while scoring phones. Please try again." }, { status: 500 });
  }
}
