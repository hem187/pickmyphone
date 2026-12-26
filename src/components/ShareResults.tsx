"use client";
import { useState } from "react";
import { Check, Link2, MessageCircle } from "lucide-react";
import type { Answers, DealbreakerId, Rec } from "@/lib/types";
import { encodeShare } from "@/lib/share";
import { fullName } from "./name";

export function ShareResults({ answers, dealbreakers, top }: { answers: Answers; dealbreakers: DealbreakerId[]; top: Rec }) {
  const [copied, setCopied] = useState(false);
  const link = `${location.origin}/results?a=${encodeShare(answers, dealbreakers)}`;
  const text = `My best phone match is the ${fullName(top.phone)} (${top.match}%). See the full list: ${link}`;
  const btn = "inline-flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-fg/10";
  const copy = async () => {
    try { await navigator.clipboard.writeText(link); setCopied(true); setTimeout(() => setCopied(false), 2500); } catch { window.prompt("Copy this link", link); }
  };
  return (
    <div className="mt-5 flex flex-wrap items-center gap-3">
      <a href={`https://wa.me/?text=${encodeURIComponent(text)}`} target="_blank" rel="noopener noreferrer" className={btn}><MessageCircle size={15} /> Share on WhatsApp</a>
      <button onClick={copy} className={btn}>{copied ? <Check size={15} /> : <Link2 size={15} />} <span aria-live="polite">{copied ? "Link copied" : "Copy link"}</span></button>
      <p className="text-sm text-muted">The link contains your quiz answers{answers.notes.trim() ? ", including your note" : ""}.</p>
    </div>
  );
}
