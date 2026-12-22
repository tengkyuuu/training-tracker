"use client";

import { useState } from "react";
import { GOALS, PHASES, SIGNAL, tint, track, type GoalStatus } from "@/lib/plan";
import { fmt, type State } from "@/lib/store";
import { burst, gsap, reducedMotion } from "@/lib/motion";
import { goalInsight, type GoalInsight } from "@/lib/insights";
import { Count, Icon, Pill, Segmented, icons } from "./ui";

const ORDER: GoalStatus[] = ["Not started", "In progress", "Done"];
const OK = "var(--ok)";
const PROGRESS = "var(--progress)";
/** Anda status pill: raised and neutral; the state is in the mark and the words. */
const MARK: Record<GoalStatus, React.ReactNode> = {
  "Not started": <span className="size-2.5 rounded-full" style={{ boxShadow: "inset 0 0 0 1.5px var(--faint)" }} />,
  "In progress": (
    <span className="size-2.5 rounded-full" style={{ background: `conic-gradient(${PROGRESS} 0 50%, transparent 0)`, boxShadow: `inset 0 0 0 1.5px ${PROGRESS}` }} />
  ),
  Done: (
    <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke={OK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  ),
};
const FILTERS = ["Open", "Done", "All"] as const;
type Filter = (typeof FILTERS)[number];

const due = (n: number) => (n < 0 ? `${-n} ${n === -1 ? "day" : "days"} overdue` : n === 0 ? "Due today" : n === 1 ? "Due tomorrow" : `Due in ${n} days`);

export default function Goals({
  state,
  today,
  setGoal,
}: {
  state: State;
  today: string;
  setGoal: (id: string, s: GoalStatus) => void;
}) {
  const [filter, setFilter] = useState<Filter>("Open");
  const status = (id: string) => state.goals[id] ?? "Not started";
  const rows = GOALS.map((g) => ({ g, s: status(g.id), i: goalInsight(g, state, today) }));
  const done = rows.filter((r) => r.s === "Done").length;
  const overdue = rows.filter((r) => r.i.flag === "overdue").length;
  const risk = rows.filter((r) => r.i.flag === "risk").length;
  const ready = rows.filter((r) => r.i.flag === "ready").length;
  const next = rows.find((r) => r.s !== "Done" && r.i.daysLeft >= 0);
  const shown = rows.filter((r) => (filter === "All" ? true : filter === "Done" ? r.s === "Done" : r.s !== "Done"));

  function set(id: string, to: GoalStatus, btn: HTMLElement) {
    setGoal(id, to);
    if (!reducedMotion()) gsap.fromTo(btn, { scale: 0.88 }, { scale: 1, duration: 0.45, ease: "back.out(2.4)" });
    if (to === "Done") burst(btn, [OK, SIGNAL, ...PHASES.slice(0, 6).map((p) => p.color)], "big");
  }

  return (
    <div className="space-y-8">
      <header className="px-1">
        <h1 className="text-[30px] font-bold leading-[1.08] tracking-[-0.03em] sm:text-[40px]">Milestones</h1>
        <p className="mt-1.5 text-[15px] font-semibold text-soft">
          <Count id="goals-done" value={done} className="text-ink" /> of {GOALS.length} reached
          {next && (
            <>
              . Next up: <span className="text-ink">{next.g.title}</span>, {fmt(next.g.by, { month: "short", day: "numeric" })}.
            </>
          )}
        </p>
        <div className="mt-4 flex gap-1.5" aria-hidden>
          {rows.map(({ g, s }) => (
            <span key={g.id} className="relative h-2 flex-1 overflow-hidden rounded-full bg-well">
              <span
                className="absolute inset-0 origin-left rounded-full transition-transform duration-700 ease-out-expo will-change-transform"
                style={{ background: s === "Done" ? OK : PROGRESS, transform: `scaleX(${s === "Done" ? 1 : s === "In progress" ? 0.5 : 0})` }}
              />
            </span>
          ))}
        </div>
        {(overdue > 0 || risk > 0 || ready > 0) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {overdue > 0 && <Pill tone="bad">{overdue} overdue</Pill>}
            {risk > 0 && <Pill tone="warn">{risk} at risk this week</Pill>}
            {ready > 0 && (
              <Pill tone="ok" icon={<Icon size={14}>{icons.target}</Icon>}>
                {ready} ready to mark reached
              </Pill>
            )}
          </div>
        )}
      </header>

      <div className="max-w-sm">
        <Segmented
          label="Show milestones"
          options={FILTERS}
          value={filter}
          onChange={setFilter}
          counts={{ Open: GOALS.length - done, Done: done, All: GOALS.length }}
        />
      </div>

      {shown.length ? (
        <ol className="sheet divide-y divide-rule">
          {shown.map(({ g, s, i }) => (
            <Row key={g.id} g={g} s={s} i={i} set={set} />
          ))}
        </ol>
      ) : (
        <div className="rounded-[22px] border-2 border-dashed border-rule px-5 py-7 text-center">
          <p className="font-bold">{filter === "Done" ? "None reached yet" : "Every milestone reached"}</p>
          <p className="mt-1 text-[15px] text-soft">
            {filter === "Done" ? "Your first is due Jan 8: finish the Java Core courses a week early." : "That's the whole program. Well done."}
          </p>
        </div>
      )}
    </div>
  );
}

