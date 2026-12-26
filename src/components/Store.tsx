"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { MotionConfig } from "framer-motion";
import type { Answers, DealbreakerId } from "@/lib/types";
import { emptyAnswers } from "@/lib/types";

interface StoreShape {
  ready: boolean;
  answers: Answers;
  setAnswers: (patch: Partial<Answers>) => void;
  resetAnswers: () => void;
  dealbreakers: DealbreakerId[];
  toggleDealbreaker: (id: DealbreakerId) => void;
  compare: string[];
  toggleCompare: (id: string) => boolean; // false if the tray is full
  clearCompare: () => void;
  setCompare: (ids: string[]) => void;
  notice: string | null; // short message shown above the compare dock
  theme: "dark" | "light";
  toggleTheme: () => void;
}
const Ctx = createContext<StoreShape | null>(null);
const KEY = "pmp:v1";
export const MAX_COMPARE = 4;

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [answers, setA] = useState<Answers>(emptyAnswers());
  const [dealbreakers, setDb] = useState<DealbreakerId[]>([]);
  const [compare, setCompareIds] = useState<string[]>([]);
  const [notice, setNotice] = useState<string | null>(null);
  const noticeTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const selected = useRef<string[]>([]);
  selected.current = compare;
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  useEffect(() => {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const s = JSON.parse(raw);
        if (s.answers) setA({ ...emptyAnswers(), ...s.answers });
        if (Array.isArray(s.dealbreakers)) setDb(s.dealbreakers);
        if (Array.isArray(s.compare)) setCompareIds(s.compare.slice(0, MAX_COMPARE));
      }
      const t = localStorage.getItem("pmp:theme");
      setTheme(t === "light" ? "light" : "dark");
    } catch { /* private mode etc. */ }
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ answers, dealbreakers, compare })); } catch { /* ignore */ }
  }, [ready, answers, dealbreakers, compare]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem("pmp:theme", theme); } catch { /* ignore */ }
  }, [theme]);

  const setAnswers = useCallback((patch: Partial<Answers>) => setA((a) => ({ ...a, ...patch })), []);
  const resetAnswers = useCallback(() => { setA(emptyAnswers()); setDb([]); }, []);
  const toggleDealbreaker = useCallback((id: DealbreakerId) => setDb((d) => (d.includes(id) ? d.filter((x) => x !== id) : [...d, id])), []);
  const toggleCompare = useCallback((id: string) => {
    const c = selected.current;
    if (!c.includes(id) && c.length >= MAX_COMPARE) {
      clearTimeout(noticeTimer.current);
      setNotice("You can compare four phones. Remove one to add another.");
      noticeTimer.current = setTimeout(() => setNotice(null), 3500);
      return false;
    }
    selected.current = c.includes(id) ? c.filter((x) => x !== id) : [...c, id];
    setCompareIds(selected.current);
    return true;
  }, []);
  const clearCompare = useCallback(() => setCompareIds([]), []);
  const setCompare = useCallback((ids: string[]) => setCompareIds(Array.from(new Set(ids)).slice(0, MAX_COMPARE)), []);
  const toggleTheme = useCallback(() => setTheme((t) => (t === "dark" ? "light" : "dark")), []);

  const value = useMemo(() => ({ ready, answers, setAnswers, resetAnswers, dealbreakers, toggleDealbreaker, compare, toggleCompare, clearCompare, setCompare, notice, theme, toggleTheme }),
    [ready, answers, setAnswers, resetAnswers, dealbreakers, toggleDealbreaker, compare, toggleCompare, clearCompare, setCompare, notice, theme, toggleTheme]);
  return <Ctx.Provider value={value}><MotionConfig reducedMotion="user">{children}</MotionConfig></Ctx.Provider>;
}

export function useStore(): StoreShape {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore must be used inside StoreProvider");
  return c;
}
