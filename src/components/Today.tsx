"use client";

import { useRef } from "react";
import { ASSESSMENTS, DAYS, END, HABITS, ON_COLOR, PHASES, PROBLEMS_COLOR, SIGNAL, START, phaseStyle, tint, track, type Day, type Phase } from "@/lib/plan";
import { daysBetween, fmt, type Part, type State } from "@/lib/store";
import { DUR, EASE, burst, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import {
  PROBLEM_TARGET,
  missedDays,
  nextAction,
  openParts,
  pace,
  partLabel,
  problemPace,
  readiness,
  streak,
  week,
  type NextAction,
} from "@/lib/insights";
import { assignmentProgress } from "@/lib/assignment";
import { isMockText } from "@/lib/mock";
import { AssignmentToday } from "./Assignment";
import Route from "./Route";
import { Check, Count, Heading, Icon, PARTS, Pill, Rings, icons, isDone, partsOf } from "./ui";

type Props = {
  state: State;
  today: string;
  toggle: (date: string, part: Part) => void;
  setNote: (date: string, v: string) => void;
};

const short = (d: string) => fmt(d, { weekday: "short", month: "short", day: "numeric" });

export default function Today({
  goPlan,
  goPhase,
  goDay,
  goProblems,
  markSolved,
  startMock,
  openReview,
  ...p
}: Props & {
  goPlan: () => void;
  goPhase: (ph: Phase) => void;
  goDay: (date: string) => void;
  goProblems: () => void;
  markSolved: (id: string) => void;
  startMock: () => void;
  openReview: () => void;
}) {
  const { state, today } = p;
  const day = DAYS.find((d) => d.date === today);
  const next = DAYS.find((d) => d.date > today);

  const station = ASSESSMENTS.find((a) => a.end >= today);
  const atStation = station && station.start <= today;
  const away = station ? daysBetween(today, station.start) : 0;
  const stationColor = station ? phaseStyle(station.phase).color : "var(--ink)";

  const pc = pace(state, today);
  const st = streak(state, today);
  const pp = problemPace(state, today);
  const hw = assignmentProgress(state, today);
  // the assignment's problems count toward the 40, so the steeper of the two rates covers both
  const hwRate = hw.left && hw.daysLeft >= 0 ? hw.perDay : 0;
  const dailyNeed = hwRate >= pp.needed ? String(hwRate) : pp.needed.toFixed(1);
  const missed = missedDays(state, today);

  const doneDays = DAYS.filter((d) => isDone(d, state)).length;
  const todayParts = day ? partsOf(day) : [];
  const todayDone = day ? todayParts.length - openParts(day, state).length : 0;
  const phaseColor = day ? phaseStyle(day.phase).color : "var(--ink)";
  const lineColor = phaseStyle((day ?? next ?? DAYS[DAYS.length - 1]).phase).color;
  const rings = [
    { label: "Today", value: todayParts.length ? todayDone / todayParts.length : 0, color: phaseColor },
    {
      label: "Line",
      value: doneDays / DAYS.length,
      color: "var(--faint)",
      segments: PHASES.map((ph) => ({ color: ph.color, share: DAYS.filter((d) => d.phase === ph.name).length / DAYS.length })),
    },
    { label: "Problems", value: pp.solved / PROBLEM_TARGET, color: PROBLEMS_COLOR },
  ];

  return (
    <div className="space-y-8">
      <header className="px-1">
        <h1 className="max-w-[16ch] text-[36px] font-bold leading-[1.04] tracking-[-0.045em] sm:max-w-none sm:text-[52px]">
          {today < START ? (
            "The line opens on Dec 17."
          ) : today > END ? (
            "End of the line. You made it."
          ) : atStation ? (
            <>
              You&rsquo;re at the <StationName name={station!.name} color={stationColor} /> station.
            </>
          ) : (
            <>
              <Count id="countdown" value={away} /> {away === 1 ? "day" : "days"} to the{" "}
              <StationName name={station!.name} color={stationColor} /> station.
            </>
          )}
        </h1>
        <div className="mt-5 flex flex-wrap gap-2.5">
          <Pill tone={pc.tone} icon={<Icon size={14}>{icons.pace}</Icon>}>
            {pc.label}
          </Pill>
          <Pill tone={st > 0 ? "ok" : "neutral"} icon={<Icon size={14}>{icons.flame}</Icon>}>
            {st > 0 ? `${st}-day streak` : "No streak yet"}
          </Pill>
          <Pill tone={pp.left === 0 ? "ok" : pp.onPace ? "ok" : "warn"} icon={<Icon size={14}>{icons.target}</Icon>}>
            {pp.left === 0
              ? `${PROBLEM_TARGET} problems done`
              : pp.daysLeft > 0
                ? `${dailyNeed} ${dailyNeed === "1" ? "problem" : "problems"} a day needed`
                : `${pp.left} problems short`}
          </Pill>
        </div>
      </header>

      <section aria-label="Route" className="-mx-1 sm:mx-0">
        <div className="sm:hidden">
          <Route compact today={today} state={state} onStation={goPhase} />
        </div>
        <div className="hidden sm:block">
          <Route today={today} state={state} onStation={goPhase} />
        </div>
      </section>

      <WeekStrip state={state} today={today} goDay={goDay} openReview={openReview} />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-8">
          <UpNext
            action={nextAction(state, today)}
            today={today}
            toggle={p.toggle}
            goDay={goDay}
            goProblems={goProblems}
            markSolved={markSolved}
            startMock={startMock}
          />

          <section aria-label="Today's plan">
            {day ? (
              <DayDetail
                {...p}
                day={day}
                heading={
                  <>
                    Today <span className="ml-1 font-semibold text-soft">{short(today)}</span>
                  </>
                }
                next={next}
                aside={
                  <div className="lg:hidden">
                    <Rings id="rings-mini" size={52} stroke={6} gap={2} rings={rings} />
                  </div>
                }
              />
            ) : (
              <div className="sheet px-5 py-5">
                <h2 className="text-[19px] font-bold tracking-[-0.025em]">No stop today</h2>
                <p className="mt-1 text-[15px] text-soft">Rest day. If you have energy, log one practice problem.</p>
              </div>
            )}
          </section>

          {missed.length > 0 && <CatchUp days={missed} state={state} toggle={p.toggle} goPlan={goPlan} goDay={goDay} />}
        </div>

        <div className="space-y-8">
          <section aria-label="Progress" className="sheet flex items-center gap-5 p-5">
            <Rings id="rings-main" size={124} stroke={14} rings={rings} />
            <dl className="min-w-0 flex-1 space-y-2.5">
              <Legend label="Today" color={phaseColor} value={todayDone} of={todayParts.length} unit="tasks" id="lg-today" />
              <Legend label="The line" color={lineColor} value={doneDays} of={DAYS.length} unit="stops" id="lg-line" />
              <Legend label="Problems" color={PROBLEMS_COLOR} value={pp.solved} of={PROBLEM_TARGET} unit="solved" id="lg-prob" />
            </dl>
          </section>

          <AssignmentToday state={state} today={today} open={goProblems} />

          <ReadinessCard state={state} today={today} goPhase={goPhase} />

          {next && (
            <section>
              <Heading aside={short(next.date)}>Next stop</Heading>
              <button onClick={() => goDay(next.date)} className="sheet flex w-full gap-4 px-5 py-4 text-left transition-transform active:scale-[0.99]">
                <span className="mt-1 size-3.5 shrink-0 rounded-full" style={{ boxShadow: `inset 0 0 0 3px ${phaseStyle(next.phase).color}` }} />
                <span className="min-w-0">
                  <span className="block font-bold leading-snug">{next.course}</span>
                  {next.stretch && <span className="mt-1 block text-[14px] leading-snug text-soft">{next.stretch}</span>}
                </span>
              </button>
            </section>
          )}
        </div>
      </div>

      <details className="sheet group px-5">
        <summary className="flex cursor-pointer list-none items-center justify-between py-5 text-[19px] font-bold tracking-[-0.025em]">
          Daily habits
          <span className="flex items-center gap-2 text-[13px] font-semibold text-soft">
            {HABITS.length}
            <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" className="transition-transform duration-300 group-open:rotate-180" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </span>
        </summary>
        <ul className="grid pb-2 sm:grid-cols-2 sm:gap-x-8">
          {HABITS.map((h) => (
            <li key={h} className="flex gap-3 border-t border-rule py-3 text-[15px] leading-snug">
              <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-faint" />
              {h}
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

/** A station name set like a map label: charcoal type on a short run of its line color. */
function StationName({ name, color }: { name: string; color: string }) {
  return (
    <span className="underline decoration-[0.11em] underline-offset-[0.14em] [text-decoration-skip-ink:none]" style={{ textDecorationColor: color }}>
      {name}
    </span>
  );
}

/* ---------- up next ---------- */

function UpNext({
  action,
  today,
  toggle,
  goDay,
  goProblems,
  markSolved,
  startMock,
}: {
  action: NextAction;
  today: string;
  toggle: (date: string, part: Part) => void;
  goDay: (date: string) => void;
  goProblems: () => void;
  markSolved: (id: string) => void;
  startMock: () => void;
}) {
  const root = useRef<HTMLElement>(null);
  const key =
    action.kind === "retry" ? `retry-${action.problem.id}` : action.kind === "clear" ? "clear" : `${action.day.date}-${action.part}`;
  const prevKey = useRef(key);

  // when the next action changes, the old one slides out of focus and the new one settles in
  useGSAP(
    () => {
      if (prevKey.current === key) return;
      prevKey.current = key;
      if (reducedMotion()) return;
      gsap.fromTo(".un-body", { opacity: 0, y: 10, filter: "blur(4px)" }, { opacity: 1, y: 0, filter: "blur(0px)", duration: DUR.slow, ease: EASE, clearProps: "filter" });
    },
    { dependencies: [key], scope: root },
  );

  let color = "var(--ink)";
  let label = "";
  let title = "";
  let meta = "";
  let primary: { text: string; run: (el: HTMLButtonElement) => void } | null = null;
  let secondary: { text: string; run: () => void } | null = null;

  if (action.kind === "today" || action.kind === "catchup" || action.kind === "ahead") {
    const { day, part, remaining } = action;
    color = phaseStyle(day.phase).color;
    label = partLabel(part);
    title = day[part]!;
    meta =
      action.kind === "today"
        ? remaining === 1
          ? "Last task today"
          : `${remaining} tasks left today`
        : action.kind === "catchup"
          ? `Catch up from ${short(day.date)}, ${remaining} ${remaining === 1 ? "task" : "tasks"} open`
          : `Get ahead on ${short(day.date)}`;
    primary = {
      text: "Mark done",
      run: (el) => {
        burst(el, [color, SIGNAL]);
        toggle(day.date, part);
      },
    };
    if (action.kind !== "today") secondary = { text: "Open day", run: () => goDay(day.date) };
    // a timed-mock task starts the mock; saving the mock ticks it off
    if (isMockText(title) && action.kind !== "ahead") {
      primary = { text: "Start mock", run: () => startMock() };
      secondary = { text: "Mark done", run: () => toggle(day.date, part) };
    }
  } else if (action.kind === "retry") {
    const pr = action.problem;
    color = PROBLEMS_COLOR;
    label = "Retry";
    title = pr.name;
    meta = `${pr.platform}, logged ${fmt(pr.date, { month: "short", day: "numeric" })}, ${pr.result.toLowerCase()}`;
    primary = {
      text: "Solved it",
      run: (el) => {
        burst(el, [color, SIGNAL, "var(--ok)"]);
        markSolved(pr.id);
      },
    };
    secondary = { text: "Open problems", run: goProblems };
  }

  return (
    <section ref={root} aria-label="Up next" className="sheet relative overflow-hidden p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-[19px] font-bold tracking-[-0.025em]">Up next</h2>
        {action.kind === "today" && <span className="text-[13px] font-semibold text-soft">{short(today)}</span>}
      </div>
      <div className="un-body mt-3">
        {action.kind === "clear" ? (
          <>
            <p className="text-[22px] font-bold leading-snug tracking-[-0.03em]">All caught up.</p>
            <p className="mt-1 text-[15px] text-soft">Every stop is checked off through the end of the line. Enjoy the view.</p>
          </>
        ) : (
          <>
            <p className="flex items-center gap-2 text-[13px] font-semibold" style={{ color }}>
              <span className="size-2 rounded-full" style={{ background: color }} />
              {label}
            </p>
            <p className="mt-1.5 text-[22px] font-bold leading-[1.2] tracking-[-0.03em]">{title}</p>
            <p className="mt-1.5 text-[14px] font-medium text-soft">{meta}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {primary && (
                <button
                  onClick={(e) => primary!.run(e.currentTarget)}
                  className="cobalt inline-flex items-center gap-2 rounded-full px-5 py-3 text-[15px] font-semibold transition-transform active:scale-[0.97]"
                >
                  <Icon size={16} width={2.6}>
                    <path d="M5 12.5l4.5 4.5L19 7.5" />
                  </Icon>
                  {primary.text}
                </button>
              )}
              {secondary && (
                <button
                  onClick={secondary.run}
                  className="raised inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-[15px] font-semibold text-accent-ink transition-transform active:scale-[0.97]"
                >
                  {secondary.text}
                  <Icon size={15}>{icons.arrow}</Icon>
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </section>
  );
}

/* ---------- week strip ---------- */

function WeekStrip({ state, today, goDay, openReview }: { state: State; today: string; goDay: (date: string) => void; openReview: () => void }) {
  const cells = week(state, today);
  const done = cells.filter((c) => c.state === "done").length;
  const planned = cells.filter((c) => c.day).length;
  return (
    <section aria-label="This week">
      <Heading
        aside={
          <button onClick={openReview} className="group inline-flex items-center gap-1 rounded-full text-soft transition-colors hover:text-ink">
            {done} of {planned} stops
            <span className="font-semibold text-accent-ink">Review</span>
            <svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" className="text-accent-ink transition-transform group-hover:translate-x-0.5" aria-hidden>
              <path d="M9 6l6 6-6 6" />
            </svg>
          </button>
        }
      >
        This week
      </Heading>
      <ol className="sheet grid grid-cols-7 gap-1 p-2.5">
        {cells.map((c) => {
          const color = c.day ? phaseStyle(c.day.phase).color : "var(--faint)";
          const isToday = c.date === today;
          const label = `${fmt(c.date, { weekday: "long", month: "short", day: "numeric" })}: ${
            c.state === "rest" ? "no stop" : c.state === "today" ? "today" : c.state
          }`;
          return (
            <li key={c.date}>
              <button
                disabled={!c.day}
                onClick={() => c.day && goDay(c.date)}
                aria-label={label}
                className={`flex w-full flex-col items-center gap-1.5 rounded-[18px] py-3 transition-colors ${
                  isToday ? "pressed" : c.day ? "hover:bg-well/60" : ""
                }`}
              >
                <span className={`text-[11px] font-semibold uppercase tracking-[0.12em] ${isToday ? "text-accent-ink" : "text-soft"}`}>
                  {fmt(c.date, { weekday: "narrow" })}
                </span>
                <span className={`text-[15px] font-bold ${c.day ? "" : "text-faint"}`}>{fmt(c.date, { day: "numeric" })}</span>
                <WeekDot state={c.state} color={color} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function WeekDot({ state, color }: { state: string; color: string }) {
  if (state === "rest") return <span className="h-[3px] w-3 rounded-full bg-rule" />;
  if (state === "done")
    return (
      <span className="grid size-[18px] place-items-center rounded-full" style={{ background: color }}>
        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke={ON_COLOR} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    );
  if (state === "partial")
    return <span className="size-[18px] rounded-full" style={{ background: `conic-gradient(${color} 0 50%, color-mix(in srgb, ${color} 20%, transparent) 0)` }} />;
  if (state === "missed") return <span className="size-[18px] rounded-full" style={{ boxShadow: "inset 0 0 0 2px var(--danger)" }} />;
  if (state === "today") return <span className="size-[18px] rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${color}, 0 0 0 3px color-mix(in srgb, var(--signal) 70%, transparent)` }} />;
  return <span className="size-[18px] rounded-full" style={{ boxShadow: `inset 0 0 0 2px color-mix(in srgb, ${color} 40%, transparent)` }} />;
}

/* ---------- readiness ---------- */

function ReadinessCard({ state, today, goPhase }: { state: State; today: string; goPhase: (ph: Phase) => void }) {
  const r = readiness(state, today);
  if (!r) return null;
  const color = phaseStyle(r.station.phase).color;
  const pctv = Math.round(r.score * 100);
  return (
    <section aria-label={`${r.station.name} readiness`}>
      <Heading aside={r.daysAway > 0 ? `in ${r.daysAway} ${r.daysAway === 1 ? "day" : "days"}` : "now"}>
        {r.station.name} readiness
      </Heading>
      <button onClick={() => goPhase(r.station.phase)} className="sheet block w-full p-5 text-left transition-transform active:scale-[0.99]">
        <div className="flex items-baseline gap-2">
          <span className="text-[36px] font-bold leading-none tracking-[-0.045em]">
            <Count id={`ready-${r.station.name}`} value={pctv} />%
          </span>
          <span className="text-[14px] font-semibold text-soft">{pctv >= 80 ? "Ready to go" : pctv >= 40 ? "Building up" : "Early days"}</span>
        </div>
        <ul className="mt-4 space-y-3">
          {r.parts.map((part) => (
            <li key={part.label}>
              <div className="flex justify-between text-[13px] font-semibold">
                <span>{part.label}</span>
                <span className="text-soft">
                  {part.done}/{part.total}
                </span>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full" style={{ background: track(color) }}>
                <div
                  className="h-full origin-left rounded-full transition-transform duration-700 ease-out-expo will-change-transform"
                  style={{ background: color, transform: `scaleX(${part.total ? part.done / part.total : 0})` }}
                />
              </div>
            </li>
          ))}
        </ul>
      </button>
    </section>
  );
}

/* ---------- catch up ---------- */

function CatchUp({
  days,
  state,
  toggle,
  goPlan,
  goDay,
}: {
  days: Day[];
  state: State;
  toggle: (date: string, part: Part) => void;
  goPlan: () => void;
  goDay: (date: string) => void;
}) {
  const shown = days.slice(0, 3);
  return (
    <section aria-label="Catch up">
      <Heading
        aside={
          days.length > shown.length ? (
            <button onClick={goPlan} className="font-semibold text-accent-ink">
              All {days.length} on the line
            </button>
          ) : (
            `${days.length} ${days.length === 1 ? "stop" : "stops"}`
          )
        }
      >
        Catch up
      </Heading>
      <ul className="sheet divide-y divide-rule">
        {shown.map((d) => {
          const color = phaseStyle(d.phase).color;
          const c = state.checks[d.date] ?? {};
          return (
            <li key={d.date} className="flex items-center gap-3 px-4 py-3 sm:px-5">
              <button onClick={() => goDay(d.date)} className="min-w-0 flex-1 text-left">
                <span className="block text-[13px] font-semibold text-danger">{short(d.date)}</span>
                <span className="block truncate text-[15px] font-semibold">{d.course}</span>
              </button>
              <span className="flex shrink-0 gap-1.5">
                {partsOf(d).map((part) => (
                  <Check
                    key={part}
                    size={24}
                    on={!!c[part]}
                    color={color}
                    label={`${short(d.date)}, ${partLabel(part)}: ${d[part]}`}
                    onClick={() => toggle(d.date, part)}
                  />
                ))}
              </span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

function Legend({ label, color, value, of, unit, id }: { label: string; color: string; value: number; of: number; unit: string; id: string }) {
  return (
    <div>
      <dt className="text-[12px] font-semibold" style={{ color }}>
        {label}
      </dt>
      <dd className="text-[20px] font-bold leading-tight tracking-[-0.03em]">
        <Count id={id} value={value} />
        <span className="text-[14px] font-semibold text-soft">
          /{of} {unit}
        </span>
      </dd>
    </div>
  );
}

/* ---------- a day's three stops ---------- */

export function DayDetail({
  state,
  day,
  toggle,
  setNote,
  heading,
  next,
  aside,
}: Omit<Props, "today"> & { day: Day; heading?: React.ReactNode; next?: Day; aside?: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const color = phaseStyle(day.phase).color;
  const c = state.checks[day.date] ?? {};
  const done = isDone(day, state);
  const parts = PARTS.filter((p) => day[p.key]);
  const was = useRef(done);

  useGSAP(
    () => {
      if (done === was.current) return;
      was.current = done;
      const banner = root.current!.querySelector(".complete");
      if (done) {
        burst(root.current!.querySelector(".celebrate"), [color, SIGNAL, "var(--on-color)", color], "big");
        if (banner && !reducedMotion()) {
          gsap
            .timeline()
            .from(banner, { height: 0, opacity: 0, duration: DUR.slow, ease: EASE })
            .from(banner.querySelector(".seal"), { scale: 0, rotation: -60, duration: DUR.slow, ease: "back.out(1.8)" }, 0.12);
        }
      }
    },
    { dependencies: [done], scope: root },
  );

  return (
    <div ref={root} className="sheet overflow-hidden">
      {heading && (
        <div className="flex items-center justify-between gap-3 px-5 pt-5">
          <div className="min-w-0">
            <h2 className="text-[19px] font-bold tracking-[-0.025em]">{heading}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-[13px] font-semibold" style={{ color }}>
              <span className="flex items-center gap-1.5">
                <span className="size-2 rounded-full" style={{ background: color }} />
                {day.phase}
              </span>
              {day.assessment && (
                <span className="rounded-full px-2 py-0.5 text-[12px]" style={{ background: tint(color, 16) }}>
                  Assessment
                </span>
              )}
            </p>
          </div>
          {aside}
        </div>
      )}

      <ol className="relative px-5 pb-2 pt-3">
        <span aria-hidden className="absolute bottom-9 left-[33px] top-9 w-[3px] rounded-full" style={{ background: tint(color, 26) }} />
        {parts.map((p) => (
          <li key={p.key} className="relative flex gap-4 py-3">
            <Check on={!!c[p.key]} onClick={() => toggle(day.date, p.key)} color={color} label={`${p.label}: ${day[p.key]}`} />
            <div className="min-w-0 pt-0.5">
              <p className="text-[12px] font-semibold" style={{ color }}>
                {p.label}
              </p>
              <p
                className={`mt-0.5 text-[16px] leading-snug transition-[color,opacity] duration-300 ${
                  c[p.key] ? "text-soft line-through decoration-1" : "font-semibold"
                }`}
              >
                {day[p.key]}
              </p>
            </div>
          </li>
        ))}
      </ol>

      <span className="celebrate pointer-events-none block h-0 w-full" aria-hidden />

      <label className="block border-t border-rule px-5 py-3.5">
        <span className="sr-only">Notes for this day</span>
        <textarea
          value={state.notes[day.date] ?? ""}
          onChange={(e) => setNote(day.date, e.target.value)}
          placeholder="Notes: what clicked, what didn't"
          rows={2}
          className="w-full resize-none bg-transparent text-[15px] outline-none placeholder:text-soft"
        />
      </label>

      {done && (
        <div className="complete overflow-hidden" style={{ background: tint(color, 12) }}>
          <p className="flex items-center gap-2.5 px-5 py-3.5 text-[14px] font-bold" style={{ color }}>
            <span className="seal grid size-6 place-items-center rounded-full" style={{ background: color }}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke={ON_COLOR} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            {next ? `Stop complete. Next: ${short(next.date)}.` : "Stop complete."}
          </p>
        </div>
      )}
    </div>
  );
}
