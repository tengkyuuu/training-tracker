/**
 * The weekly review: what happened Monday to Sunday, worked out from the plan and your progress.
 * Pure, so the screen, the Sunday reminder and the AI coach note all read the same facts.
 */
import { ASSESSMENTS, DAYS, GOALS, START } from "./plan";
import { daysBetween } from "./dates";
import type { State } from "./store";
import { isDone, openParts, pace, partsOf, problemStats, readiness, streak } from "./insights";
import { MOCK_DAYS, mockScore } from "./mock";

const key = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const addDays = (k: string, n: number) => {
  const d = new Date(k + "T00:00:00");
  d.setDate(d.getDate() + n);
  return key(d);
};

/** Monday of the week that contains this date. */
export function mondayOf(k: string) {
  const d = new Date(k + "T00:00:00");
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return key(d);
}

export type Review = {
  from: string;
  to: string;
  /** true while the week is still running (to is in the future) */
  current: boolean;
  stops: { planned: number; done: number; open: { date: string; course: string; left: number; tasks: string[] }[] };
  tasks: { done: number; total: number };
  problems: { logged: number; solved: number; minutes: number; topics: string[]; unsolved: { name: string; topic: string }[] };
  mocks: { count: number; best: number | null };
  milestonesDue: { title: string; by: string; done: boolean }[];
  pace: string;
  streak: number;
  readiness: { station: string; score: number; daysAway: number } | null;
  nextWeek: { stops: number; assessments: string[]; mocks: number };
  wins: string[];
  slips: string[];
  focus: string[];
};

/** Review the week starting on this Monday, as of today. */
export function weekReview(s: State, today: string, monday = mondayOf(today)): Review {
  const from = monday;
  const to = addDays(monday, 6);
  const upTo = to < today ? to : today;
  const current = to >= today;

  const days = DAYS.filter((d) => d.date >= from && d.date <= upTo);
  const done = days.filter((d) => isDone(d, s));
  const open = days
    .filter((d) => !isDone(d, s) && d.date < today)
    .map((d) => ({ date: d.date, course: d.course, left: openParts(d, s).length, tasks: openParts(d, s).map((p) => d[p]!) }));
  const taskTotal = days.reduce((a, d) => a + partsOf(d).length, 0);
  const taskDone = days.reduce((a, d) => a + partsOf(d).filter((p) => s.checks[d.date]?.[p]).length, 0);

  const logged = s.problems.filter((p) => p.date >= from && p.date <= to);
  const solved = logged.filter((p) => p.result === "Solved");
  const topics = [...new Set(logged.map((p) => p.topic.trim()).filter(Boolean))];
  const minutes = logged.reduce((a, p) => a + (p.minutes ?? 0), 0);

  const mocks = Object.values(s.mocks ?? {}).filter((m) => m.saved && m.date >= from && m.date <= to);
  const best = mocks.length ? Math.max(...mocks.map(mockScore)) : null;

  const milestonesDue = GOALS.filter((g) => g.by >= from && g.by <= to).map((g) => ({
    title: g.title,
    by: g.by,
    done: s.goals[g.id] === "Done",
  }));

  const pc = pace(s, today);
  const r = readiness(s, today);
  const st = problemStats(s, today);

  const nFrom = addDays(to, 1);
  const nTo = addDays(to, 7);
  const nextWeek = {
    stops: DAYS.filter((d) => d.date >= nFrom && d.date <= nTo && !d.assessment).length,
    assessments: ASSESSMENTS.filter((a) => a.start <= nTo && a.end >= nFrom).map((a) => a.name),
    mocks: MOCK_DAYS.filter((d) => d >= nFrom && d <= nTo).length,
  };

  const wins: string[] = [];
  const slips: string[] = [];
  const focus: string[] = [];

  if (days.length && done.length === days.length) wins.push(`Every stop this week is done (${done.length} of ${days.length}).`);
  else if (done.length) wins.push(`${done.length} of ${days.length} stops done.`);
  if (solved.length) wins.push(`${solved.length} ${solved.length === 1 ? "problem" : "problems"} solved.${minutes ? ` ${minutes} minutes of problem practice logged in all.` : ""}`);
  if (best !== null) wins.push(`Best timed mock: ${best}%.`);
  const st7 = streak(s, today);
  if (st7 >= 3) wins.push(`${st7}-day streak.`);
  for (const m of milestonesDue.filter((m) => m.done)) wins.push(`Milestone reached: ${m.title}.`);

  if (open.length) slips.push(`${open.length} ${open.length === 1 ? "stop" : "stops"} still open from this week.`);
  const unsolved = logged.filter((p) => p.result !== "Solved");
  if (unsolved.length) slips.push(`${unsolved.length} ${unsolved.length === 1 ? "problem" : "problems"} not solved yet: ${unsolved.slice(0, 3).map((p) => p.name).join(", ")}.`);
  for (const m of milestonesDue.filter((m) => !m.done && m.by < today)) slips.push(`Milestone past due: ${m.title}.`);
  if (st.left > 0 && !st.onPace && st.daysLeft > 0 && daysBetween(START, today) >= 7) slips.push(`Problems are behind pace: ${st.needed.toFixed(1)} a day needed, ${st.last7.toFixed(1)} a day lately.`);

  if (open.length) focus.push(`Catch up on ${open[0].course} first.`);
  if (st.weak[0]) focus.push(`Practice ${st.weak[0].topic}, your lowest solve rate.`);
  if (nextWeek.mocks) focus.push(`${nextWeek.mocks} timed ${nextWeek.mocks === 1 ? "mock" : "mocks"} on the plan next week.`);
  if (nextWeek.assessments.length) focus.push(`${nextWeek.assessments.join(" and ")} next week. Rest the night before.`);
  else if (r && r.daysAway <= 14 && r.score < 0.8) {
    const weakest = [...r.parts].filter((p) => p.total).sort((a, b) => a.done / a.total - b.done / b.total)[0];
    if (weakest) focus.push(`${r.station.name} is ${r.daysAway} days out. Weakest area: ${weakest.label.toLowerCase()} (${weakest.done}/${weakest.total}).`);
  }
  if (!focus.length) focus.push(nextWeek.stops ? `${nextWeek.stops} stops next week.${st7 ? " Keep the streak going." : ""}` : "Enjoy the break.");

  return {
    from,
    to,
    current,
    stops: { planned: days.length, done: done.length, open },
    tasks: { done: taskDone, total: taskTotal },
    problems: {
      logged: logged.length,
      solved: solved.length,
      minutes,
      topics,
      unsolved: logged.filter((p) => p.result !== "Solved").slice(0, 5).map((p) => ({ name: p.name, topic: p.topic })),
    },
    mocks: { count: mocks.length, best },
    milestonesDue,
    pace: pc.label,
    streak: st7,
    readiness: r ? { station: r.station.name, score: Math.round(r.score * 100), daysAway: r.daysAway } : null,
    nextWeek,
    wins,
    slips,
    focus,
  };
}

/** Is there anything to review in this week? */
export const hasActivity = (r: Review) => r.stops.planned > 0 || r.problems.logged > 0;

