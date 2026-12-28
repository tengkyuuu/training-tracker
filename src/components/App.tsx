"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DAYS, type Phase } from "@/lib/plan";
import { todayKey, useStore, type Mock, type Part, type Problem } from "@/lib/store";
import { activeMock, isMockText, taskMinutes, topicOf, type Pick } from "@/lib/mock";
import { MockCard, MockRunner, MockSetup } from "./Mock";
import { isIOS, isStandalone } from "@/lib/install";
import { ConnectPrompt, InstallCard, InstallLink, InstallSheet } from "./Install";
import { AssignmentCard } from "./Assignment";
import { toggleTask } from "@/lib/assignment";
import { Avatar, ProfileSheet, ThemeButton } from "./Profile";
import { syncTheme } from "@/lib/theme";
import { JoinPrompt, SyncButton, SyncSheet } from "./SyncSheet";
import { WeekReview } from "./WeekReview";
import { gsap, reducedMotion, useGSAP, markDrawn } from "@/lib/motion";
import { Kbd, Mark } from "./ui";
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

function Logo({ small }: { small?: boolean }) {
  return (
    <span className="flex min-w-0 items-center gap-2.5">
      <Mark size={38} />
      <span className={small ? "sr-only" : "whitespace-nowrap leading-tight max-[359px]:sr-only"}>
        <span className="block text-head font-bold tracking-[-0.03em]">Training Line</span>
        <span className="hidden text-tiny font-medium text-soft sm:block">BED Java + FED React</span>
      </span>
    </span>
  );
}

/** Whether the laptop sidebar is folded to icons. Saved per device. */
const NAV_KEY = "training-tracker:nav-collapsed";

