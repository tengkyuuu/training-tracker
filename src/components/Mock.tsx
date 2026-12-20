"use client";

import { useEffect, useRef, useState } from "react";
import { PROBLEMS_COLOR, SIGNAL, tint } from "@/lib/plan";
import { fmt, type Mock, type MockResult, type MockTask, type State } from "@/lib/store";
import { EASE, burst, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import {
  FORMATS,
  MOCK_DAYS,
  endsAt,
  mockScore,
  pickTasks,
  savedMocks,
  taskMinutes,
  taskUrl,
  topicOf,
  usedMinutes,
  type Pick,
} from "@/lib/mock";
import { Heading, Icon, Pill, Segmented, icons } from "./ui";

const RED = PROBLEMS_COLOR;
const RESULTS = ["Solved", "Partial", "Not yet"] as const;
const LOOK: Record<MockResult, string> = { Solved: "var(--ok)", Partial: "var(--warn)", "Not yet": "var(--danger)" };
const short = (d: string) => fmt(d, { weekday: "short", month: "short", day: "numeric" });
const clock = (ms: number) => {
  const s = Math.max(0, Math.ceil(ms / 1000));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};
const scoreTone = (n: number) => (n >= 80 ? "ok" : n >= 50 ? "warn" : "bad");

function Close({ onClick, label = "Close" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} aria-label={label} className="-mr-2 -mt-1 grid size-9 place-items-center rounded-full text-soft hover:bg-well hover:text-ink">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
        <path d="M6 6l12 12M18 6L6 18" />
      </svg>
    </button>
  );
}

const external = (
  <Icon size={14}>
    <path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />
  </Icon>
);

/* ---------- setup ---------- */

export function MockSetup({
  state,
  today,
  start,
  close,
}: {
  state: State;
  today: string;
  start: (tasks: Pick[], minutes: number) => void;
  close: () => void;
}) {
  const root = useRef<HTMLDivElement>(null);
  const [format, setFormat] = useState<(typeof FORMATS)[number]["label"]>(FORMATS[0].label);
  const f = FORMATS.find((x) => x.label === format)!;
  const [picks, setPicks] = useState<Pick[]>(() => pickTasks(state, today, f.tasks));
  const n = savedMocks(state).length + 1;

  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".scrim", { opacity: 0, duration: 0.25 });
      gsap.from(".panel", { y: 32, opacity: 0, duration: 0.45, ease: EASE });
    },
    { scope: root },
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLButtonElement>(".start")?.focus();
    return () => window.removeEventListener("keydown", onKey);
  }, [close]);

  const swap = (i: number) => {
    const avoid = picks.map((p) => p.name);
    // slot 0 is the easier opener, later slots the harder ones: ask for the same kind of slot
    const fresh = pickTasks(state, today, i === 0 ? 1 : 2, avoid)[i === 0 ? 0 : 1];
    if (!fresh) return;
    setPicks(picks.map((p, j) => (j === i ? fresh : p)));
    if (!reducedMotion()) gsap.fromTo(`.pick-${i}`, { opacity: 0, x: 8 }, { opacity: 1, x: 0, duration: 0.3, ease: EASE });
  };

  return (
    <div ref={root} className="fixed inset-0 z-30 flex items-end justify-center sm:items-center" onClick={close}>
      <div className="scrim absolute inset-0 bg-[var(--scrim)] backdrop-blur-[2px]" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="mock-title"
        className="panel relative m-3 max-h-[calc(100dvh-24px)] w-full max-w-md overflow-y-auto rounded-[28px] bg-panel p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] shadow-[var(--shadow-lift)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold" style={{ color: RED }}>
              Mock {n}
            </p>
            <h2 id="mock-title" className="text-[22px] font-extrabold tracking-[-0.02em]">
              Timed mock
            </h2>
          </div>
          <Close onClick={close} />
        </div>
        <p className="mt-1 text-[15px] leading-snug text-soft">
          A rehearsal for the Codility assessment: tasks you haven&rsquo;t done, and a clock you can&rsquo;t pause.
        </p>

        <div className="mt-5">
          <Segmented
            label="Length"
            options={FORMATS.map((x) => x.label)}
            value={format}
            onChange={(v) => {
              setFormat(v);
              setPicks(pickTasks(state, today, FORMATS.find((x) => x.label === v)!.tasks));
            }}
          />
        </div>

        <ol className="mt-4 divide-y divide-rule rounded-[18px] bg-well/60 px-4">
          {picks.map((p, i) => (
            <li key={i} className={`pick-${i} flex items-center gap-3 py-3`}>
              <span className="grid size-7 shrink-0 place-items-center rounded-full text-[13px] font-extrabold" style={{ background: tint(RED, 14), color: RED }}>
                {i + 1}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-bold">{p.name}</p>
                <p className="truncate text-[13px] text-soft">
                  Lesson {p.lesson}, {topicOf(p.lesson)}
                  {p.seen === "retry" ? ", a retry" : p.seen === "solved" ? ", done before" : ""}
                </p>
              </div>
              <button
                onClick={() => swap(i)}
                className="flex shrink-0 items-center gap-1 rounded-full bg-panel px-3 py-1.5 text-[13px] font-bold text-soft shadow-[var(--shadow)] transition-colors hover:text-ink"
              >
                <Icon size={13}>{icons.retry}</Icon>
                Swap
              </button>
            </li>
          ))}
        </ol>

        <ul className="mt-4 space-y-2 text-[14px] leading-snug">
          {[
            "Don't open the tasks before you start. Each one opens in Codility from here.",
            "No AI and no searching for answers, just like the real thing.",
            "Get a correct brute force first, then make it fast. Test the edge cases.",
          ].map((r) => (
            <li key={r} className="flex gap-2.5">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full" style={{ background: RED }} />
              {r}
            </li>
          ))}
        </ul>

        <button
          onClick={() => start(picks, f.minutes)}
          disabled={!picks.length}
          className="start mt-5 flex w-full items-center justify-center gap-2 rounded-[14px] bg-ink py-3.5 font-bold text-paper transition-transform active:scale-[0.98] disabled:opacity-25"
        >
          <Icon size={17} width={2.4}>
            <circle cx="12" cy="13" r="8" />
            <path d="M12 9v4l2.5 2.5M9.5 2.5h5" />
          </Icon>
          Start the clock, {f.minutes} min
        </button>
      </div>
    </div>
  );
}

