"use client";

import { useEffect, useState } from "react";
import type { GoalStatus } from "./plan";
import { EMPTY_STATE, diff, flatten, fromState, merge, observe, unflatten, type Doc } from "./sync";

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

export type MockResult = "Solved" | "Partial" | "Not yet";
export type MockTask = {
  name: string;
  lesson: number;
  /** ms after the start when you marked it done */
  doneAt: number | null;
  result: MockResult | null;
  /** the percentage Codility reported, if you entered it */
  score: number | null;
  learned: string;
};
/** A timed mock. Unsaved means it is running or waiting for its review. */
export type Mock = {
  id: string;
  date: string;
  limit: number;
  startedAt: number;
  endedAt: number | null;
  tasks: MockTask[];
  saved: boolean;
};

export type State = {
  checks: Record<string, Partial<Record<Part, boolean>>>;
  notes: Record<string, string>;
  goals: Record<string, GoalStatus>;
  problems: Problem[];
  mocks: Record<string, Mock>;
};

/** v1: the plain state (still written, so an older build can read it). v2: the sync doc. */
const KEY = "training-tracker:v1";
const DOC_KEY = "training-tracker:doc:v2";
const SYNC_KEY = "training-tracker:sync";

export type SyncStatus = "off" | "syncing" | "synced" | "offline" | "error" | "unavailable";
export type Sync = {
  code: string | null;
  status: SyncStatus;
  lastSynced: number | null;
  /** Start syncing this device under a code (a new one, or one from another device). */
  connect: (code: string) => void;
  disconnect: () => void;
  now: () => void;
};

function loadDoc(): Doc {
  try {
    const raw = localStorage.getItem(DOC_KEY);
    if (raw) return JSON.parse(raw);
    const old = localStorage.getItem(KEY);
    if (old) return fromState({ ...EMPTY_STATE, ...JSON.parse(old) });
  } catch {}
  return {};
}

type SyncInfo = { code: string | null; status: SyncStatus; lastSynced: number | null };

/**
 * The store lives outside React: it owns the doc, saves it, and runs the sync loop.
 * React only receives the derived state and sync status through the two callbacks.
 */
function createEngine(onState: (s: State) => void, onSync: (info: SyncInfo) => void) {
  let doc: Doc = {};
  let info: SyncInfo = { code: null, status: "off", lastSynced: null };
  let inflight = false;
  let again = false;
  let dirty = false;
  let timer: ReturnType<typeof setTimeout> | null = null;

  const setInfo = (patch: Partial<SyncInfo>) => {
    info = { ...info, ...patch };
    onSync(info);
  };
  const persist = () => {
    try {
      localStorage.setItem(DOC_KEY, JSON.stringify(doc));
      localStorage.setItem(KEY, JSON.stringify(unflatten(doc)));
    } catch {}
  };
  const absorb = (incoming: Doc) => {
    observe(incoming);
    const { doc: merged, changed } = merge(doc, incoming);
    if (changed) {
      doc = merged;
      onState(unflatten(doc));
    }
    return changed;
  };

  async function syncNow(): Promise<void> {
    const c = info.code;
    if (!c) return;
    if (inflight) {
      again = true;
      return;
    }
    inflight = true;
    dirty = false;
    setInfo({ status: "syncing" });
    try {
      const res = await fetch(`/api/sync/${c}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ entries: doc }),
        cache: "no-store",
      });
      if (res.status === 503) return setInfo({ status: "unavailable" });
      if (!res.ok) throw new Error(String(res.status));
      const { entries } = (await res.json()) as { entries: Doc };
      if (info.code !== c) return; // disconnected while in flight
      // edits made during the request are newer, so the merge keeps them
      if (absorb(entries)) persist();
      setInfo({ status: "synced", lastSynced: Date.now() });
    } catch {
      dirty = true;
      setInfo({ status: navigator.onLine ? "error" : "offline" });
    } finally {
      inflight = false;
      if (again) {
        again = false;
        void syncNow();
      }
    }
  }

  function schedule() {
    dirty = true;
    if (!info.code) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => void syncNow(), 1200);
  }

  return {
    load() {
      doc = loadDoc();
      observe(doc);
      onState(unflatten(doc));
      const code = localStorage.getItem(SYNC_KEY);
      setInfo({ code, status: code ? "syncing" : "off" });
      if (code) void syncNow();
    },

    /** Listeners that keep devices and tabs in step. Returns a cleanup. */
    attach() {
      const onVisible = () => {
        if (!info.code) return;
        if (document.visibilityState === "visible") void syncNow();
        else if (dirty) {
          const body = JSON.stringify({ entries: doc });
          navigator.sendBeacon?.(`/api/sync/${info.code}`, new Blob([body], { type: "application/json" }));
        }
      };
      const onOnline = () => void syncNow();
      const onStorage = (e: StorageEvent) => {
        if (e.key === DOC_KEY && e.newValue) absorb(JSON.parse(e.newValue) as Doc);
        else if (e.key === SYNC_KEY) setInfo({ code: e.newValue, status: e.newValue ? info.status : "off" });
      };
      const iv = setInterval(() => document.visibilityState === "visible" && void syncNow(), 30_000);
      document.addEventListener("visibilitychange", onVisible);
      window.addEventListener("online", onOnline);
      window.addEventListener("storage", onStorage);
      return () => {
        clearInterval(iv);
        if (timer) clearTimeout(timer);
        document.removeEventListener("visibilitychange", onVisible);
        window.removeEventListener("online", onOnline);
        window.removeEventListener("storage", onStorage);
      };
    },

    update(fn: (s: State) => State) {
      const prev = unflatten(doc);
      const changes = diff(flatten(prev), flatten(fn(prev)));
      if (!Object.keys(changes).length) return;
      doc = { ...doc, ...changes };
      persist();
      onState(unflatten(doc));
      schedule();
    },

    connect(code: string) {
      localStorage.setItem(SYNC_KEY, code);
      setInfo({ code, status: "syncing" });
      void syncNow();
    },

    disconnect() {
      localStorage.removeItem(SYNC_KEY);
      setInfo({ code: null, status: "off", lastSynced: null });
    },

    syncNow,
  };
}

export function useStore() {
  const [state, setState] = useState<State>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState<SyncInfo>({ code: null, status: "off", lastSynced: null });
  const [engine] = useState(() => createEngine(setState, setInfo));

  useEffect(() => {
    engine.load();
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setReady(true);
    return engine.attach();
  }, [engine]);

  const sync: Sync = {
    ...info,
    connect: engine.connect,
    disconnect: engine.disconnect,
    now: () => void engine.syncNow(),
  };
  const replace = (s: State) => engine.update(() => ({ ...EMPTY_STATE, ...s }));

  return { state, ready, update: engine.update, replace, sync };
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
