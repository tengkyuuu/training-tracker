"use client";

import { useEffect, useRef, useState } from "react";
import { PHASES, type Phase } from "@/lib/plan";
import { todayKey, useStore, type Part, type Problem, type State } from "@/lib/store";
import { EASE, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import { Kbd } from "./ui";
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

function Icon({ children, bold }: { children: React.ReactNode; bold?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="22"
      height="22"
      fill="none"
      stroke="currentColor"
      strokeWidth={bold ? 2.3 : 1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden
    >
      {children}
    </svg>
  );
}

function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-[17px] font-extrabold tracking-[-0.02em]">
      <svg viewBox="0 0 28 28" width="26" height="26" aria-hidden>
        <rect x="1" y="11" width="26" height="6" rx="3" fill={PHASES[0].color} />
        <rect x="15" y="11" width="12" height="6" rx="3" fill={PHASES[2].color} />
        <circle cx="14" cy="14" r="6.5" fill="var(--panel)" stroke="var(--ink)" strokeWidth="3.5" />
      </svg>
      Training Line
    </span>
  );
}

export default function App() {
  const { state, ready, update, replace } = useStore();
  const [tab, setTab] = useState<Tab>("today");
  const [today, setToday] = useState("");
  const [menu, setMenu] = useState(false);
  const [jump, setJump] = useState<Phase | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const main = useRef<HTMLElement>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayKey());
    const saved = sessionStorage.getItem("tab") as Tab | null;
    if (saved) setTab(saved);
  }, []);

  useGSAP(
    () => {
      if (!main.current || reducedMotion()) return;
      // a quick, quiet settle: views cross in place rather than flying in
      gsap.fromTo(
        main.current.children[0] ?? [],
        { opacity: 0, y: 6 },
        { opacity: 1, y: 0, duration: 0.32, ease: "power2.out", clearProps: "opacity,transform" },
      );
    },
    { dependencies: [tab, ready, today], scope: main },
  );

  const go = (t: Tab) => {
    if (t !== "plan") {
      setJump(null);
      setOpenDay(null);
    }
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
  const setResult = (id: string, r: Problem["result"]) =>
    update((s) => ({ ...s, problems: s.problems.map((p) => (p.id === id ? { ...p, result: r } : p)) }));

  // laptop shortcuts: 1 to 4 switch sections
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || menu) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) go(TABS[n - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!ready || !today) return <div className="min-h-dvh" />;

  const idx = TABS.findIndex((t) => t.id === tab);

  return (
    <div className="mx-auto min-h-dvh max-w-[1180px] lg:grid lg:grid-cols-[232px_minmax(0,1fr)] lg:gap-10 lg:px-8">
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col py-8 lg:flex">
        <div className="px-3">
          <Logo />
        </div>
        <nav aria-label="Sections" className="group/nav relative mt-8 flex flex-col gap-1">
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-11 rounded-[12px] bg-panel shadow-[var(--shadow)] transition-transform duration-500 ease-out-expo"
            style={{ transform: `translateY(${idx * 48}px)` }}
          />
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={on ? "page" : undefined}
                className={`relative flex h-11 items-center gap-3 rounded-[12px] px-3 text-[15px] font-bold transition-colors ${
                  on ? "text-ink" : "text-soft hover:text-ink"
                }`}
              >
                <Icon bold={on}>{t.icon}</Icon>
                {t.label}
                <span className="ml-auto opacity-0 transition-opacity group-hover/nav:opacity-100">
                  <Kbd>{TABS.indexOf(t) + 1}</Kbd>
                </span>
              </button>
            );
          })}
        </nav>
        <button
          onClick={() => setMenu(true)}
          className="mt-auto flex items-center gap-3 rounded-[12px] px-3 py-2.5 text-left text-[15px] font-bold text-soft transition-colors hover:bg-panel hover:text-ink"
        >
          <Icon>
            <path d="M12 3v12M7 10l5 5 5-5M4 19h16" />
          </Icon>
          Backup
        </button>
      </aside>

      <div className="px-4 pb-36 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:px-0 lg:pb-16 lg:pt-10">
        {/* mobile header */}
        <div className="flex items-center justify-between px-1 pb-5 lg:hidden">
          <Logo />
          <button
            onClick={() => setMenu(true)}
            className="rounded-full px-3.5 py-1.5 text-sm font-bold text-soft transition-colors hover:bg-panel hover:text-ink"
          >
            Backup
          </button>
        </div>

        <main ref={main}>
          <div key={tab}>
            {tab === "today" && (
              <Today
                state={state}
                today={today}
                toggle={toggle}
                setNote={setNote}
                goPlan={() => go("plan")}
                goPhase={(ph) => {
                  go("plan");
                  setJump(ph);
                }}
                goDay={(date) => {
                  go("plan");
                  setOpenDay(date);
                }}
                goProblems={() => go("problems")}
                markSolved={(id) => setResult(id, "Solved")}
              />
            )}
            {tab === "plan" && <Plan state={state} today={today} toggle={toggle} setNote={setNote} jump={jump} openDay={openDay} />}
            {tab === "goals" && (
              <Goals state={state} today={today} setGoal={(id, g) => update((s) => ({ ...s, goals: { ...s.goals, [id]: g } }))} />
            )}
            {tab === "problems" && (
              <Problems
                state={state}
                today={today}
                add={(p) => update((s) => ({ ...s, problems: [...s.problems, p] }))}
                remove={(id) => update((s) => ({ ...s, problems: s.problems.filter((p) => p.id !== id) }))}
                setResult={setResult}
              />
            )}
          </div>
        </main>
      </div>

      {/* mobile tab bar */}
      <nav
        aria-label="Sections"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-[24px] bg-panel/85 p-1.5 shadow-[var(--shadow-lift)] backdrop-blur-xl lg:hidden"
      >
        <div className="relative flex">
          <span
            aria-hidden
            className="absolute inset-y-0 left-0 w-1/4 rounded-[18px] bg-well transition-transform duration-500 ease-out-expo"
            style={{ transform: `translateX(${idx * 100}%)` }}
          />
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={on ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-bold transition-colors ${
                  on ? "text-ink" : "text-soft"
                }`}
              >
                <Icon bold={on}>{t.icon}</Icon>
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
  const root = useRef<HTMLDivElement>(null);
  const [msg, setMsg] = useState("");

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.3 });
      gsap.from(".panel", { y: 40, opacity: 0, scale: 0.98, duration: 0.5, ease: EASE });
    },
    { scope: root },
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>("button")?.focus();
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
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="backup-title"
        className="panel relative m-3 w-full max-w-md rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="backup-title" className="text-[22px] font-extrabold tracking-[-0.02em]">
          Back up your progress
        </h2>
        <p className="mt-1.5 text-[15px] leading-snug text-soft">
          Your checkmarks live in this browser only. Download a backup now and then, and restore it to move to another
          phone or laptop.
        </p>
        <div className="mt-5 space-y-2">
          <button
            onClick={download}
            className="w-full rounded-[14px] bg-ink py-3.5 font-bold text-paper transition-transform active:scale-[0.98]"
          >
            Download backup
          </button>
          <button
            onClick={() => fileRef.current?.click()}
            className="w-full rounded-[14px] bg-well py-3.5 font-bold transition-transform active:scale-[0.98]"
          >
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
            className="w-full py-3 text-sm font-bold text-danger"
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
