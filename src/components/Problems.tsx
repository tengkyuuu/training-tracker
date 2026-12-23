"use client";

import { useRef, useState } from "react";
import { daysBetween, fmt, type Platform, type Problem, type Result, type State } from "@/lib/store";
import { burst } from "@/lib/motion";
import { PROBLEMS_COLOR, SIGNAL } from "@/lib/plan";
import { findLogged, problemStats } from "@/lib/insights";
import { Count, Heading, Icon, Pill, Rings, Segmented, icons } from "./ui";

const PLATFORMS = ["Codility", "LeetCode", "CodingBat"] as const;
const RESULTS = ["Solved", "With help", "Not yet"] as const;
const TARGET = 40;
const TARGET_BY = "2027-01-15";
const RED = PROBLEMS_COLOR;

const LOOK: Record<Result, string> = {
  Solved: "var(--ok)",
  "With help": "var(--warn)",
  "Not yet": "var(--danger)",
};

const field =
  "w-full rounded-[12px] border border-transparent pressed px-3.5 py-3 text-[16px] outline-none transition-[border-color,background-color] duration-200 placeholder:text-soft focus:border-accent focus:bg-panel";

export default function Problems({
  state,
  today,
  add,
  remove,
  setResult,
  mocks,
  assignment,
}: {
  state: State;
  today: string;
  add: (p: Problem) => void;
  remove: (id: string) => void;
  setResult: (id: string, r: Result) => void;
  /** the timed mocks card, rendered by the app so it can open the mock */
  mocks: React.ReactNode;
  assignment: React.ReactNode;
}) {
  const [name, setName] = useState("");
  const [platform, setPlatform] = useState<Platform>("Codility");
  const [result, setRes] = useState<Result>("Solved");
  const [minutes, setMinutes] = useState("");
  const [topic, setTopic] = useState("");
  const [learned, setLearned] = useState("");
  const [more, setMore] = useState(false);
  const [saved, setSaved] = useState("");
  const submitRef = useRef<HTMLButtonElement>(null);

  const list = [...state.problems].sort((a, b) => b.date.localeCompare(a.date));
  const st = problemStats(state, today);
  const solved = st.solved;
  const redo = state.problems.filter((p) => p.result !== "Solved" && daysBetween(p.date, today) >= 3);
  const dupe = findLogged(state, name);
  const by = fmt(TARGET_BY, { month: "short", day: "numeric" });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) return;
    add({
      id: crypto.randomUUID(),
      date: today,
      name: name.trim(),
      platform,
      topic: topic.trim(),
      minutes: minutes ? Number(minutes) : null,
      result,
      learned: learned.trim(),
    });
    const hitTarget = result === "Solved" && solved + 1 === TARGET;
    burst(submitRef.current, result === "Solved" ? [RED, SIGNAL, "var(--ok)"] : ["var(--warn)", "var(--faint)"], hitTarget ? "big" : "small");
    setSaved(name.trim());
    setName("");
    setMinutes("");
    setTopic("");
    setLearned("");
    setRes("Solved");
    setMore(false);
  }

  return (
    <div className="space-y-9">
      <header className="flex items-center gap-5 px-1 sm:gap-7">
        <div className="relative grid shrink-0 place-items-center">
          <Rings id="rings-problems" size={116} stroke={16} rings={[{ label: "Solved", value: solved / TARGET, color: RED }]} />
          <span className="absolute text-center leading-none">
            <Count id="problems-solved" value={solved} className="block text-[30px] font-bold tracking-[-0.03em]" />
            <span className="text-[12px] font-semibold text-soft">of {TARGET}</span>
          </span>
        </div>
        <div className="min-w-0">
          <h1 className="text-[32px] font-bold leading-[1.05] tracking-[-0.03em] sm:text-[44px]">Problems</h1>
          <p className="mt-1.5 text-[15px] font-semibold leading-snug text-soft">
            {st.left === 0
              ? `Target hit. Keep one or two a day to stay sharp.`
              : st.daysLeft > 0
                ? <>
                    <span className="text-ink">{st.needed.toFixed(1)} a day</span> gets you to {TARGET} by {by}. Your last 7 days:{" "}
                    <span className="text-ink">{st.last7.toFixed(1)} a day</span>.
                  </>
                : `${st.left} short of ${TARGET}. Keep going.`}
          </p>
          {st.left > 0 && st.daysLeft > 0 && (
            <div className="mt-3">
              {st.onPace ? (
                <Pill tone="ok" icon={<Icon size={14}>{icons.pace}</Icon>}>
                  On pace{st.eta ? `, about ${fmt(st.eta, { month: "short", day: "numeric" })}` : ""}
                </Pill>
              ) : (
                <Pill tone={st.solved === 0 ? "neutral" : "warn"} icon={<Icon size={14}>{icons.pace}</Icon>}>
                  {st.eta ? `At this pace: ${fmt(st.eta, { month: "short", day: "numeric" })}` : "Log your first solve to see a forecast"}
                </Pill>
              )}
            </div>
          )}
        </div>
      </header>

      {assignment}

      {st.total > 0 && <Stats st={st} />}

      <div className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-9 lg:grid-cols-2 lg:items-start">
        <section>
          <Heading>Log a problem</Heading>
          <form onSubmit={submit} className="sheet space-y-3 p-4 sm:p-5">
            <label className="block">
              <span className="sr-only">Problem name</span>
              <input
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSaved("");
                }}
                placeholder="Problem name, like BinaryGap"
                className={field}
              />
            </label>
            {dupe && (
              <p className="px-1 text-[13px] font-semibold text-soft">
                <Icon size={13}>{icons.retry}</Icon>{" "}
                Logged {fmt(dupe.date, { month: "short", day: "numeric" })} as{" "}
                <span className="font-bold" style={{ color: LOOK[dupe.result] }}>
                  {dupe.result.toLowerCase()}
                </span>
                . This counts as a retry.
              </p>
            )}
            <Segmented label="Platform" options={PLATFORMS} value={platform} onChange={setPlatform} />
            <Segmented label="Result" options={RESULTS} value={result} onChange={setRes} />
            {more ? (
              <>
                <div className="flex gap-2">
                  <input
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                    placeholder="Topic, like HashMap"
                    aria-label="Topic"
                    className={`${field} min-w-0 flex-1`}
                  />
                  <input
                    value={minutes}
                    onChange={(e) => setMinutes(e.target.value.replace(/\D/g, ""))}
                    inputMode="numeric"
                    placeholder="Minutes"
                    aria-label="Minutes"
                    className={`${field} !w-28`}
                  />
                </div>
                <textarea
                  value={learned}
                  onChange={(e) => setLearned(e.target.value)}
                  placeholder="What you learned"
                  aria-label="What you learned"
                  rows={2}
                  className={`${field} resize-none`}
                />
              </>
            ) : (
              <button
                type="button"
                onClick={() => setMore(true)}
                className="flex items-center gap-1.5 px-1 text-[15px] font-bold text-soft transition-colors hover:text-ink"
              >
                <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" aria-hidden>
                  <path d="M12 5v14M5 12h14" />
                </svg>
                Add topic, time and notes
              </button>
            )}
            <button
              ref={submitRef}
              type="submit"
              disabled={!name.trim()}
              className="w-full rounded-[14px] cobalt py-3.5 text-[16px] font-bold transition-[opacity,transform] active:scale-[0.98]"
            >
              Log problem
            </button>
            {saved && (
              <p role="status" className="text-center text-sm font-semibold text-soft">
                Logged {saved}.
              </p>
            )}
          </form>
        </section>

        <div className="space-y-9">
          {mocks}

          {st.weak.length > 0 && (
            <section>
              <Heading aside="Lowest solve rate">Practice next</Heading>
              <ul className="sheet divide-y divide-rule px-4">
                {st.weak.map((t) => (
                  <li key={t.topic} className="flex items-center justify-between gap-3 py-3">
                    <p className="min-w-0 truncate font-bold">{t.topic}</p>
                    <span className="shrink-0 text-sm font-semibold text-soft">
                      {t.solved} of {t.total} solved
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {redo.length > 0 && (
            <section>
              <Heading aside="Spaced retry, 3+ days on">Try these again</Heading>
              <ul className="sheet divide-y divide-rule px-4">
                {redo.map((p) => (
                  <li key={p.id} className="flex items-center justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold">{p.name}</p>
                      <p className="text-sm text-soft">
                        {p.platform}, {p.result.toLowerCase()} {daysBetween(p.date, today)} days ago
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        burst(e.currentTarget, [RED, SIGNAL, "var(--ok)"]);
                        setResult(p.id, "Solved");
                      }}
                      className="shrink-0 rounded-full cobalt px-3.5 py-1.5 text-sm font-bold transition-transform active:scale-95"
                    >
                      Mark solved
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section>
            <Heading aside={list.length ? `${list.length} total` : undefined}>History</Heading>
            {list.length ? (
              <ul className="sheet divide-y divide-rule px-4">
                {list.map((p) => (
                  <li key={p.id}>
                    <details className="group py-3">
                      <summary className="flex cursor-pointer list-none items-center gap-3">
                        <span className="size-2.5 shrink-0 rounded-full" style={{ background: LOOK[p.result] }} />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-bold">{p.name}</p>
                          <p className="text-sm text-soft">
                            {fmt(p.date, { month: "short", day: "numeric" })}, {p.platform}
                            {p.topic && `, ${p.topic}`}
                            {p.minutes ? `, ${p.minutes} min` : ""}
                          </p>
                        </div>
                        <span className="shrink-0 text-sm font-bold" style={{ color: LOOK[p.result] }}>
                          {p.result}
                        </span>
                      </summary>
                      <div className="mt-3 space-y-3 pl-5">
                        {p.learned && <p className="text-[15px]">{p.learned}</p>}
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex gap-1.5">
                            {RESULTS.map((r) => (
                              <button
                                key={r}
                                onClick={() => setResult(p.id, r)}
                                aria-pressed={p.result === r}
                                className={`rounded-full px-2.5 py-1 text-[13px] transition-colors ${
                                  p.result === r ? "cobalt font-bold" : "raised text-soft hover:text-ink"
                                }`}
                              >
                                {r}
                              </button>
                            ))}
                          </div>
                          <button onClick={() => remove(p.id)} className="text-[13px] font-semibold text-danger">
                            Delete
                          </button>
                        </div>
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="rounded-[22px] border-2 border-dashed border-rule px-5 py-7 text-center">
                <p className="font-bold">Nothing logged yet</p>
                <p className="mt-1 text-[15px] text-soft">Do Codility Lesson 1, BinaryGap, and log it here.</p>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

function Stats({ st }: { st: ReturnType<typeof problemStats> }) {
  const max = Math.max(1, ...st.days.map((d) => d.solved + d.other));
  return (
    <section aria-label="Your numbers" className="sheet grid gap-5 p-5 sm:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
      <div>
        <div className="flex items-baseline justify-between">
          <h2 className="text-[15px] font-bold">Last 14 days</h2>
          <span className="flex items-center gap-3 text-[12px] font-semibold text-soft">
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: RED }} /> Solved
            </span>
            <span className="flex items-center gap-1">
              <span className="size-2 rounded-full" style={{ background: `color-mix(in srgb, ${RED} 30%, transparent)` }} /> Other
            </span>
          </span>
        </div>
        <div className="mt-3 flex h-20 items-end gap-1" role="img" aria-label={`Problems logged per day over the last 14 days`}>
          {st.days.map((d, i) => {
            const total = d.solved + d.other;
            return (
              <div key={d.date} className="flex h-full flex-1 flex-col justify-end" title={`${fmt(d.date, { month: "short", day: "numeric" })}: ${d.solved} solved, ${d.other} other`}>
                <div className="flex flex-col overflow-hidden rounded-[4px] transition-[height] duration-700 ease-out-expo" style={{ height: `${(total / max) * 100}%` }}>
                  <span style={{ flex: d.other, background: `color-mix(in srgb, ${RED} 30%, transparent)` }} />
                  <span style={{ flex: d.solved, background: RED }} />
                </div>
                {total === 0 && <span className="h-[3px] rounded-full bg-rule" />}
                {i === 13 && <span className="sr-only">today</span>}
              </div>
            );
          })}
        </div>
        <div className="mt-1.5 flex justify-between text-[11px] font-semibold text-soft">
          <span>{fmt(st.days[0].date, { month: "short", day: "numeric" })}</span>
          <span>Today</span>
        </div>
      </div>
      <dl className="grid grid-cols-3 gap-3 sm:grid-cols-1 sm:gap-2.5">
        <Stat label="Solve rate" value={`${Math.round(st.rate * 100)}%`} />
        <Stat label="Avg time" value={st.avg ? `${st.avg} min` : "None"} />
        <Stat label="Split" value={st.platforms.filter((p) => p.count).map((p) => `${p.count} ${p.name}`).join(", ")} small />
      </dl>
    </section>
  );
}

function Stat({ label, value, small }: { label: string; value: string; small?: boolean }) {
  return (
    <div className="min-w-0 sm:flex sm:items-baseline sm:justify-between sm:gap-3">
      <dt className="text-[12px] font-semibold text-soft">{label}</dt>
      <dd className={`font-bold tracking-[-0.01em] ${small ? "text-[13px] leading-snug" : "text-[18px]"}`}>{value}</dd>
    </div>
  );
}
