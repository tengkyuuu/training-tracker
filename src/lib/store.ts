"use client";

import { useEffect, useState } from "react";
import type { GoalStatus } from "./plan";
import { isIOS, isStandalone } from "./install";
import { CODE_RE, EMPTY_STATE, diff, flatten, fromState, merge, newCode, normalizeCode, observe, unflatten, type Doc } from "./sync";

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

/** Who this tracker belongs to. Every field is optional; the photo is a small data URL. */
export type Profile = { name?: string; role?: string; team?: string; location?: string; about?: string; photo?: string };

export type State = {
  /** courses and assessments ticked off, by plan item id */
  courses: Record<string, boolean>;
  /** ticks from the earlier day-by-day plan. Still read (see itemDone), no longer written */
  checks: Record<string, Partial<Record<Part, boolean>>>;
  notes: Record<string, string>;
  goals: Record<string, GoalStatus>;
  problems: Problem[];
  mocks: Record<string, Mock>;
  profile: Profile;
};

export type Progress = Omit<State, "profile" | "courses"> & Partial<Pick<State, "profile" | "courses">>;

/** v1: the plain state (still written, so an older build can read it). v2: the sync doc. */
const KEY = "training-tracker:v1";
const DOC_KEY = "training-tracker:doc:v2";
const SYNC_KEY = "training-tracker:sync";
/** "1" once you've chosen to stop syncing here, so it never turns itself back on. */
const OFF_KEY = "training-tracker:sync-off";
/** The code an installed iPhone app was launched with. It's in every launch, so act on it once. */
const LAUNCH_KEY = "training-tracker:launch-code";

export type SyncStatus = "off" | "syncing" | "synced" | "offline" | "error" | "unavailable";
export type Sync = {
  code: string | null;
  status: SyncStatus;
  lastSynced: number | null;
  /** You turned sync off on this device. */
  off: boolean;
  /** A code from a sync link, waiting for your yes because this device already has progress. */
  pending: string | null;
  /** An installed iPhone app opened without a code: ask for one before starting a separate copy. */
  choose: boolean;
  /** Start syncing this device under a code (a new one, or one from another device). */
  connect: (code: string) => void;
  disconnect: () => void;
  dismiss: () => void;
  startNew: () => void;
  /** Make sure there is a code to share, unless you turned sync off. */
  ensure: () => void;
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

type SyncInfo = Pick<Sync, "code" | "status" | "lastSynced" | "off" | "pending" | "choose">;
const NO_SYNC: SyncInfo = { code: null, status: "off", lastSynced: null, off: false, pending: null, choose: false };

/** Read ?sync= from the address and take it out, so it isn't left in the address bar or history. */
function takeSyncParam() {
  const url = new URL(window.location.href);
  const raw = url.searchParams.get("sync");
  if (raw === null) return null;
  url.searchParams.delete("sync");
  window.history.replaceState(null, "", url.pathname + url.search + url.hash);
  const code = normalizeCode(raw);
  return CODE_RE.test(code) ? code : null;
}

/**
 * The store lives outside React: it owns the doc, saves it, and runs the sync loop.
 * React only receives the derived state and sync status through the two callbacks.
 */
function createEngine(onState: (s: State) => void, onSync: (info: SyncInfo) => void) {
  let doc: Doc = {};
  let info: SyncInfo = NO_SYNC;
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

  const hasProgress = () => Object.values(doc).some((e) => e.v !== null);

  function connect(code: string) {
    localStorage.setItem(SYNC_KEY, code);
    localStorage.removeItem(OFF_KEY);
    setInfo({ code, status: "syncing", off: false, pending: null, choose: false });
    void syncNow();
  }

  /** Sync starts by itself, except when you turned it off or a question about codes is open. */
  function ensure() {
    if (!info.code && !info.off && !info.pending && !info.choose) connect(newCode());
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
      // keep the browser from clearing progress when the device runs low on space
      void navigator.storage?.persist?.().catch(() => {});

      const code = localStorage.getItem(SYNC_KEY);
      const off = localStorage.getItem(OFF_KEY) === "1";
      const app = isStandalone();
      let incoming = takeSyncParam();
      if (incoming && app) {
        if (localStorage.getItem(LAUNCH_KEY) === incoming) incoming = null;
        else localStorage.setItem(LAUNCH_KEY, incoming);
      }
      if (incoming === code) incoming = null;

      if (incoming && !code && !off && !hasProgress()) return connect(incoming); // nothing here to lose
      setInfo({
        code,
        off,
        status: code ? "syncing" : "off",
        pending: incoming ?? info.pending,
        choose: !code && !off && !incoming && app && isIOS(),
      });
      if (code) void syncNow();
      else if (hasProgress()) ensure();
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
        else if (e.key === SYNC_KEY) {
          // turned on, switched or turned off in another tab
          setInfo({ code: e.newValue, status: e.newValue ? "syncing" : "off", off: !e.newValue, pending: null, choose: false });
          if (e.newValue) void syncNow();
        }
      };
      const iv = setInterval(() => document.visibilityState === "visible" && void syncNow(), 15_000);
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
      ensure();
      schedule();
    },

    connect,
    ensure,
    startNew: () => connect(newCode()),

    /** "Not now" on a sync link: keep this device's own copy. */
    dismiss() {
      setInfo({ pending: null });
      if (hasProgress()) ensure();
    },

    disconnect() {
      localStorage.setItem(OFF_KEY, "1");
      localStorage.removeItem(SYNC_KEY);
      setInfo({ ...NO_SYNC, off: true });
    },

    syncNow,
  };
}

export function useStore() {
  const [state, setState] = useState<State>(EMPTY_STATE);
  const [ready, setReady] = useState(false);
  const [info, setInfo] = useState<SyncInfo>(NO_SYNC);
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
    dismiss: engine.dismiss,
    startNew: engine.startNew,
    ensure: engine.ensure,
    now: () => void engine.syncNow(),
  };
  // a backup from before profiles existed (or an erase) leaves the profile alone
  const replace = (s: Progress) => engine.update((prev) => ({ ...EMPTY_STATE, profile: prev.profile, ...s }));

  return { state, ready, update: engine.update, replace, sync };
}

/* ---------- dates (server-safe, in ./dates) ---------- */

export { todayKey, daysBetween, fmt } from "./dates";
