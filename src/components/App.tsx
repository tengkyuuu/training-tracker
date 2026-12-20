"use client";

import { useEffect, useRef, useState } from "react";
import { todayKey, useStore, type Part, type State } from "@/lib/store";
import Today from "./Today";
import Plan from "./Plan";
import Goals from "./Goals";
import Problems from "./Problems";

type Tab = "today" | "plan" | "goals" | "problems";

const TABS: { id: Tab; label: string; icon: React.ReactNode }[] = [
  { id: "today", label: "Today", icon: <><circle cx="12" cy="12" r="4" /><path d="M2 12h6M16 12h6" /></> },
  { id: "plan", label: "Line", icon: <><path d="M6 3v18" /><circle cx="6" cy="6" r="2.2" /><circle cx="6" cy="18" r="2.2" /><path d="M12 6h8M12 18h8M12 12h5" /></> },
  { id: "goals", label: "Milestones", icon: <path d="M5 21V4M5 4h11l-2 4 2 4H5" /> },
  { id: "problems", label: "Problems", icon: <path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" /> },
];

export default function App() {
  const { state, ready, update, replace } = useStore();
  const [tab, setTab] = useState<Tab>("today");
  const [today, setToday] = useState("");
  const [menu, setMenu] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayKey());
    const saved = sessionStorage.getItem("tab") as Tab | null;
    if (saved) setTab(saved);
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    sessionStorage.setItem("tab", t);
    if (t !== "plan") window.scrollTo({ top: 0 });
  };

  const toggle = (date: string, part: Part) =>
    update((s) => ({
      ...s,
      checks: { ...s.checks, [date]: { ...s.checks[date], [part]: !s.checks[date]?.[part] } },
    }));
  const setNote = (date: string, v: string) => update((s) => ({ ...s, notes: { ...s.notes, [date]: v } }));

  if (!ready || !today) return <div className="min-h-dvh" />;

  return (
    <div className="mx-auto min-h-dvh max-w-xl px-4 pb-32 pt-[max(0.75rem,env(safe-area-inset-top))]">
      <div className="flex items-center justify-between px-1 pb-3">
        <span className="flex items-center gap-2 text-[15px] font-extrabold tracking-[-0.01em]">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden>
            <rect x="2" y="10" width="20" height="4" rx="2" fill="#e8710a" />
            <circle cx="12" cy="12" r="5" fill="var(--panel)" stroke="var(--ink)" strokeWidth="3" />
          </svg>
          Training Line
        </span>
        <button
          onClick={() => setMenu(true)}
          className="rounded-full px-3 py-1.5 text-sm font-semibold text-soft hover:bg-panel"
        >
          Backup
        </button>
      </div>

      <main>
        {tab === "today" && <Today state={state} today={today} toggle={toggle} setNote={setNote} goPlan={() => go("plan")} />}
        {tab === "plan" && <Plan state={state} today={today} toggle={toggle} setNote={setNote} />}
        {tab === "goals" && (
          <Goals state={state} today={today} setGoal={(id, g) => update((s) => ({ ...s, goals: { ...s.goals, [id]: g } }))} />
        )}
        {tab === "problems" && (
          <Problems
            state={state}
            today={today}
            add={(p) => update((s) => ({ ...s, problems: [...s.problems, p] }))}
            remove={(id) => update((s) => ({ ...s, problems: s.problems.filter((p) => p.id !== id) }))}
            setResult={(id, r) =>
              update((s) => ({ ...s, problems: s.problems.map((p) => (p.id === id ? { ...p, result: r } : p)) }))
            }
          />
        )}
      </main>

      <nav
        aria-label="Sections"
        className="fixed inset-x-0 bottom-0 z-20 border-t border-rule bg-panel/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl"
      >
        <div className="mx-auto flex max-w-xl">
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={on ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-1 pb-2.5 pt-3 text-[12px] font-semibold ${
                  on ? "text-ink" : "text-soft"
                }`}
              >
                {on && <span className="absolute inset-x-6 top-0 h-[3px] rounded-b-full bg-ink" />}
                <svg
                  viewBox="0 0 24 24"
                  width="22"
                  height="22"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth={on ? 2.3 : 1.8}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden
                >
                  {t.icon}
                </svg>
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      {menu && <Backup state={state} replace={replace} close={() => setMenu(false)} />}
    </div>
  );
}

function Backup({ state, replace, close }: { state: State; replace: (s: State) => void; close: () => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  function download() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `training-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    setMsg("Backup downloaded.");
  }

  async function restore(f: File) {
    try {
      const data = JSON.parse(await f.text());
      if (typeof data !== "object" || !data || !("checks" in data)) throw new Error();
      replace(data);
      setMsg("Backup restored.");
    } catch {
      setMsg("That file isn't a Training Line backup. Pick the .json file you downloaded.");
    }
  }

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-[#14213d]/40 sm:items-center" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        className="w-full max-w-md rounded-t-[24px] bg-panel p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-[24px]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="backup-title" className="text-xl font-extrabold">
          Back up your progress
        </h2>
        <p className="mt-1 text-[15px] leading-snug text-soft">
          Your checkmarks live in this browser only. Download a backup now and then, and restore it to move to another
          phone or laptop.
        </p>
        <div className="mt-4 space-y-2">
          <button onClick={download} className="w-full rounded-[10px] bg-ink py-3 font-bold text-paper">
            Download backup
          </button>
          <button onClick={() => fileRef.current?.click()} className="w-full rounded-[10px] bg-well py-3 font-bold">
            Restore backup
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/json"
            hidden
            onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])}
          />
          <button
            onClick={() => {
              if (confirm("Erase all progress in this browser? Download a backup first if you might want it.")) {
                replace({ checks: {}, notes: {}, goals: {}, problems: [] });
                setMsg("Progress erased.");
              }
            }}
            className="w-full py-3 text-sm font-semibold text-[#c2332f]"
          >
            Erase all progress
          </button>
        </div>
        {msg && (
          <p role="status" className="mt-1 text-center text-sm text-soft">
            {msg}
          </p>
        )}
      </div>
    </div>
  );
}