/* ---------- running + review ---------- */

export function MockRunner({
  mock,
  open,
  setOpen,
  change,
  save,
  discard,
}: {
  mock: Mock;
  open: boolean;
  setOpen: (v: boolean) => void;
  change: (m: Mock) => void;
  save: (m: Mock) => void;
  discard: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const left = endsAt(mock) - now;
  const timeUp = left <= 0;
  const reviewing = mock.endedAt !== null || timeUp;

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(iv);
  }, []);

  // the clock ran out (maybe while hidden or on another device): stop it and open the review
  useEffect(() => {
    if (timeUp && mock.endedAt === null) {
      change({ ...mock, endedAt: endsAt(mock) });
      setOpen(true);
      if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.([120, 80, 120]);
    }
  }, [timeUp, mock, change, setOpen]);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-[calc(max(0.75rem,env(safe-area-inset-bottom))+5.25rem)] right-4 z-30 flex items-center gap-2.5 rounded-full bg-ink py-2.5 pl-3.5 pr-4 text-[15px] font-bold text-paper shadow-[var(--shadow-lift)] transition-transform active:scale-95 lg:bottom-6 lg:right-6"
        aria-label={reviewing ? "Open the mock review" : `Open the timed mock, ${clock(left)} left`}
      >
        <span className="relative flex size-2.5">
          {!reviewing && <span className="absolute inset-0 animate-ping rounded-full opacity-60" style={{ background: RED }} />}
          <span className="relative size-2.5 rounded-full" style={{ background: reviewing ? SIGNAL : RED }} />
        </span>
        {reviewing ? "Review mock" : <span className="tabular-nums">{clock(left)}</span>}
      </button>
    );
  }

  return reviewing ? (
    <Review mock={mock} timeUp={mock.endedAt === endsAt(mock)} save={save} discard={discard} />
  ) : (
    <Running mock={mock} left={left} change={change} hide={() => setOpen(false)} discard={discard} />
  );
}

function useOverlay(root: React.RefObject<HTMLDivElement | null>, onEscape?: () => void) {
  useGSAP(
    () => {
      if (reducedMotion()) return;
      gsap.from(".ov-body > *", { y: 14, opacity: 0, duration: 0.5, ease: EASE, stagger: 0.04 });
    },
    { scope: root },
  );
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onEscape?.();
    window.addEventListener("keydown", onKey);
    root.current?.querySelector<HTMLElement>("[data-autofocus]")?.focus();
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [root, onEscape]);
}

