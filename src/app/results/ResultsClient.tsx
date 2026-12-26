"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Ban, Dices, Gem, Pencil, RefreshCw, SearchX, TrendingUp, TriangleAlert } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { useStore } from "@/components/Store";
import { GlowGroup } from "@/components/ui/GlowGroup";
import { StepLoader } from "@/components/ui/StepLoader";
import { CompactPhoneCard, PhoneCard } from "@/components/PhoneCard";
import { ShareResults } from "@/components/ShareResults";
import { decodeShare } from "@/lib/share";
import { CATS, CAT_LABEL, DEALBREAKERS } from "@/lib/types";
import type { RecommendResponse } from "@/lib/types";
import { QUESTIONS, visibleQuestions } from "@/lib/quizConfig";
import { inr } from "@/lib/format";

type State = { status: "loading" } | { status: "error"; message: string } | { status: "ok"; data: RecommendResponse };
const BTN = "flex items-center gap-2 rounded-full border border-line px-4 py-2.5 text-sm font-semibold hover:bg-fg/10";
const SEG = ["bg-accent", "bg-violet", "bg-good", "bg-warn", "bg-fg/60", "bg-muted", "bg-accent/50", "bg-violet/50"];

function answerSummary(a: ReturnType<typeof useStore>["answers"]): { key: string; title: string; text: string }[] {
  const out: { key: string; title: string; text: string }[] = [];
  for (const q of visibleQuestions(a)) {
    let text = "";
    if (q.key === "budget") text = a.budget ? (a.budget.max === null ? "No limit" : `Up to ${inr(a.budget.max)}`) : "";
    else if (q.type === "single") text = q.options.find((o) => o.id === a[q.key])?.label.replace(/\.$/, "") ?? "";
    else if (q.type === "multi") text = ((a[q.key] as string[]) ?? []).map((id) => q.options.find((o) => o.id === id)?.label.replace(/\.$/, "")).filter(Boolean).join(", ");
    else if (q.key === "brands") text = [a.brands.include.length ? `Include ${a.brands.include.join(", ")}` : "", a.brands.exclude.length ? `Exclude ${a.brands.exclude.join(", ")}` : ""].filter(Boolean).join(" · ");
    else if (q.key === "priorities") text = a.priorities.map((id) => q.options.find((o) => o.id === id)?.label).join(" → ");
    else if (q.key === "notes") text = a.notes;
    out.push({ key: q.key as string, title: q.title, text: text || "Skipped" });
  }
  return out;
}

