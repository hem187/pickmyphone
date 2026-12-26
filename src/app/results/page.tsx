import { Suspense } from "react";
import { ResultsClient } from "./ResultsClient";
import { Footer } from "@/components/Footer";

export const metadata = { title: "Phone matches – PickMyPhone", description: "See which phones fit best, and why.", robots: { index: false } };

export default function ResultsPage() {
  return (<><Suspense fallback={<div className="mx-auto max-w-5xl px-4 py-24 text-center text-muted">Loading…</div>}><ResultsClient /></Suspense><Footer /></>);
}