function Running({ mock, left, change, hide, discard }: { mock: Mock; left: number; change: (m: Mock) => void; hide: () => void; discard: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  useOverlay(root, hide);
  const total = mock.limit * 60_000;
  const mins = Math.ceil(left / 60_000);
  const color = mins <= 5 ? "var(--danger)" : mins <= 10 ? "var(--warn)" : RED;
  const done = mock.tasks.filter((t) => t.doneAt !== null).length;
  const R = 92;
  const C = 2 * Math.PI * R;

  // spoken and visible nudges at 10, 5 and 1 minute
  const nudge = mins === 10 || mins === 5 || mins === 1 ? `${mins} ${mins === 1 ? "minute" : "minutes"} left` : "";

  const mark = (i: number, e: React.MouseEvent<HTMLButtonElement>) => {
    const t = mock.tasks[i];
    // the click time as wall-clock ms
    const at = Math.round(performance.timeOrigin + e.timeStamp);
    const doneAt = t.doneAt === null ? Math.max(0, at - mock.startedAt) : null;
    if (doneAt !== null) burst(e.currentTarget, [RED, SIGNAL]);
    change({ ...mock, tasks: mock.tasks.map((x, j) => (j === i ? { ...x, doneAt } : x)) });
  };

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-label="Timed mock" className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <div className="ov-body mx-auto flex min-h-full max-w-xl flex-col px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[13px] font-bold" style={{ color: RED }}>
              Timed mock
            </p>
            <p className="text-[14px] font-semibold text-soft">No AI. No searching for answers.</p>
          </div>
          <button data-autofocus onClick={hide} className="rounded-full bg-well px-4 py-2 text-[14px] font-bold transition-transform active:scale-95">
            Hide
          </button>
        </div>

        <div className="relative mx-auto my-6 grid size-[220px] place-items-center sm:my-8 sm:size-[248px]">
          <svg viewBox="0 0 220 220" className="absolute inset-0 size-full -rotate-90" aria-hidden>
            <circle cx="110" cy="110" r={R} fill="none" stroke={tint(RED, 14)} strokeWidth="16" />
            <circle
              cx="110"
              cy="110"
              r={R}
              fill="none"
              stroke={color}
              strokeWidth="16"
              strokeLinecap="round"
              strokeDasharray={C}
              strokeDashoffset={C * (1 - Math.max(0, left) / total)}
              className="transition-[stroke-dashoffset,stroke] duration-1000 ease-linear"
            />
          </svg>
          <div className="text-center">
            <p className="text-[46px] font-extrabold leading-none tracking-[-0.04em] tabular-nums sm:text-[52px]" style={{ color: mins <= 10 ? color : undefined }}>
              {clock(left)}
            </p>
            <p className="mt-1.5 text-[14px] font-semibold text-soft">
              left of {mock.limit} min, {done}/{mock.tasks.length} done
            </p>
          </div>
        </div>
        <p role="status" aria-live="polite" className="-mt-3 mb-3 min-h-5 text-center text-[14px] font-bold" style={{ color }}>
          {nudge}
        </p>

        <ol className="space-y-3">
          {mock.tasks.map((t, i) => {
            const isDone = t.doneAt !== null;
            return (
              <li key={t.name} className="sheet flex flex-wrap items-center gap-3 p-4">
                <span
                  className="grid size-8 shrink-0 place-items-center rounded-full text-[14px] font-extrabold transition-colors"
                  style={isDone ? { background: "var(--ok)", color: "var(--on-color)" } : { background: tint(RED, 14), color: RED }}
                >
                  {isDone ? (
                    <Icon size={15} width={3}>
                      <path d="M5 12.5l4.5 4.5L19 7.5" />
                    </Icon>
                  ) : (
                    i + 1
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className={`truncate font-bold ${isDone ? "text-soft line-through decoration-2" : ""}`}>{t.name}</p>
                  <p className="truncate text-[13px] text-soft">
                    {isDone ? `Done at ${Math.max(1, Math.round(t.doneAt! / 60_000))} min` : `Lesson ${t.lesson}, ${topicOf(t.lesson)}`}
                  </p>
                </div>
                {/* on a phone the actions take their own row so task names stay readable */}
                <div className="flex w-full gap-2 sm:w-auto">
                  <a
                    href={taskUrl(t)}
                    target="_blank"
                    rel="noreferrer"
                    className="flex flex-1 items-center justify-center gap-1 rounded-full bg-well px-3 py-2 text-[14px] font-bold transition-transform active:scale-95 sm:flex-none sm:py-1.5 sm:text-[13px]"
                  >
                    Open task {external}
                  </a>
                  <button
                    onClick={(e) => mark(i, e)}
                    aria-pressed={isDone}
                    className={`flex-1 rounded-full px-3 py-2 text-[14px] font-bold transition-transform active:scale-95 sm:flex-none sm:py-1.5 sm:text-[13px] ${
                      isDone ? "bg-well text-soft" : "bg-ink text-paper"
                    }`}
                  >
                    {isDone ? "Undo" : "Done"}
                  </button>
                </div>
              </li>
            );
          })}
        </ol>

        <div className="mt-auto space-y-2 pt-8">
          <button
            onClick={() => {
              if (done === mock.tasks.length || confirm("Finish now? The clock stops and you move to the review.")) {
                change({ ...mock, endedAt: Date.now() });
              }
            }}
            className={`w-full rounded-[14px] py-3.5 font-bold transition-transform active:scale-[0.98] ${
              done === mock.tasks.length ? "bg-ink text-paper" : "bg-well"
            }`}
          >
            {done === mock.tasks.length ? "Finish and review" : "Finish early"}
          </button>
          <button
            onClick={() => confirm("Throw this mock away? Nothing from it is saved.") && discard()}
            className="w-full py-2 text-[14px] font-bold text-danger"
          >
            Discard mock
          </button>
        </div>
      </div>
    </div>
  );
}

function Review({ mock, timeUp, save, discard }: { mock: Mock; timeUp: boolean; save: (m: Mock) => void; discard: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const saveRef = useRef<HTMLButtonElement>(null);
  useOverlay(root);
  const [tasks, setTasks] = useState<MockTask[]>(() =>
    mock.tasks.map((t) => ({ ...t, result: t.result ?? (t.doneAt === null ? "Not yet" : "Solved") })),
  );
  const draft: Mock = { ...mock, tasks };
  const mins = taskMinutes(draft);
  const ready = tasks.every((t) => t.result);
  const set = (i: number, patch: Partial<MockTask>) => setTasks(tasks.map((t, j) => (j === i ? { ...t, ...patch } : t)));
  const score = mockScore(draft);

  return (
    <div ref={root} role="dialog" aria-modal="true" aria-labelledby="review-title" className="fixed inset-0 z-40 overflow-y-auto bg-paper">
      <div className="ov-body mx-auto max-w-xl px-5 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1.25rem,env(safe-area-inset-top))]">
        <p className="text-[13px] font-bold" style={{ color: RED }}>
          {timeUp ? "Time's up" : "Mock finished"}
        </p>
        <h2 id="review-title" className="text-[28px] font-extrabold leading-tight tracking-[-0.03em]">
          How did it go?
        </h2>
        <p className="mt-1 text-[15px] text-soft">
          You used {usedMinutes(mock)} of {mock.limit} min. Submit in Codility, then enter what it scored.
        </p>

        <ol className="mt-6 space-y-3">
          {tasks.map((t, i) => (
            <li key={t.name} className="sheet space-y-3 p-4">
              <div className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">{t.name}</p>
                  <p className="text-[13px] text-soft">
                    {topicOf(t.lesson)}
                    {mins[i] ? `, ${mins[i]} min` : ", not finished"}
                  </p>
                </div>
                <a href={taskUrl(t)} target="_blank" rel="noreferrer" className="flex shrink-0 items-center gap-1 text-[13px] font-bold text-soft hover:text-ink">
                  Task {external}
                </a>
              </div>
              <Segmented label={`${t.name} result`} options={RESULTS} value={t.result ?? "Not yet"} onChange={(r) => set(i, { result: r })} />
              <div className="flex gap-2">
                <label className="flex w-36 shrink-0 items-center gap-1 rounded-[12px] bg-well px-3 focus-within:ring-2 focus-within:ring-ink">
                  <span className="sr-only">Codility score for {t.name}</span>
                  <input
                    value={t.score ?? ""}
                    onChange={(e) => {
                      const v = e.target.value.replace(/\D/g, "").slice(0, 3);
                      set(i, { score: v === "" ? null : Math.min(100, Number(v)) });
                    }}
                    inputMode="numeric"
                    placeholder="Score"
                    className="w-full bg-transparent py-2.5 text-[16px] outline-none placeholder:text-soft"
                  />
                  <span className="text-[14px] font-bold text-soft">%</span>
                </label>
                <input
                  value={t.learned}
                  onChange={(e) => set(i, { learned: e.target.value })}
                  placeholder="What tripped you up?"
                  aria-label={`Notes for ${t.name}`}
                  className="min-w-0 flex-1 rounded-[12px] bg-well px-3 py-2.5 text-[16px] outline-none placeholder:text-soft focus:ring-2 focus:ring-ink"
                />
              </div>
            </li>
          ))}
        </ol>

        <div className="mt-5 flex items-center justify-between px-1">
          <span className="text-[15px] font-bold">Mock score</span>
          <Pill tone={ready ? scoreTone(score) : "neutral"}>{ready ? `${score}%` : "Pick a result for each task"}</Pill>
        </div>
        <p className="mt-2 px-1 text-[13px] leading-snug text-soft">
          Saving logs each task in Problems. Anything not fully solved comes back as a retry in 3 days.
        </p>

        <div className="mt-6 space-y-2">
          <button
            ref={saveRef}
            data-autofocus
            disabled={!ready}
            onClick={() => {
              burst(saveRef.current, [RED, SIGNAL, "var(--ok)"], score >= 80 ? "big" : "small");
              save(draft);
            }}
            className="w-full rounded-[14px] bg-ink py-3.5 font-bold text-paper transition-[opacity,transform] active:scale-[0.98] disabled:opacity-25"
          >
            Save results
          </button>
          <button onClick={() => confirm("Throw this mock away? Nothing from it is saved.") && discard()} className="w-full py-2 text-[14px] font-bold text-danger">
            Discard mock
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------- history (Problems tab) ---------- */

export function MockCard({ state, today, openMock, active }: { state: State; today: string; openMock: () => void; active: Mock | null }) {
  const mocks = savedMocks(state);
  const nextDay = MOCK_DAYS.find((d) => d >= today);
  const planned = MOCK_DAYS.length;
  const first = mocks[0];
  const last = mocks[mocks.length - 1];
  const trend = mocks.length >= 2 ? mockScore(last) - mockScore(first) : null;

  return (
    <section>
      <Heading aside={`${Math.min(mocks.length, planned)} of ${planned} before Codility`}>Timed mocks</Heading>
      <div className="sheet p-4 sm:p-5">
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="font-bold leading-snug">
              {active
                ? "A mock is in progress"
                : nextDay === today
                  ? "Today is a mock day"
                  : nextDay
                    ? `Next on the plan: ${short(nextDay)}`
                    : mocks.length
                      ? "Keep one going each week"
                      : "Rehearse the assessment"}
            </p>
            <p className="text-[14px] text-soft">
              {trend !== null
                ? trend > 0
                  ? `Up ${trend} points since your first mock.`
                  : trend < 0
                    ? `Down ${-trend} points since your first mock. Redo the misses.`
                    : "Level with your first mock."
                : "Unseen tasks against the clock, then an honest review."}
            </p>
          </div>
          <button
            onClick={openMock}
            className="shrink-0 rounded-full bg-ink px-4 py-2 text-[14px] font-bold text-paper transition-transform active:scale-95"
          >
            {active ? "Back to it" : "Start a mock"}
          </button>
        </div>

        {mocks.length > 0 && (
          <ul className="mt-4 divide-y divide-rule border-t border-rule">
            {[...mocks].reverse().map((m) => {
              const sc = mockScore(m);
              return (
                <li key={m.id} className="flex items-center gap-3 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-bold">
                      {short(m.date)}
                      <span className="font-semibold text-soft">
                        , {usedMinutes(m)} of {m.limit} min
                      </span>
                    </p>
                    <p className="mt-0.5 flex flex-wrap gap-x-3 gap-y-0.5 text-[13px] text-soft">
                      {m.tasks.map((t) => (
                        <span key={t.name} className="inline-flex items-center gap-1.5">
                          <span className="size-2 rounded-full" style={{ background: t.result ? LOOK[t.result] : "var(--faint)" }} />
                          {t.name}
                        </span>
                      ))}
                    </p>
                  </div>
                  <Pill tone={scoreTone(sc)}>{sc}%</Pill>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </section>
  );
}