export function ResultsClient() {
  const store = useStore();
  const { ready, toggleDealbreaker } = store;
  const code = useSearchParams().get("a");
  // Someone else's results, opened from a link. They are shown without touching this visitor's own answers.
  const shared = useMemo(() => (code ? decodeShare(code) : null), [code]);
  const answers = shared?.answers ?? store.answers;
  const dealbreakers = shared?.dealbreakers ?? store.dealbreakers;
  const [state, setState] = useState<State>({ status: "loading" });
  const [surprise, setSurprise] = useState<RecommendResponse["surprise"]>();
  const [surprising, setSurprising] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [dealOpen, setDealOpen] = useState(false);
  const [updating, setUpdating] = useState(false);
  const reqId = useRef(0);

  const load = useCallback(async () => {
    const id = ++reqId.current;
    // Keep the current list on screen while a filter change is scored.
    setState((s) => (s.status === "ok" ? s : { status: "loading" }));
    setUpdating(true); setSurprise(undefined);
    try {
      const res = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, dealbreakers }) });
      const json = await res.json();
      if (id !== reqId.current) return;
      if (!res.ok) { setState({ status: "error", message: json.error ?? "Something went wrong." }); return; }
      setState({ status: "ok", data: json });
    } catch {
      if (id === reqId.current) setState({ status: "error", message: "We couldn't reach the server. Check your connection and try again." });
    } finally { if (id === reqId.current) setUpdating(false); }
  }, [answers, dealbreakers]);

  useEffect(() => { if (ready && answers.budget) load(); }, [ready, answers, dealbreakers, load]);

  const doSurprise = async () => {
    setSurprising(true);
    try {
      const res = await fetch("/api/recommend", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers, dealbreakers, surprise: true }) });
      const json = (await res.json()) as RecommendResponse;
      setSurprise(json.surprise);
    } finally { setSurprising(false); }
  };

  if (!ready) return <div className="mx-auto max-w-5xl px-4 py-24 text-center text-muted">Loading…</div>;

  if (!answers.budget) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        {code && <p role="alert" className="mb-6 rounded-2xl bg-warn/10 p-4 text-sm">That shared link is broken. Ask for a new one, or find your own match.</p>}
        <h1 className="text-4xl font-semibold">Let&apos;s start with a few questions</h1>
        <p className="mt-4 text-muted">We need your budget and a few preferences before we can recommend anything.</p>
        <Link href="/quiz?new=1" className="mt-8 inline-block rounded-full bg-accent px-7 py-4 font-semibold text-accent-fg">Find My Phone</Link>
      </div>
    );
  }

  const summary = answerSummary(answers);
  const data = state.status === "ok" ? state.data : null;

  return (
    <div className="mx-auto max-w-5xl px-4 pt-10 sm:px-6 sm:pt-14">
      <h1 className="text-4xl font-bold sm:text-6xl">{shared ? "Shared matches" : "Your matches"}</h1>
      <p className="mt-4 max-w-2xl text-lg text-muted">{shared ? "Someone shared these with you. They are ranked by that person's answers, not yours." : "Ranked by how well each phone fits your answers, not by popularity or price."}</p>
      {code && !shared && <p role="alert" className="mt-4 rounded-2xl bg-warn/10 p-4 text-sm">That shared link is broken, so these are your own matches.</p>}

      {shared ? (
        <Link href="/quiz?new=1" className="mt-8 inline-block rounded-full bg-accent px-6 py-3.5 font-semibold text-accent-fg">Find my own phone</Link>
      ) : (
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button onClick={() => setEditOpen(!editOpen)} aria-expanded={editOpen} className={BTN}><Pencil size={15} /> Change my answers</button>
          <button onClick={() => setDealOpen(!dealOpen)} aria-expanded={dealOpen} className={BTN}><Ban size={15} /> Deal breakers{dealbreakers.length > 0 && ` (${dealbreakers.length})`}</button>
          <button onClick={doSurprise} disabled={surprising || !data?.surprisePool.length} className={`${BTN} disabled:opacity-50`}><Dices size={15} /> {surprising ? "Picking…" : "Surprise me"}</button>
          <Link href="/quiz?new=1" className="flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-muted hover:text-fg"><RefreshCw size={15} /> Start over</Link>
        </div>
      )}
      {!shared && answers.quick && <p className="mt-5 rounded-2xl border border-line bg-card/75 p-4">These come from the quick quiz. <Link href="/quiz?refine=1" className="font-semibold text-accent hover:underline">Answer the rest</Link> for a closer match.</p>}

      {editOpen && (
        <motion.ul initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} className="mt-4 grid gap-2 rounded-3xl border border-line bg-card/75 p-3 sm:grid-cols-2" aria-label="Your answers">
          {summary.map((s) => (
            <li key={s.key}>
              <Link href={`/quiz?q=${s.key}&edit=1`} className="flex h-full flex-col rounded-2xl p-3 hover:bg-fg/10">
                <span className="text-xs text-muted">{s.title}</span>
                <span className="mt-1 line-clamp-2 text-sm font-medium">{s.text}</span>
                <span className="mt-1 text-xs font-semibold text-accent">Change</span>
              </Link>
            </li>
          ))}
        </motion.ul>
      )}

      {dealOpen && !shared && <section className="mt-4 rounded-3xl border border-line bg-card/75 p-5" aria-label="Deal breakers">
        <h2 className="text-xl font-semibold">Deal breakers</h2>
        <p className="mt-1 text-sm text-muted">Hide phones that have any of these.</p>
        <div className="mt-3 flex flex-wrap gap-2">
          {DEALBREAKERS.map((d) => {
            const on = dealbreakers.includes(d.id);
            return <button key={d.id} onClick={() => toggleDealbreaker(d.id)} aria-pressed={on} className={`rounded-full border px-4 py-2 text-sm transition ${on ? "border-warn bg-warn/15 font-semibold" : "border-line hover:bg-fg/10"}`}>{on ? "Excluding: " : ""}{d.label}</button>;
          })}
        </div>
      </section>}

      {state.status === "loading" && (
        <div className="mt-8" aria-busy="true"><StepLoader steps={["Reading your answers", "Setting what matters most", "Scoring every phone", "Writing up your shortlist"]} /></div>
      )}

      {state.status === "error" && (
        <div role="alert" className="mt-8 rounded-3xl border border-warn/50 bg-warn/10 p-8 text-center">
          <TriangleAlert className="mx-auto text-warn" />
          <p className="mt-3 font-semibold">{state.message}</p>
          <button onClick={load} className="mt-4 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Try again</button>
        </div>
      )}

      {data && (
        <div aria-busy={updating} className={`transition-opacity ${updating ? "opacity-50" : ""}`}>
          {surprise && (
            <div className="mt-8"><PhoneCard rec={surprise} highlight="Your surprise pick" note="Picked at random from phones that meet all your essentials." /></div>
          )}

          {data.empty ? (
            <div className="mt-8 rounded-3xl border border-line bg-card/75 p-10 text-center">
              <SearchX className="mx-auto text-muted" size={32} />
              <h2 className="mt-4 text-2xl font-semibold">{data.empty.reason}</h2>
              <p className="mt-2 text-muted">{data.empty.hint}</p>
              <div className={`mt-6 flex-wrap justify-center gap-3 ${shared ? "hidden" : "flex"}`}>
                <Link href="/quiz?q=budget&edit=1" className="rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-accent-fg">Change budget</Link>
                {dealbreakers.length > 0 && <button onClick={() => dealbreakers.forEach(toggleDealbreaker)} className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold">Clear deal breakers</button>}
                {(answers.features.length > 0) && !shared && <Link href="/quiz?q=features&edit=1" className="rounded-full border border-line px-5 py-2.5 text-sm font-semibold">Change must-haves</Link>}
              </div>
              {data.closest.length > 0 && (
                <div className="mt-10 space-y-4 text-left">
                  {data.closest.map((r, i) => (
                    <div key={r.phone.id}>
                      <p className="mb-2 text-sm text-warn">{r.penalties.filter((x) => x.label.startsWith("Missing")).map((x) => x.label).join(", ")}</p>
                      <CompactPhoneCard rec={r} rank={i + 1} />
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : (
            <>
              {data.understood.length > 0 && <p className="mt-8 text-sm text-muted">From {shared ? "the" : "your"} note: {data.understood.join(". ")}.</p>}
              {data.widened && <p className="mt-8 rounded-2xl bg-bg2 p-4 text-sm">Few phones fit that price range, so we included cheaper ones.</p>}
              <GlowGroup className="mt-8">
                <PhoneCard key={data.results[0].phone.id} rec={data.results[0]} rank={1} highlight={shared ? "Top match" : "Your best match"} />
                {!shared && <ShareResults answers={answers} dealbreakers={dealbreakers} top={data.results[0]} />}
                {data.saver && (
                  <p className="mt-4 rounded-2xl border border-accent/60 bg-accent/10 p-4">You could spend less. <Link href={`/phone/${data.saver.phone.id}`} className="font-semibold underline underline-offset-4">{data.saver.phone.model}</Link> costs {inr(data.saver.phone.priceInr)}, below {shared ? "the chosen" : "your"} range, and is a {data.saver.match}% match.</p>
                )}
                {data.results.length > 1 && (
                  <>
                    <h2 className="mt-12 text-3xl font-semibold">Other good options</h2>
                    <p className="mt-2 text-sm text-muted">The next {data.results.length - 1} of {data.candidates} phones that fit {shared ? "the" : "your"} budget and must-haves.</p>
                    <div className="mt-5 grid items-start gap-4">
                      {data.results.slice(1).map((r, i) => <CompactPhoneCard key={r.phone.id} rec={r} rank={i + 2} />)}
                    </div>
                  </>
                )}
              </GlowGroup>
            </>
          )}

          <section className="mt-16 rounded-3xl border border-line bg-card/75 p-5" aria-label="What we weighted">
            <h2 className="text-xl font-semibold">What mattered in your scoring</h2>
            <div className="mt-3 flex h-3 overflow-hidden rounded-full" role="img" aria-label={CATS.map((c) => `${CAT_LABEL[c]} ${Math.round(data.weights[c])}%`).join(", ")}>
              {[...CATS].sort((a, b) => data.weights[b] - data.weights[a]).map((c, i) => <div key={c} className={SEG[i]} style={{ width: `${data.weights[c]}%` }} />)}
            </div>
            <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
              {[...CATS].sort((a, b) => data.weights[b] - data.weights[a]).map((c, i) => <li key={c} className="flex items-center gap-2"><span className={`h-2.5 w-2.5 rounded-full ${SEG[i]}`} />{CAT_LABEL[c]} <span className="tabular-nums text-muted">{Math.round(data.weights[c])}%</span></li>)}
            </ul>
            
          </section>

          {data.upsell.length > 0 && (
            <section className="mt-16" aria-labelledby="upsell">
              <h2 id="upsell" className="flex items-center gap-3 text-3xl font-semibold"><TrendingUp /> What if I increase my budget?</h2>
              <p className="mt-2 text-muted">We re-ran your answers with a slightly higher limit to see if it unlocks something clearly better.</p>
              <ul className="mt-6 grid gap-4 md:grid-cols-3">
                {data.upsell.map((u) => (
                  <li key={u.extra} className={`rounded-3xl border p-5 ${u.verdict === "better" ? "border-accent/60 bg-accent/10" : "border-line bg-card/75"}`}>
                    <p className="text-sm text-muted">Spend {inr(u.extra)} more · up to {inr(u.budget)}</p>
                    <p className="mt-2 font-semibold">{u.headline}</p>
                    {u.gains.length > 0 && <p className="mt-2 text-sm text-muted">Gains: {u.gains.join(", ")}</p>}
                    {u.rec && <Link href={`/phone/${u.rec.phone.id}`} className="mt-3 inline-block text-sm font-semibold text-accent">View {u.rec.phone.model}</Link>}
                  </li>
                ))}
              </ul>
            </section>
          )}

          {data.hiddenGems.length > 0 && (
            <section className="mt-16" aria-labelledby="gems">
              <h2 id="gems" className="flex items-center gap-3 text-3xl font-semibold"><Gem /> Hidden gems</h2>
              <p className="mt-2 text-muted">Less talked-about phones that fit you as well as, or better than, the popular choices.</p>
              <div className="mt-6 space-y-5">{data.hiddenGems.map((g) => <PhoneCard key={g.phone.id} rec={g} note={g.gemNote} highlight="Hidden gem" />)}</div>
            </section>
          )}
          <p className="mt-12 rounded-2xl bg-bg2 p-4 text-xs text-muted">{data.dataNote}</p>
        </div>
      )}
    </div>
  );
}