function Row({
  g,
  s,
  i,
  set,
}: {
  g: (typeof GOALS)[number];
  s: GoalStatus;
  i: GoalInsight;
  set: (id: string, to: GoalStatus, btn: HTMLElement) => void;
}) {
  const doneRow = s === "Done";
  const ev = i.evidence;
  const ratio = ev ? ev.done / ev.total : 0;

  return (
    <li className="grid grid-cols-[48px_minmax(0,1fr)] items-start gap-x-3 gap-y-2.5 px-4 py-4 sm:grid-cols-[52px_minmax(0,1fr)_auto] sm:px-5">
      <span className={`pt-0.5 text-[13px] font-semibold uppercase leading-tight ${i.flag === "overdue" ? "text-danger" : "text-soft"}`}>
        {fmt(g.by, { month: "short" })}
        <span className={`block text-[24px] font-bold normal-case leading-none tracking-[-0.02em] ${i.flag === "overdue" ? "" : "text-ink"}`}>
          {fmt(g.by, { day: "numeric" })}
        </span>
      </span>

      <div className="min-w-0">
        <p className={`font-bold leading-snug transition-colors duration-300 ${doneRow ? "text-soft line-through decoration-1" : ""}`}>{g.title}</p>
        {g.measure && <p className="mt-1 text-[15px] leading-snug text-soft">{g.measure}</p>}

        {!doneRow && ev && (
          <div className="mt-3 max-w-md">
            <div className="flex justify-between text-[13px] font-semibold">
              <span className="text-soft">
                <span className="font-bold text-ink">{ev.done}</span> of {ev.total} {ev.unit}
              </span>
              <span className={i.flag === "overdue" ? "font-bold text-danger" : "text-soft"}>{due(i.daysLeft)}</span>
            </div>
            <div className="relative mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: track(i.color) }}>
              <div
                className="absolute inset-0 origin-left rounded-full transition-transform duration-700 ease-out-expo will-change-transform"
                style={{ background: i.color, transform: `scaleX(${ratio})` }}
              />
              {/* where you'd be on schedule */}
              {i.expected > 0 && i.expected < 1 && (
                <span className="absolute inset-y-0 w-0.5 bg-ink/40" style={{ left: `${i.expected * 100}%` }} title="On schedule" />
              )}
            </div>
          </div>
        )}
        {!doneRow && !ev && <p className={`mt-1.5 text-[13px] font-semibold ${i.flag === "overdue" ? "text-danger" : "text-soft"}`}>{due(i.daysLeft)}</p>}

        {i.flag === "ready" && (
          <Suggest tone="ok" onAccept={(el) => set(g.id, "Done", el)} action="Mark reached">
            Everything it needs is checked off.
          </Suggest>
        )}
        {i.flag === "started" && (
          <Suggest tone="progress" onAccept={(el) => set(g.id, "In progress", el)} action="Set in progress">
            You&rsquo;ve started this on the line.
          </Suggest>
        )}
        {i.flag === "risk" && (
          <p className="mt-2 text-[13px] font-semibold text-warn">Behind schedule with a week to go. Catch up on its stops first.</p>
        )}
      </div>

      <button
        onClick={(e) => set(g.id, ORDER[(ORDER.indexOf(s) + 1) % ORDER.length], e.currentTarget)}
        aria-label={`${g.title}: ${s}. Change status`}
        className="col-start-2 mt-0.5 flex items-center gap-1.5 raised justify-self-start whitespace-nowrap rounded-full px-3 py-1.5 text-[13px] font-semibold text-ink transition-[background-color,color] duration-300 sm:col-start-3"
      >
        {MARK[s]}
        {s}
      </button>
    </li>
  );
}

function Suggest({
  tone,
  children,
  action,
  onAccept,
}: {
  tone: "ok" | "progress";
  children: React.ReactNode;
  action: string;
  onAccept: (el: HTMLElement) => void;
}) {
  const c = tone === "ok" ? OK : PROGRESS;
  return (
    <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-[12px] px-3 py-2" style={{ background: tint(c, 10) }}>
      <span className="text-[13px] font-semibold" style={{ color: c }}>
        {children}
      </span>
      <button
        onClick={(e) => onAccept(e.currentTarget)}
        className="rounded-full px-2.5 py-1 text-[13px] font-semibold text-on-phase transition-transform active:scale-95"
        style={{ background: c }}
      >
        {action}
      </button>
    </div>
  );
}
