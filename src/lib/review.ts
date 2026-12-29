/**
 * The weekly review: what happened Monday to Sunday, worked out from the plan and your progress.
 * Pure, so the screen, the Sunday reminder and the AI coach note all read the same facts.
 */
import { ASSESSMENTS, BLOCKS, GOALS } from "./plan";
import type { State } from "./store";
import { blockName, doneIn, openItems, overdueBlocks, pace, problemStats, readiness } from "./insights";
import { mockScore } from "./mock";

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
  /** the course lists that run during this week */
  courses: { planned: number; done: number; open: { block: string; due: string; items: string[] }[] };
  problems: { logged: number; solved: number; minutes: number; topics: string[]; unsolved: { name: string; topic: string }[] };
  mocks: { count: number; best: number | null };
  milestonesDue: { title: string; by: string; done: boolean }[];
  pace: string;
  readiness: { station: string; score: number; daysAway: number } | null;
  nextWeek: { courses: number; assessments: string[] };
  wins: string[];
  slips: string[];
  focus: string[];
};

/** Review the week starting on this Monday, as of today. */
export function weekReview(s: State, today: string, monday = mondayOf(today)): Review {
  const from = monday;
  const to = addDays(monday, 6);
  const current = to >= today;

  const blocks = BLOCKS.filter((b) => b.start <= to && b.end >= from);
  const planned = blocks.reduce((a, b) => a + b.items.length, 0);
  const done = blocks.reduce((a, b) => a + doneIn(b, s), 0);
  const open = blocks
    .filter((b) => openItems(b, s).length)
    .map((b) => ({ block: blockName(b), due: b.end, items: openItems(b, s).map((i) => i.title) }));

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
    courses: BLOCKS.filter((b) => b.start >= nFrom && b.start <= nTo && !b.assessment).reduce((a, b) => a + openItems(b, s).length, 0),
    assessments: ASSESSMENTS.filter((a) => a.start <= nTo && a.end >= nFrom).map((a) => a.name),
  };

  const wins: string[] = [];
  const slips: string[] = [];
  const focus: string[] = [];

  if (planned && done === planned) wins.push("Everything on this week's course list is done.");
  else if (done) wins.push(`${done} of ${planned} on this week's course list done.`);
  if (solved.length) wins.push(`${solved.length} ${solved.length === 1 ? "problem" : "problems"} solved.${minutes ? ` ${minutes} minutes of problem practice logged in all.` : ""}`);
  if (best !== null) wins.push(`Best timed mock: ${best}%.`);
  for (const m of milestonesDue.filter((m) => m.done)) wins.push(`Milestone reached: ${m.title}.`);

  const late = open.filter((o) => o.due < today).reduce((a, o) => a + o.items.length, 0);
  if (late) slips.push(`${late} still open from this week's course list.`);
  const unsolved = logged.filter((p) => p.result !== "Solved");
  if (unsolved.length) slips.push(`${unsolved.length} ${unsolved.length === 1 ? "problem" : "problems"} not solved yet: ${unsolved.slice(0, 3).map((p) => p.name).join(", ")}.`);
  for (const m of milestonesDue.filter((m) => !m.done && m.by < today)) slips.push(`Milestone past due: ${m.title}.`);

  const behind = overdueBlocks(s, today)[0];
  if (behind) focus.push(`Catch up on ${openItems(behind, s)[0].title} first.`);
  if (st.weak[0]) focus.push(`Practice ${st.weak[0].topic}, your lowest solve rate.`);
  if (nextWeek.assessments.length) focus.push(`${nextWeek.assessments.join(" and ")} next week. Rest the night before.`);
  else if (r && r.daysAway <= 14 && r.score < 0.8) {
    const weakest = [...r.parts].filter((p) => p.total).sort((a, b) => a.done / a.total - b.done / b.total)[0];
    if (weakest) focus.push(`${r.station.name} is ${r.daysAway} days out. Weakest area: ${weakest.label} (${weakest.done}/${weakest.total}).`);
  }
  if (!focus.length) focus.push(nextWeek.courses ? `${nextWeek.courses} courses next week.` : "Enjoy the break.");

  return {
    from,
    to,
    current,
    courses: { planned, done, open },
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
    readiness: r ? { station: r.station.name, score: Math.round(r.score * 100), daysAway: r.daysAway } : null,
    nextWeek,
    wins,
    slips,
    focus,
  };
}

/** Is there anything to review in this week? */
export const hasActivity = (r: Review) => r.courses.planned > 0 || r.problems.logged > 0;

