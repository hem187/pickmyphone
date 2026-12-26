"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Check } from "lucide-react";
import { useStore } from "@/components/Store";
import { GlowGroup } from "@/components/ui/GlowGroup";
import { Icon } from "@/components/Icon";
import { NOTE_EXAMPLES, isAnswered, validate, visibleQuestions } from "@/lib/quizConfig";
import type { Option, Question } from "@/lib/quizConfig";
import type { Answers } from "@/lib/types";
import { inr } from "@/lib/format";

export function QuizClient() {
  const router = useRouter();
  const sp = useSearchParams();
  const { ready, answers, setAnswers, resetAnswers } = useStore();
  const [idx, setIdx] = useState(0);
  const [dir, setDir] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [custom, setCustom] = useState("");
  const [choosing, setChoosing] = useState(false);
  const init = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const editing = sp.get("edit") === "1";
  const qs = visibleQuestions(answers);
  const q = qs[Math.min(idx, qs.length - 1)];

  useEffect(() => {
    if (!ready || sp.get("new") !== "1") return;
    init.current = true;
    clearTimeout(timer.current);
    resetAnswers(); setIdx(0); setError(null); setCustom(""); setChoosing(true);
    router.replace("/quiz");
  }, [ready, sp, resetAnswers, router]);

  useEffect(() => {
    if (!ready || init.current) return;
    init.current = true;
    if (sp.get("refine") === "1") {
      // From the quick quiz: keep its answers and carry on with the first question it left out.
      const full = { ...answers, quick: false };
      setAnswers({ quick: false });
      setIdx(Math.max(0, visibleQuestions(full).findIndex((x) => !isAnswered(x, full))));
      return;
    }
    if (!answers.budget && !sp.get("q")) { setChoosing(true); return; }
    const key = sp.get("q");
    if (key) { const i = qs.findIndex((x) => x.key === key); if (i >= 0) setIdx(i); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => { if (q?.key === "budget" && answers.budget?.id === "custom") setCustom(String(answers.budget.max ?? "")); }, [q?.key, answers.budget]);

  const advance = useCallback((a: Answers) => {
    const list = visibleQuestions(a);
    const cur = list[Math.min(idx, list.length - 1)];
    const err = validate(cur, a);
    if (err) { setError(err); setShake((s) => s + 1); return; }
    setError(null);
    if (editing) {
      const missing = list.findIndex((x) => !isAnswered(x, a));
      if (missing >= 0) { setDir(1); setIdx(missing); return; }
      router.push("/results");
      return;
    }
    if (idx >= list.length - 1) { router.push("/results"); return; }
    setDir(1); setIdx(idx + 1);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [idx, editing, router]);

  const back = () => {
    setError(null);
    if (editing) { router.push("/results"); return; }
    if (idx === 0) { router.push("/"); return; }
    setDir(-1); setIdx(idx - 1);
  };

  const pick = (opt: Option) => {
    if (!q) return;
    clearTimeout(timer.current);
    setError(null);
    let next: Answers = answers;
    if (q.key === "budget") {
      next = { ...answers, budget: { id: opt.id, min: opt.min ?? 0, max: opt.max ?? null } };
      setCustom("");
    } else if (q.type === "single") {
      next = { ...answers, [q.key]: opt.id } as Answers;
    } else if (q.type === "multi") {
      const cur = (answers[q.key] as string[]) ?? [];
      let upd: string[];
      if (cur.includes(opt.id)) upd = cur.filter((x) => x !== opt.id);
      else if (opt.exclusive) upd = [opt.id];
      else {
        const exclusiveIds = q.options.filter((o) => o.exclusive).map((o) => o.id);
        upd = [...cur.filter((x) => !exclusiveIds.includes(x)), opt.id];
      }
      next = { ...answers, [q.key]: upd } as Answers;
    } else if (q.type === "rank") {
      const cur = answers.priorities;
      let upd: string[];
      if (cur.includes(opt.id)) upd = cur.filter((x) => x !== opt.id);
      else if (cur.length >= (q.max ?? 3)) upd = [...cur.slice(0, (q.max ?? 3) - 1), opt.id];
      else upd = [...cur, opt.id];
      next = { ...answers, priorities: upd };
    }
    setAnswers(next);
    if (q.type === "single" || q.type === "budget") timer.current = setTimeout(() => advance(next), 380);
  };

  const cycleBrand = (b: string) => {
    const { include, exclude } = answers.brands;
    if (include.includes(b)) setAnswers({ brands: { include: include.filter((x) => x !== b), exclude: [...exclude, b] } });
    else if (exclude.includes(b)) setAnswers({ brands: { include, exclude: exclude.filter((x) => x !== b) } });
    else setAnswers({ brands: { include: [...include, b], exclude } });
  };

  if (ready && choosing) {
    const start = (quick: boolean) => { setAnswers({ quick }); setIdx(0); setChoosing(false); };
    return (
      <div className="mx-auto max-w-3xl px-4 pb-16 pt-10 sm:px-6 sm:pt-16">
        <h1 className="text-3xl font-bold leading-[1.1] sm:text-5xl">How much time do you have?</h1>
        <p className="mt-4 text-lg text-muted">You can start short and answer the rest later.</p>
        <GlowGroup className="mt-8 grid gap-4 sm:grid-cols-2">
          {[
            { quick: true, title: "Quick quiz", count: "5 questions", text: "Budget, what you use your phone for, storage, brands and what matters most." },
            { quick: false, title: "Full quiz", count: "15 questions", text: "Adds camera, battery, screen, charging, software and must-have features, for a closer match." },
          ].map((o) => (
            <button key={o.title} onClick={() => start(o.quick)} className="glow rounded-3xl border border-line bg-card/75 p-6 text-left hover:border-muted">
              <span className="block text-xl font-semibold">{o.title}</span>
              <span className="mt-1 block font-semibold text-accent">{o.count}</span>
              <span className="mt-3 block text-muted">{o.text}</span>
            </button>
          ))}
        </GlowGroup>
      </div>
    );
  }

  if (!ready || !q) return <div className="mx-auto max-w-3xl px-4 py-24 text-center text-muted">Loading your questions…</div>;

  const isSel = (o: Option) => {
    if (q.key === "budget") return answers.budget?.id === o.id;
    if (q.type === "single") return answers[q.key] === o.id;
    if (q.type === "multi") return ((answers[q.key] as string[]) ?? []).includes(o.id);
    if (q.type === "rank") return answers.priorities.includes(o.id);
    return false;
  };
  const isLast = idx >= qs.length - 1;
  const hint = q.type === "multi" && (answers[q.key] as string[]).length === 0 ? "Choose all that apply" : null;

  return (
    <div className="mx-auto max-w-3xl px-4 pb-32 pt-8 sm:px-6 sm:pt-12">
      <div className="mb-8" role="progressbar" aria-valuemin={1} aria-valuemax={qs.length} aria-valuenow={idx + 1} aria-label="Quiz progress">
        <div className="flex justify-between text-sm text-muted"><span>Question {idx + 1} of {qs.length}</span>{editing && <span className="text-accent">Editing an answer</span>}</div>
        <div className="mt-3 flex gap-1" aria-hidden="true">
          {qs.map((x, i) => (
            <span key={x.key} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><motion.span className="block h-full origin-left rounded-full bg-accent" initial={false} animate={{ scaleX: i <= idx ? 1 : 0 }} transition={{ duration: 0.3 }} /></span>
          ))}
        </div>
      </div>

      <AnimatePresence mode="wait" custom={dir}>
        <motion.section key={q.key} custom={dir}
          initial={{ opacity: 0, x: dir * 40 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: dir * -40 }} transition={{ duration: 0.22 }}>
          <h1 className="text-3xl font-bold leading-[1.1] sm:text-5xl">{q.title}</h1>
          {(q.sub || hint) && <p className="mt-4 text-lg text-muted">{q.sub ?? hint}</p>}

          <GlowGroup className="mt-8">
            {q.key === "budget" && (
              <>
                <OptionGrid q={q} cols="grid-cols-2 sm:grid-cols-3" isSel={isSel} pick={pick} />
                <div className="mt-5 rounded-2xl border border-line bg-card/60 p-4">
                  <label htmlFor="custom-budget" className="text-sm font-semibold">Or type your own maximum budget</label>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-xl text-muted">₹</span>
                    <input id="custom-budget" inputMode="numeric" value={custom} placeholder="e.g. 27000" aria-invalid={!!error}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^\d]/g, "").slice(0, 7);
                        setCustom(digits); setError(null);
                        if (digits) setAnswers({ budget: { id: "custom", min: 0, max: parseInt(digits, 10) } });
                        else setAnswers({ budget: undefined });
                      }}
                      onKeyDown={(e) => { if (e.key === "Enter") advance(answers); }}
                      className="w-full rounded-xl border border-line bg-bg2 px-4 py-3 text-lg tabular-nums" />
                  </div>
                  {answers.budget?.id === "custom" && answers.budget.max !== null && <p className="mt-2 text-sm text-muted">We&apos;ll only show phones up to {inr(answers.budget.max)}.</p>}
                </div>
              </>
            )}
            {(q.type === "single" || q.type === "multi") && q.key !== "budget" && (
              <OptionGrid q={q} cols={q.options.length > 6 ? "sm:grid-cols-2" : "sm:grid-cols-2"} isSel={isSel} pick={pick} />
            )}
            {q.type === "brands" && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {q.options.map((o) => {
                    const inc = answers.brands.include.includes(o.id), exc = answers.brands.exclude.includes(o.id);
                    return (
                      <button key={o.id} onClick={() => cycleBrand(o.id)} aria-pressed={inc || exc}
                        className={`glow rounded-2xl border px-4 py-4 text-left transition ${inc ? "border-accent bg-accent/15" : exc ? "border-warn/70 bg-warn/10" : "border-line bg-card/75 hover:border-muted"}`}>
                        <span className={`block font-semibold ${exc ? "line-through decoration-warn" : ""}`}>{o.label}</span>
                        <span className={`text-xs ${inc ? "text-accent" : exc ? "text-warn" : "text-muted"}`}>{inc ? "Included" : exc ? "Excluded" : "Tap to include"}</span>
                      </button>
                    );
                  })}
                </div>
                <button onClick={() => setAnswers({ brands: { include: [], exclude: [] } })} aria-pressed={!answers.brands.include.length && !answers.brands.exclude.length}
                  className={`mt-4 flex w-full items-center gap-3 rounded-2xl border p-4 text-left ${!answers.brands.include.length && !answers.brands.exclude.length ? "border-accent bg-accent/15" : "border-line bg-card/75"}`}>
                  <Icon name="Sparkles" size={20} /> <span className="font-semibold">No preference – Show me the best phone.</span>
                </button>
              </>
            )}
            {q.type === "rank" && (
              <>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {q.options.map((o) => {
                    const pos = answers.priorities.indexOf(o.id);
                    return (
                      <button key={o.id} onClick={() => pick(o)} aria-pressed={pos >= 0}
                        className={`glow rounded-2xl border p-4 text-left transition ${pos >= 0 ? "border-accent bg-accent/15" : "border-line bg-card/75 hover:border-muted"}`}>
                        {pos >= 0 && <span className="absolute right-3 top-3 grid h-6 w-6 place-items-center rounded-full bg-accent text-xs font-bold text-accent-fg">{pos + 1}</span>}
                        <Icon name={o.icon} size={22} className="text-accent" />
                        <span className="mt-3 block font-semibold">{o.label}</span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-sm text-muted">{answers.priorities.length === 0 ? "You can skip this if everything matters equally." : `Your order: ${answers.priorities.map((p) => q.options.find((o) => o.id === p)?.label).join(" → ")}`}</p>
              </>
            )}
            {q.type === "text" && (
              <>
                <label htmlFor="notes" className="sr-only">Anything else we should know?</label>
                <textarea id="notes" rows={5} maxLength={500} value={answers.notes} onChange={(e) => setAnswers({ notes: e.target.value })}
                  placeholder="e.g. I need a phone for BGMI and college. I don't want a curved display."
                  className="w-full rounded-2xl border border-line bg-card/75 p-4 text-base" />
                <div className="mt-1 flex justify-between gap-4 text-xs text-muted"><span>We save quiz answers to improve results, so leave out personal details.</span><span>{answers.notes.length}/500</span></div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {NOTE_EXAMPLES.map((e) => (
                    <button key={e} onClick={() => setAnswers({ notes: (answers.notes ? answers.notes.trim() + " " : "") + e })} className="rounded-full border border-line px-3 py-1.5 text-sm text-muted hover:text-fg">{e}</button>
                  ))}
                </div>
              </>
            )}
          </GlowGroup>
        </motion.section>
      </AnimatePresence>

      <div className="fixed inset-x-0 bottom-0 z-30 liquid">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <button onClick={back} className="flex items-center gap-2 rounded-full px-4 py-3 text-sm text-muted hover:text-fg"><ArrowLeft size={16} /> Back</button>
          <div className="min-h-5 flex-1 text-center text-sm text-warn" role="alert" key={shake}><span className={error ? "shake inline-block" : ""}>{error}</span></div>
          <button onClick={() => advance(answers)} className="flex items-center gap-2 rounded-full bg-accent px-6 py-3 font-semibold text-accent-fg">
            {isLast || editing ? "See my phones" : q.required ? "Continue" : answers.notes || answers.features.length || answers.priorities.length || answers.brands.include.length ? "Continue" : "Skip"} <ArrowRight size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionGrid({ q, cols, isSel, pick }: { q: Question; cols: string; isSel: (o: Option) => boolean; pick: (o: Option) => void }) {
  const multi = q.type === "multi";
  return (
    <div className={`grid grid-cols-1 gap-3 ${cols}`} role={multi ? "group" : "radiogroup"} aria-label={q.title}>
      {q.options.map((o) => {
        const sel = isSel(o);
        return (
          <motion.button key={o.id} whileTap={{ scale: 0.97 }} onClick={() => pick(o)} aria-pressed={multi ? sel : undefined} role={multi ? undefined : "radio"} aria-checked={multi ? undefined : sel}
            className={`glow flex items-center gap-4 rounded-2xl border p-4 text-left transition-colors ${sel ? "border-accent bg-accent/15" : "border-line bg-card/75 hover:border-muted"}`}>
            <span className={`grid h-11 w-11 shrink-0 place-items-center rounded-xl transition-colors ${sel ? "bg-accent text-accent-fg" : "bg-bg2 text-accent"}`}><Icon name={o.icon} size={21} /></span>
            <span className="flex-1 font-medium leading-snug">{o.label}</span>
            <AnimatePresence>{sel && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} className="grid h-6 w-6 place-items-center rounded-full bg-accent text-accent-fg"><Check size={14} strokeWidth={3} /></motion.span>}</AnimatePresence>
          </motion.button>
        );
      })}
    </div>
  );
}
