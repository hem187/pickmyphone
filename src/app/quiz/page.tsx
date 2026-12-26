import { Suspense } from "react";
import { QuizClient } from "./QuizClient";

export const metadata = { title: "Find my phone – PickMyPhone" };

export default function QuizPage() {
  return (
    <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-24 text-center text-muted">Loading your questions…</div>}>
      <QuizClient />
    </Suspense>
  );
}