export default function App() {
  const { state, ready, update, replace, sync } = useStore();
  const [tab, setTab] = useState<Tab>("today");
  const [today, setToday] = useState("");
  const [menu, setMenu] = useState(false);
  const [jump, setJump] = useState<Phase | null>(null);
  const [openDay, setOpenDay] = useState<string | null>(null);
  const [mockSetup, setMockSetup] = useState(false);
  const [mockOpen, setMockOpen] = useState(true);
  const [review, setReview] = useState(false);
  const [profile, setProfile] = useState(false);
  const [install, setInstall] = useState(false);
  const [folded, setFolded] = useState(false);
  const main = useRef<HTMLElement>(null);

  // an app left open overnight moves on to the new day
  useEffect(() => {
    const check = () => setToday(todayKey());
    const timer = setInterval(check, 60_000);
    document.addEventListener("visibilitychange", check);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", check);
    };
  }, []);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setToday(todayKey());
    syncTheme();
    setFolded(localStorage.getItem(NAV_KEY) === "1");
    const saved = sessionStorage.getItem("tab") as Tab | null;
    if (saved) setTab(saved);

    // opened from the "Get the phone app" QR code
    const url = new URL(window.location.href);
    if (url.searchParams.has("install")) {
      url.searchParams.delete("install");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      if (!isStandalone()) setInstall(true);
    }

    // opened from the Sunday reminder
    if (url.searchParams.has("review")) {
      url.searchParams.delete("review");
      window.history.replaceState(null, "", url.pathname + url.search + url.hash);
      setTab("today");
      setReview(true);
    }

    // offline support and installability (production only, so dev hot reload stays simple)
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/", updateViaCache: "none" }).catch(() => {});
    }
  }, []);

  // on iPhone the installed app starts from the manifest's address, so that address carries the code
  useEffect(() => {
    if (!sync.code || !isIOS() || isStandalone()) return;
    document.querySelector<HTMLLinkElement>('link[rel="manifest"]')?.setAttribute("href", `/api/manifest/${sync.code}`);
  }, [sync.code]);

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

  useEffect(() => {
    if (ready && today) markDrawn();
  }, [ready, today]);

  const go = (t: Tab) => {
    if (t !== "plan") {
      setJump(null);
      setOpenDay(null);
    }
    setTab(t);
    sessionStorage.setItem("tab", t);
    if (t !== "plan") window.scrollTo({ top: 0 });
  };

  const fold = () => {
    localStorage.setItem(NAV_KEY, folded ? "0" : "1");
    setFolded(!folded);
  };

  const toggle = (date: string, part: Part) =>
    update((s) => ({
      ...s,
      checks: { ...s.checks, [date]: { ...s.checks[date], [part]: !s.checks[date]?.[part] } },
    }));
  const setNote = (date: string, v: string) => update((s) => ({ ...s, notes: { ...s.notes, [date]: v } }));
  const setResult = (id: string, r: Problem["result"]) =>
    update((s) => ({ ...s, problems: s.problems.map((p) => (p.id === id ? { ...p, result: r } : p)) }));

  /* ---------- timed mocks ---------- */
  const active = activeMock(state);
  const openMock = () => (active ? setMockOpen(true) : setMockSetup(true));
  const startMock = (tasks: Pick[], minutes: number) => {
    const id = crypto.randomUUID();
    const m: Mock = {
      id,
      date: today,
      limit: minutes,
      startedAt: Date.now(),
      endedAt: null,
      saved: false,
      tasks: tasks.map((t) => ({ name: t.name, lesson: t.lesson, doneAt: null, result: null, score: null, learned: "" })),
    };
    update((s) => ({ ...s, mocks: { ...s.mocks, [id]: m } }));
    setMockSetup(false);
    setMockOpen(true);
  };
  const changeMock = useCallback((m: Mock) => update((s) => ({ ...s, mocks: { ...s.mocks, [m.id]: m } })), [update]);
  const discardMock = (id: string) =>
    update((s) => {
      const mocks = { ...s.mocks };
      delete mocks[id];
      return { ...s, mocks };
    });
  /** Save a reviewed mock: each task joins the problem log, and the plan's mock task gets ticked. */
  const saveMock = (m: Mock) =>
    update((s) => {
      const mins = taskMinutes(m);
      const problems: Problem[] = m.tasks.map((t, i) => ({
        id: crypto.randomUUID(),
        date: m.date,
        name: t.name,
        platform: "Codility",
        topic: topicOf(t.lesson),
        minutes: mins[i],
        result: t.result === "Solved" ? "Solved" : "Not yet",
        learned: [`Timed mock${t.score !== null ? `, ${t.score}%` : ""}`, t.learned.trim()].filter(Boolean).join(". "),
      }));
      const day = DAYS.find((d) => d.date === m.date);
      const checks = { ...s.checks };
      if (day)
        for (const part of ["course", "stretch", "practice"] as Part[])
          if (isMockText(day[part])) checks[m.date] = { ...checks[m.date], [part]: true };
      return { ...s, checks, problems: [...s.problems, ...problems], mocks: { ...s.mocks, [m.id]: { ...m, saved: true } } };
    });

  // laptop shortcuts: 1 to 4 switch sections, [ folds the sidebar
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || menu || profile || install || mockSetup || (active && mockOpen)) return;
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable]")) return;
      if (e.key === "[") return fold();
      const n = Number(e.key);
      if (n >= 1 && n <= TABS.length) go(TABS[n - 1].id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (!ready || !today) return <div className="min-h-dvh" />;

  const idx = TABS.findIndex((t) => t.id === tab);

  return (
    <div
      className={`mx-auto min-h-dvh max-w-[1180px] transition-[grid-template-columns] duration-300 ease-out-expo lg:grid lg:gap-10 lg:px-8 ${
        folded ? "lg:grid-cols-[56px_minmax(0,1fr)]" : "lg:grid-cols-[232px_minmax(0,1fr)]"
      }`}
    >
      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-dvh flex-col py-8 lg:flex">
        <div className={`flex ${folded ? "flex-col items-center gap-4" : "items-center justify-between pl-2"}`}>
          <Logo small={folded} />
          <button
            onClick={fold}
            aria-expanded={!folded}
            aria-label={folded ? "Expand sidebar" : "Collapse sidebar"}
            title={`${folded ? "Expand" : "Collapse"} sidebar  [`}
            className="grid size-9 shrink-0 place-items-center rounded-full text-soft hover:bg-panel hover:text-ink"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
              <rect x="3.5" y="4.5" width="17" height="15" rx="3.5" />
              <path d={folded ? "M9.5 4.5v15M13.5 9.5L16 12l-2.5 2.5" : "M9.5 4.5v15M16 9.5L13.5 12l2.5 2.5"} />
            </svg>
          </button>
        </div>
        <nav aria-label="Sections" className="group/nav relative mt-6 flex flex-col gap-1">
          <span
            aria-hidden
            className="raised absolute inset-x-0 top-0 h-11 rounded-full transition-transform duration-500 ease-out-expo"
            style={{ transform: `translateY(${idx * 48}px)` }}
          />
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={on ? "page" : undefined}
                title={folded ? t.label : undefined}
                className={`relative flex h-11 items-center overflow-hidden whitespace-nowrap gap-3 rounded-full px-4 text-body transition-colors ${
                  on ? "font-semibold text-accent-ink" : "font-medium text-soft hover:text-ink"
                }`}
              >
                <Icon bold={on}>{t.icon}</Icon>
                <span className={folded ? "sr-only" : ""}>{t.label}</span>
                <span className={folded ? "hidden" : "ml-auto opacity-0 transition-opacity group-hover/nav:opacity-100"}>
                  <Kbd>{TABS.indexOf(t) + 1}</Kbd>
                </span>
              </button>
            );
          })}
        </nav>
        <div className="mt-auto flex flex-col">
          <InstallLink small={folded} onClick={() => setInstall(true)} />
          <SyncButton small={folded} sync={sync} onClick={() => setMenu(true)} />
        </div>
        <div className={`mt-2 flex items-center gap-2 border-t border-rule pt-4 ${folded ? "flex-col-reverse" : ""}`}>
          <button
            onClick={() => setProfile(true)}
            aria-label={state.profile.name ? `Your profile, ${state.profile.name}` : "Set up your profile"}
            title={folded ? state.profile.name || "Your profile" : undefined}
            className={`flex min-w-0 items-center gap-3 rounded-full text-left hover:bg-panel ${folded ? "" : "flex-1 py-1.5 pl-2 pr-3"}`}
          >
            <Avatar profile={state.profile} size={40} />
            <span className={folded ? "sr-only" : "min-w-0 leading-tight"}>
              <span className="block truncate text-body font-semibold">{state.profile.name || "Your profile"}</span>
              <span className="block truncate text-tiny font-medium text-soft">{state.profile.role || "Add your photo"}</span>
            </span>
          </button>
          <ThemeButton />
        </div>
      </aside>

      <div className="px-4 pb-36 pt-[max(1rem,env(safe-area-inset-top))] sm:px-6 lg:px-0 lg:pb-16 lg:pt-10">
        {/* mobile header */}
        <div className="flex items-center justify-between px-1 pb-5 lg:hidden">
          <Logo />
          <div className="flex items-center gap-2">
            <SyncButton compact sync={sync} onClick={() => setMenu(true)} />
            <ThemeButton />
            <button
              onClick={() => setProfile(true)}
              aria-label={state.profile.name ? `Your profile, ${state.profile.name}` : "Set up your profile"}
              className="rounded-full"
            >
              <Avatar profile={state.profile} size={40} />
            </button>
          </div>
        </div>

        <main ref={main}>
          <div key={tab}>
            {tab === "today" && <InstallCard onClick={() => setInstall(true)} />}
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
                startMock={openMock}
                openReview={() => setReview(true)}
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
                assignment={
                  <AssignmentCard
                    state={state}
                    today={today}
                    toggle={(set, task) => {
                      const id = crypto.randomUUID();
                      update((s) => ({ ...s, problems: toggleTask(s.problems, set, task, today, id) }));
                    }}
                  />
                }
                mocks={<MockCard state={state} today={today} openMock={openMock} active={active} />}
              />
            )}
          </div>
        </main>
      </div>

      {/* mobile tab bar */}
      <nav
        aria-label="Sections"
        className="fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 mx-auto max-w-md rounded-[28px] bg-panel/90 p-1.5 shadow-[var(--shadow-lift),inset_0_0_0_1px_var(--edge)] backdrop-blur-xl lg:hidden"
      >
        <div className="relative flex">
          <span
            aria-hidden
            className="raised absolute inset-y-0 left-0 w-1/4 rounded-[22px] transition-transform duration-500 ease-out-expo"
            style={{ transform: `translateX(${idx * 100}%)` }}
          />
          {TABS.map((t) => {
            const on = tab === t.id;
            return (
              <button
                key={t.id}
                onClick={() => go(t.id)}
                aria-current={on ? "page" : undefined}
                className={`relative flex flex-1 flex-col items-center gap-0.5 py-2 text-[12px] font-semibold transition-colors ${
                  on ? "text-accent-ink" : "text-soft"
                }`}
              >
                <Icon bold={on}>{t.icon}</Icon>
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      {mockSetup && <MockSetup state={state} today={today} start={startMock} close={() => setMockSetup(false)} />}
      {active && (
        <MockRunner
          mock={active}
          open={mockOpen}
          setOpen={setMockOpen}
          change={changeMock}
          save={(m) => {
            saveMock(m);
            go("problems");
          }}
          discard={() => discardMock(active.id)}
        />
      )}
      {review && today && (
        <WeekReview
          state={state}
          today={today}
          sync={sync}
          close={() => setReview(false)}
          openSync={() => {
            setReview(false);
            setMenu(true);
          }}
        />
      )}
      {profile && (
        <ProfileSheet
          state={state}
          today={today}
          synced={!!sync.code}
          change={(patch) => update((s) => ({ ...s, profile: { ...s.profile, ...patch } }))}
          close={() => setProfile(false)}
        />
      )}
      {menu && (
        <SyncSheet
          state={state}
          replace={replace}
          sync={sync}
          close={() => setMenu(false)}
          openInstall={() => {
            setMenu(false);
            setInstall(true);
          }}
        />
      )}
      {install && !sync.pending && <InstallSheet sync={sync} close={() => setInstall(false)} />}
      {sync.pending && (
        <JoinPrompt
          code={sync.pending}
          current={sync.code}
          accept={() => {
            sync.connect(sync.pending!);
            if (!install) setMenu(true);
          }}
          dismiss={sync.dismiss}
        />
      )}
      {sync.choose && <ConnectPrompt sync={sync} />}
    </div>
  );
}
