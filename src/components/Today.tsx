"use client";

import { useRef } from "react";
import { ASSESSMENTS, DAYS_OFF, END, INK, LIGHT, MID, ON_COLOR, SIGNAL, START, tint, track, type Block, type Phase } from "@/lib/plan";
import { daysBetween, fmt, type State } from "@/lib/store";
import { DUR, EASE, burst, gsap, reducedMotion, useGSAP } from "@/lib/motion";
import {
  ITEM_TOTAL,
  blockDone,
  blockName,
  blockOn,
  doneIn,
  itemDone,
  itemsDone,
  nextAction,
  nextBlock,
  openItems,
  overdueBlocks,
  pace,
  readiness,
  week,
  type NextAction,
} from "@/lib/insights";
import { assignmentProgress } from "@/lib/assignment";
import { AssignmentToday } from "./Assignment";
import Route from "./Route";
import { Check, Count, Heading, Icon, Pill, Rings, icons } from "./ui";

type Props = {
  state: State;
  today: string;
  toggle: (id: string) => void;
  setNote: (date: string, v: string) => void;
};

/** "Jan 4 to 8", or one date when it is a single day. */
export const span = (b: { start: string; end: string }) => {
  const a = fmt(b.start, { month: "short", day: "numeric" });
  if (b.start === b.end) return a;
  return `${a} to ${fmt(b.end, b.start.slice(5, 7) === b.end.slice(5, 7) ? { day: "numeric" } : { month: "short", day: "numeric" })}`;
};

const short = (d: string) => fmt(d, { weekday: "short", month: "short", day: "numeric" });

