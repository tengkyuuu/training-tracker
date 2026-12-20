"use client";

import { useCallback, useEffect, useState } from "react";
import type { GoalStatus } from "./plan";

export type Part = "course" | "stretch" | "practice";
export type Platform = "Codility" | "LeetCode" | "CodingBat";
export type Result = "Solved" | "With help" | "Not yet";

export type Problem = {
  id: string;
  date: string;
  name: string;
  platform: Platform;
  topic: string;
  minutes: number | null;
  result: Result;
  learned: string;
};

export type State = {
  checks: Record<string, Partial<Record<Part, boolean>>>;
  notes: Record<string, string>;
  goals: Record<string, GoalStatus>;
  problems: Problem[];
};

const KEY = "training-tracker:v1";
const EMPTY: State = { checks: {}, notes: {}, goals: {}, problems: [] };

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return EMPTY;
    return { ...EMPTY, ...JSON.parse(raw) };
  } catch {
    return EMPTY;
  }
}

export function useStore() {
  const [state, setState] = useState<State>(EMPTY);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setState(load());
    setReady(true);
  }, []);

  const update = useCallback((fn: (s: State) => State) => {
    setState((prev) => {
      const next = fn(prev);
      try {
        localStorage.setItem(KEY, JSON.stringify(next));
      } catch {}
      return next;
    });
  }, []);

  const replace = useCallback(
    (s: State) => update(() => ({ ...EMPTY, ...s })),
    [update],
  );

  return { state, ready, update, replace };
}

/* ---------- dates ---------- */

export function todayKey(): string {
  if (typeof window !== "undefined") {
    const q = new URLSearchParams(window.location.search).get("date");
    if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) return q;
  }
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${m}-${day}`;
}

const toDate = (k: string) => new Date(k + "T00:00:00");

export function daysBetween(a: string, b: string) {
  return Math.round((toDate(b).getTime() - toDate(a).getTime()) / 86400000);
}

export function fmt(k: string, opts: Intl.DateTimeFormatOptions) {
  return toDate(k).toLocaleDateString("en-US", opts);
}