export default function Today({
  goPhase,
  goDay,
  goProblems,
  markSolved,
  openReview,
  ...p
}: Props & {
  goPhase: (ph: Phase) => void;
  goDay: (date: string) => void;
  goProblems: () => void;
  markSolved: (id: string) => void;
  openReview: () => void;
}) {
  const { state, today } = p;
  const block = blockOn(today);
  const next = nextBlock(today);
  const off = DAYS_OFF[today];

  const station = ASSESSMENTS.find((a) => a.end >= today);
  const atStation = station && station.start <= today;
  const away = daysBetween(today, station ? station.start : END);

  const pc = pace(state, today);
  const hw = assignmentProgress(state, today);
  const late = overdueBlocks(state, today);
  const done = itemsDone(state);

  const rings = [
    ...(block ? [{ label: "This week", value: doneIn(block, state) / block.items.length, color: INK }] : []),
    { label: "All courses", value: done / ITEM_TOTAL, color: block ? MID : INK },
    { label: "CodingBat", value: hw.done / hw.total, color: block ? LIGHT : MID },
  ];

  return (
    <div className="space-y-8">
      <header className="px-1">
        <h1 className="max-w-[16ch] text-[38px] font-bold leading-[1.04] tracking-[-0.045em] sm:max-w-none sm:text-[52px]">
          {today < START ? (
            "The line opens on Dec 17."
          ) : today > END ? (
            "End of the line. You made it."
          ) : !station ? (
            away === 0 ? (
              "Last day of the line."
            ) : (
              <>
                <Count id="countdown" value={away} /> {away === 1 ? "day" : "days"} to the finish.
              </>
            )
          ) : atStation ? (
            <>
              You&rsquo;re at the <StationName name={station.name} /> station.
            </>
          ) : (
            <>
              <Count id="countdown" value={away} /> {away === 1 ? "day" : "days"} to the{" "}
              <StationName name={station.name} /> station.
            </>
          )}
        </h1>
        <div className="mt-5 flex flex-wrap gap-2">
          <Pill tone={pc.tone} icon={<Icon size={14}>{icons.pace}</Icon>}>
            {pc.label}
          </Pill>
          <Pill>
            {done} of {ITEM_TOTAL} done
          </Pill>
          {hw.left > 0 && (
            <Pill tone={hw.daysLeft < 0 ? "bad" : "neutral"} icon={<Icon size={14}>{icons.target}</Icon>}>
              {hw.daysLeft < 0 ? `CodingBat: ${hw.left} overdue` : `CodingBat: ${hw.perDay} a day`}
            </Pill>
          )}
        </div>
      </header>

      <section aria-label="Route" className="-mx-1 sm:mx-0">
        <Route today={today} state={state} goDay={goDay} />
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
          />

          <section aria-label="This week's courses">
            {block ? (
              <BlockDetail
                {...p}
                block={block}
                heading={blockName(block)}
                next={next}
                aside={
                  <div className="lg:hidden">
                    <Rings id="rings-mini" size={52} stroke={6} gap={2} rings={rings} />
                  </div>
                }
              />
            ) : (
              <div className="sheet px-5 py-5">
                <h2 className="text-head font-bold tracking-[-0.025em]">{off ?? "No training today"}</h2>
                <p className="mt-1 text-body text-soft">
                  {next
                    ? `Nothing on Accenture's calendar today. ${blockName(next)} starts ${short(next.start)}.`
                    : today < START
                      ? `Training starts ${short(START)}.`
                      : "Nothing left on Accenture's calendar."}
                </p>
              </div>
            )}
          </section>

          {late.length > 0 && <CatchUp blocks={late} state={state} goDay={goDay} />}
        </div>

        <div className="space-y-8">
          <section aria-label="Progress" className="sheet flex items-center gap-5 p-5">
            <Rings id="rings-main" size={124} stroke={14} rings={rings} />
            <dl className="min-w-0 flex-1 space-y-2.5">
              {block && <Legend label="This week" color={INK} value={doneIn(block, state)} of={block.items.length} unit="done" id="lg-week" />}
              <Legend label="All courses" color={block ? MID : INK} value={done} of={ITEM_TOTAL} unit="done" id="lg-line" />
              <Legend label="CodingBat" color={block ? LIGHT : MID} value={hw.done} of={hw.total} unit="solved" id="lg-prob" />
            </dl>
          </section>

          <AssignmentToday state={state} today={today} open={goProblems} />

          <ReadinessCard state={state} today={today} goPhase={goPhase} />

          {next && (
            <section>
              <Heading aside={span(next)}>Coming up</Heading>
              <button onClick={() => goDay(next.start)} className="sheet block w-full px-5 py-4 text-left transition-transform active:scale-[0.99]">
                <span className="block text-lead font-bold leading-snug">{blockName(next)}</span>
                <span className="mt-1.5 block space-y-1 text-note leading-snug text-soft">
                  {next.items.slice(0, 4).map((i) => (
                    <span key={i.id} className="block">
                      {i.title}
                    </span>
                  ))}
                  {next.items.length > 4 && <span className="block font-semibold">and {next.items.length - 4} more</span>}
                </span>
              </button>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}

/** A station name set like a map label, underlined in ink. */
function StationName({ name }: { name: string }) {
  return (
    <span className="underline decoration-[0.11em] underline-offset-[0.14em] [text-decoration-skip-ink:none]">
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
}: {
  action: NextAction;
  today: string;
  toggle: (id: string) => void;
  goDay: (date: string) => void;
  goProblems: () => void;
  markSolved: (id: string) => void;
}) {
  const root = useRef<HTMLElement>(null);
  const key =
    action.kind === "retry" ? `retry-${action.problem.id}` : action.kind === "clear" ? "clear" : action.item.id;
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

  let label = "";
  let title = "";
  let meta = "";
  let primary: { text: string; run: (el: HTMLButtonElement) => void } | null = null;
  let secondary: { text: string; run: () => void } | null = null;

  if (action.kind === "now" || action.kind === "catchup" || action.kind === "ahead") {
    const { block, item, remaining } = action;
    const more = remaining === 1 ? "last one on the list" : `${remaining} left on the list`;
    label = blockName(block);
    title = item.title;
    meta =
      action.kind === "now"
        ? `Due ${block.end === today ? "today" : short(block.end)}, ${more}`
        : action.kind === "catchup"
          ? `Catch up: was due ${short(block.end)}, ${more}`
          : `Get ahead: starts ${short(block.start)}`;
    primary = {
      text: "Mark done",
      run: (el) => {
        burst(el, [INK, SIGNAL]);
        toggle(item.id);
      },
    };
    if (action.kind !== "now") secondary = { text: "Open list", run: () => goDay(block.start) };
  } else if (action.kind === "retry") {
    const pr = action.problem;
    label = "Retry";
    title = pr.name;
    meta = `${pr.platform}, logged ${fmt(pr.date, { month: "short", day: "numeric" })}, ${pr.result.toLowerCase()}`;
    primary = {
      text: "Solved it",
      run: (el) => {
        burst(el, [INK, SIGNAL, MID]);
        markSolved(pr.id);
      },
    };
    secondary = { text: "Open problems", run: goProblems };
  }

  return (
    <section ref={root} aria-label="Up next" className="sheet relative overflow-hidden p-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-head font-bold tracking-[-0.025em]">Up next</h2>
        {action.kind === "now" && <span className="text-meta font-semibold text-soft">{short(today)}</span>}
      </div>
      <div className="un-body mt-3">
        {action.kind === "clear" ? (
          <>
            <p className="text-title font-bold leading-snug tracking-[-0.03em]">All caught up.</p>
            <p className="mt-1 text-body text-soft">Every course and assessment is checked off. Enjoy the view.</p>
          </>
        ) : (
          <>
            <p className="text-meta font-semibold text-soft">
              {label}
            </p>
            <p className="mt-1.5 text-title font-bold leading-[1.2] tracking-[-0.03em]">{title}</p>
            <p className="mt-1.5 text-note font-medium text-soft">{meta}</p>
            <div className="mt-5 flex flex-wrap gap-2.5">
              {primary && (
                <button
                  onClick={(e) => primary!.run(e.currentTarget)}
                  className="cobalt inline-flex items-center gap-2 rounded-full px-5 py-3 text-body font-semibold transition-transform active:scale-[0.97]"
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
                  className="raised inline-flex items-center gap-1.5 rounded-full px-5 py-3 text-body font-semibold text-accent-ink transition-transform active:scale-[0.97]"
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
  const block = blockOn(today);
  const off = cells.filter((c) => c.off).length;
  return (
    <section aria-label="This week">
      <Heading
        aside={
          <button onClick={openReview} className="group inline-flex items-center gap-1 rounded-full text-soft transition-colors hover:text-ink">
            {block ? `${doneIn(block, state)} of ${block.items.length} done` : off ? `${off} days off` : ""}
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
          const isToday = c.date === today;
          const label = `${fmt(c.date, { weekday: "long", month: "short", day: "numeric" })}: ${
            c.off ?? (c.state === "rest" ? "no training" : c.day!.block.label)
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
                <span className={`text-tiny font-semibold uppercase tracking-[0.12em] ${isToday ? "text-accent-ink" : "text-soft"}`}>
                  {fmt(c.date, { weekday: "narrow" })}
                </span>
                <span className={`text-body font-bold ${c.day ? "" : "text-faint"}`}>{fmt(c.date, { day: "numeric" })}</span>
                <WeekDot state={c.state} />
              </button>
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function WeekDot({ state }: { state: string }) {
  const color = INK;
  if (state === "rest") return <span className="h-[3px] w-3 rounded-full bg-rule" />;
  if (state === "done")
    return (
      <span className="grid size-[18px] place-items-center rounded-full" style={{ background: color }}>
        <svg viewBox="0 0 24 24" width="11" height="11" fill="none" stroke={ON_COLOR} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </span>
    );
  if (state === "passed") return <span className="grid size-[18px] place-items-center"><span className="size-2 rounded-full" style={{ background: LIGHT }} /></span>;
  if (state === "missed") return <span className="size-[18px] rounded-full" style={{ boxShadow: "inset 0 0 0 2px var(--danger)" }} />;
  if (state === "today") return <span className="size-[18px] rounded-full" style={{ boxShadow: `inset 0 0 0 2px ${color}, 0 0 0 3px color-mix(in srgb, var(--signal) 70%, transparent)` }} />;
  return <span className="size-[18px] rounded-full" style={{ boxShadow: `inset 0 0 0 2px color-mix(in srgb, ${color} 40%, transparent)` }} />;
}

/* ---------- readiness ---------- */

function ReadinessCard({ state, today, goPhase }: { state: State; today: string; goPhase: (ph: Phase) => void }) {
  const r = readiness(state, today);
  if (!r) return null;
  const color = INK;
  const pctv = Math.round(r.score * 100);
  return (
    <section aria-label={`${r.station.name} readiness`}>
      <Heading aside={r.daysAway > 0 ? `in ${r.daysAway} ${r.daysAway === 1 ? "day" : "days"}` : "now"}>
        {r.station.name} readiness
      </Heading>
      <button onClick={() => goPhase(r.station.phase)} className="sheet block w-full p-5 text-left transition-transform active:scale-[0.99]">
        <div className="flex items-baseline gap-2">
          <span className="text-[38px] font-bold leading-none tracking-[-0.045em]">
            <Count id={`ready-${r.station.name}`} value={pctv} />%
          </span>
          <span className="text-note font-semibold text-soft">{pctv >= 80 ? "Ready to go" : pctv >= 40 ? "Building up" : "Early days"}</span>
        </div>
        <ul className="mt-4 space-y-3">
          {r.parts.map((part) => (
            <li key={part.label}>
              <div className="flex justify-between text-meta font-semibold">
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

function CatchUp({ blocks, state, goDay }: { blocks: Block[]; state: State; goDay: (date: string) => void }) {
  const n = blocks.reduce((a, b) => a + openItems(b, state).length, 0);
  return (
    <section aria-label="Catch up">
      <Heading aside={`${n} open`}>Catch up</Heading>
      <ul className="sheet divide-y divide-rule">
        {blocks.map((b) => (
          <li key={b.id}>
            <button onClick={() => goDay(b.start)} className="flex w-full items-center gap-3 px-5 py-4 text-left">
              <span className="min-w-0 flex-1">
                <span className="block text-body font-semibold">{blockName(b)}</span>
                <span className="block text-meta font-semibold text-danger">Ended {short(b.end)}</span>
              </span>
              <span className="shrink-0 text-note font-semibold text-soft">
                {doneIn(b, state)}/{b.items.length}
              </span>
              <span className="text-soft">
                <Icon size={15}>{icons.arrow}</Icon>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function Legend({ label, color, value, of, unit, id }: { label: string; color: string; value: number; of: number; unit: string; id: string }) {
  return (
    <div>
      <dt className="flex items-center gap-1.5 text-tiny font-semibold text-soft">
        <span className="size-2 rounded-full" style={{ background: color }} aria-hidden />
        {label}
      </dt>
      <dd className="text-head font-bold leading-tight tracking-[-0.03em]">
        <Count id={id} value={value} />
        <span className="text-note font-semibold text-soft">
          /{of} {unit}
        </span>
      </dd>
    </div>
  );
}

/* ---------- a week's course list ---------- */

export function BlockDetail({
  state,
  block,
  toggle,
  setNote,
  heading,
  next,
  aside,
}: Omit<Props, "today"> & { block: Block; heading?: React.ReactNode; next?: Block; aside?: React.ReactNode }) {
  const root = useRef<HTMLDivElement>(null);
  const color = INK;
  const done = blockDone(block, state);
  // notes from the earlier day-by-day plan, kept readable under the week they belong to
  const until = nextBlock(block.start)?.start ?? "9999";
  const older = Object.entries(state.notes)
    .filter(([d, n]) => d > block.start && d < until && n.trim())
    .sort(([a], [b]) => a.localeCompare(b));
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
            <h2 className="text-head font-bold tracking-[-0.025em]">{heading}</h2>
            <p className="mt-1 flex flex-wrap items-center gap-2 text-meta font-semibold text-soft">
              {span(block)}
              {block.assessment && (
                <span className="rounded-full px-2 py-0.5 text-tiny" style={{ background: tint(color, 16) }}>
                  Assessment
                </span>
              )}
            </p>
          </div>
          {aside}
        </div>
      )}

      <ul className="px-5 pb-2 pt-3">
        {block.items.map((it) => {
          const on = itemDone(it.id, state);
          return (
            <li key={it.id} className="flex items-center gap-4 py-2.5">
              <Check on={on} onClick={() => toggle(it.id)} color={color} label={it.title} />
              <p className={`min-w-0 text-body leading-snug transition-colors duration-300 ${on ? "text-soft line-through decoration-1" : "font-semibold"}`}>{it.title}</p>
            </li>
          );
        })}
      </ul>
      {block.note && <p className="px-5 pb-3 text-note text-soft">{block.note}</p>}

      <span className="celebrate pointer-events-none block h-0 w-full" aria-hidden />

      <label className="block border-t border-rule px-5 py-3.5">
        <span className="sr-only">Notes for this week</span>
        <textarea
          value={state.notes[block.start] ?? ""}
          onChange={(e) => setNote(block.start, e.target.value)}
          placeholder="Notes: what clicked, what didn't"
          rows={2}
          className="w-full resize-none bg-transparent text-body outline-none placeholder:text-soft"
        />
      </label>

      {older.length > 0 && (
        <ul className="space-y-1.5 border-t border-rule px-5 py-3.5 text-note leading-snug text-soft">
          {older.map(([d, n]) => (
            <li key={d}>
              <span className="font-semibold text-ink">{fmt(d, { month: "short", day: "numeric" })}:</span> {n}
            </li>
          ))}
        </ul>
      )}

      {done && (
        <div className="complete overflow-hidden" style={{ background: tint(color, 12) }}>
          <p className="flex items-center gap-2.5 px-5 py-3.5 text-note font-bold" style={{ color }}>
            <span className="seal grid size-6 place-items-center rounded-full" style={{ background: color }}>
              <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke={ON_COLOR} strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            {next ? `List complete. Next: ${blockName(next)}, ${short(next.start)}.` : "List complete."}
          </p>
        </div>
      )}
    </div>
  );
}
