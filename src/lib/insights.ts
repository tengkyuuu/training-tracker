/**
 * The "smart" layer: everything the app reasons about from the plan and your progress.
 * Pure functions, no React, so every screen reads the same answers.
 */
import { ASSESSMENTS, DAYS, GOALS, PROBLEMS_COLOR, START, phaseStyle, type Day, type Phase } from "./plan";
import { ASSIGNMENT, assignmentProgress } from "./assignment";
import { daysBetween } from "./dates";
import type { Part, Problem, State } from "./store";

export const PARTS: { key: Part; label: string }[] = [
  { key: "course", label: "Course" },
  { key: "stretch", label: "Stretch goal" },
  { key: "practice", label: "Practice" },
];

export const PROBLEM_TARGET = 40;
export const PROBLEM_TARGET_BY = "2027-01-15";

export function partsOf(d: Day): Part[] {
  return PARTS.filter((p) => !!d[p.key]).map((p) => p.key);
}

export function openParts(d: Day, s: State): Part[] {
  const c = s.checks[d.date] ?? {};
  return partsOf(d).filter((p) => !c[p]);
}

export function isDone(d: Day, s: State) {
  return openParts(d, s).length === 0;
}

export const partLabel = (p: Part) => PARTS.find((x) => x.key === p)!.label;

/* ---------- pace ---------- */

export type Pace = { done: number; expected: number; diff: number; label: string; tone: "ok" | "warn" | "bad" };

/**
 * Behind = past stops still open. Ahead = future stops already done.
 * Finishing today doesn't paper over a missed day: you're on track only with nothing left behind.
 */
export function pace(s: State, today: string): Pace {
  const done = DAYS.filter((d) => isDone(d, s)).length;
  const expected = DAYS.filter((d) => d.date < today).length;
  const behind = DAYS.filter((d) => d.date < today && !isDone(d, s)).length;
  const ahead = DAYS.filter((d) => d.date > today && isDone(d, s)).length;
  const diff = ahead - behind;
  if (behind > 0) return { done, expected, diff, label: `${behind} ${behind === 1 ? "stop" : "stops"} behind`, tone: behind > 2 ? "bad" : "warn" };
  if (ahead > 0) return { done, expected, diff, label: `${ahead} ${ahead === 1 ? "stop" : "stops"} ahead`, tone: "ok" };
  return { done, expected, diff, label: "On track", tone: "ok" };
}

/** Consecutive completed plan days, counting back from the latest one. Today only counts once it's done. */
export function streak(s: State, today: string) {
  const past = DAYS.filter((d) => d.date <= today).reverse();
  let n = 0;
  for (const d of past) {
    if (isDone(d, s)) n++;
    else if (d.date === today) continue;
    else break;
  }
  return n;
}

export function missedDays(s: State, today: string) {
  return DAYS.filter((d) => d.date < today && !isDone(d, s));
}

/* ---------- next action ---------- */

export type NextAction =
  | { kind: "today" | "catchup" | "ahead"; day: Day; part: Part; remaining: number }
  | { kind: "retry"; problem: Problem }
  | { kind: "clear" };

export function retryList(s: State, today: string) {
  return s.problems.filter((p) => p.result !== "Solved" && daysBetween(p.date, today) >= 3);
}

/** The one thing to do next: today's open task, then the oldest missed stop, then a retry, then get ahead. */
export function nextAction(s: State, today: string): NextAction {
  const day = DAYS.find((d) => d.date === today);
  if (day) {
    const open = openParts(day, s);
    if (open.length) return { kind: "today", day, part: open[0], remaining: open.length };
  }
  const missed = missedDays(s, today)[0];
  if (missed) {
    const open = openParts(missed, s);
    return { kind: "catchup", day: missed, part: open[0], remaining: open.length };
  }
  const retry = retryList(s, today)[0];
  if (retry) return { kind: "retry", problem: retry };
  const ahead = DAYS.find((d) => d.date > today && !isDone(d, s));
  if (ahead) {
    const open = openParts(ahead, s);
    return { kind: "ahead", day: ahead, part: open[0], remaining: open.length };
  }
  return { kind: "clear" };
}

/* ---------- problems ---------- */

export function problemPace(s: State, today: string) {
  const solved = s.problems.filter((p) => p.result === "Solved").length;
  const left = Math.max(0, PROBLEM_TARGET - solved);
  const daysLeft = daysBetween(today, PROBLEM_TARGET_BY);
  const needed = daysLeft > 0 ? left / daysLeft : left;
  const last7 = s.problems.filter((p) => p.result === "Solved" && daysBetween(p.date, today) < 7).length / 7;
  const onPace = left === 0 || last7 >= needed;
  return { solved, left, daysLeft, needed, last7, onPace };
}

/* ---------- readiness ---------- */

export type Readiness = {
  station: (typeof ASSESSMENTS)[number];
  daysAway: number;
  score: number;
  parts: { label: string; done: number; total: number }[];
};

/** How prepared you are for the next assessment: stops before it, problems (Codility), and milestones due by it. */
export function readiness(s: State, today: string): Readiness | null {
  const station = ASSESSMENTS.find((a) => a.end >= today);
  if (!station) return null;
  const prev = [...ASSESSMENTS].reverse().find((a) => a.end < station.start);
  const from = prev ? prev.end : START;

  const stops = DAYS.filter((d) => d.date > from && d.date < station.start && !d.assessment);
  const goals = GOALS.filter((g) => g.by <= station.end && g.by > from);
  const parts = [
    { label: "Stops before it", done: stops.filter((d) => isDone(d, s)).length, total: stops.length },
    { label: "Milestones due", done: goals.filter((g) => s.goals[g.id] === "Done").length, total: goals.length },
  ];
  if (station.name === "Codility") {
    const solved = s.problems.filter((p) => p.result === "Solved").length;
    parts.splice(1, 0, { label: "Problems solved", done: Math.min(solved, PROBLEM_TARGET), total: PROBLEM_TARGET });
    const planned = DAYS.filter((d) => d.date < station.start && /timed mock/i.test(`${d.stretch ?? ""} ${d.practice ?? ""}`)).length;
    const mocks = Object.values(s.mocks ?? {}).filter((m) => m.saved && m.date < station.start).length;
    if (planned) parts.splice(2, 0, { label: "Timed mocks", done: Math.min(mocks, planned), total: planned });
  }
  const scored = parts.filter((p) => p.total > 0);
  const score = scored.length ? scored.reduce((a, p) => a + p.done / p.total, 0) / scored.length : 0;
  return { station, daysAway: daysBetween(today, station.start), score, parts };
}

/* ---------- week ---------- */

export type WeekCell = { date: string; day?: Day; state: "done" | "partial" | "missed" | "today" | "upcoming" | "rest" };

/** Monday to Sunday around today, each day with its plan stop and state. */
export function week(s: State, today: string): WeekCell[] {
  const t = new Date(today + "T00:00:00");
  const monday = new Date(t);
  monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const day = DAYS.find((x) => x.date === date);
    if (!day) return { date, state: "rest" };
    const open = openParts(day, s).length;
    const total = partsOf(day).length;
    const state: WeekCell["state"] =
      open === 0 ? "done" : date === today ? "today" : date < today ? (open < total ? "partial" : "missed") : open < total ? "partial" : "upcoming";
    return { date, day, state };
  });
}

/* ---------- milestones ---------- */

export type GoalInsight = {
  /** Progress the tracker can see for this milestone, if any. */
  evidence: { done: number; total: number; unit: string } | null;
  daysLeft: number;
  /** Where the evidence should be by now if you were on schedule (0..1). */
  expected: number;
  flag: "overdue" | "risk" | "ready" | "started" | null;
  /** The phase color of what feeds it. */
  color: string;
};

type GoalLink = { phase?: Phase; part?: Part; problems?: true; assignment?: true; unit: string };

/** What on the line counts toward each milestone. */
const GOAL_LINKS: Record<string, GoalLink> = {
  g14: { assignment: true, unit: "problems" },
  g1: { phase: "Java Core", part: "course", unit: "courses" },
  g2: { problems: true, unit: "solved" },
  g3: { phase: "Java Core", unit: "Java Core stops" },
  g4: { phase: "Codility", unit: "Codility stops" },
  g5: { phase: "Spring", unit: "Spring stops" },
  g6: { phase: "Microservices", unit: "Microservices stops" },
  g7: { phase: "Microservices", unit: "Microservices stops" },
  g8: { phase: "FED Core", unit: "FED stops" },
  g9: { phase: "React", unit: "React stops" },
  g10: { phase: "React", unit: "React stops" },
  g11: { phase: "React", unit: "React stops" },
  g12: { phase: "AI + Comms", unit: "AI + Comms stops" },
};

export function goalInsight(g: (typeof GOALS)[number], s: State, today: string): GoalInsight {
  const status = s.goals[g.id] ?? "Not started";
  const daysLeft = daysBetween(today, g.by);
  const link = GOAL_LINKS[g.id];
  let evidence: GoalInsight["evidence"] = null;
  let expected = 0;

  if (link?.assignment) {
    const a = assignmentProgress(s, today);
    evidence = { done: a.done, total: a.total, unit: link.unit };
    expected = Math.min(1, Math.max(0, daysBetween(ASSIGNMENT.from, today) / daysBetween(ASSIGNMENT.from, g.by)));
  } else if (link?.problems) {
    const solved = s.problems.filter((p) => p.result === "Solved").length;
    evidence = { done: Math.min(solved, PROBLEM_TARGET), total: PROBLEM_TARGET, unit: link.unit };
    const span = daysBetween(START, g.by);
    expected = Math.min(1, Math.max(0, daysBetween(START, today) / span));
  } else if (link?.phase) {
    const days = DAYS.filter((d) => d.phase === link.phase && d.date <= g.by && (!link.part || d[link.part]));
    if (days.length) {
      const done = days.filter((d) => (link.part ? !!s.checks[d.date]?.[link.part] : isDone(d, s))).length;
      evidence = { done, total: days.length, unit: link.unit };
      expected = days.filter((d) => d.date < today).length / days.length;
    }
  }

  const ratio = evidence ? evidence.done / evidence.total : 0;
  let flag: GoalInsight["flag"] = null;
  if (status !== "Done") {
    if (daysLeft < 0) flag = "overdue";
    else if (evidence && ratio >= 1) flag = "ready";
    else if (evidence && daysLeft <= 7 && ratio < expected - 0.15) flag = "risk";
    else if (status === "Not started" && evidence && evidence.done > 0) flag = "started";
  }
  const color = link?.problems || link?.assignment ? PROBLEMS_COLOR : link?.phase ? phaseStyle(link.phase).color : "var(--soft)";
  return { evidence, daysLeft, expected, flag, color };
}

/* ---------- problems ---------- */

export function problemStats(s: State, today: string) {
  const all = s.problems;
  const pp = problemPace(s, today);

  // last 14 days, oldest first
  const days = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(today + "T00:00:00");
    d.setDate(d.getDate() - (13 - i));
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const logged = all.filter((p) => p.date === date);
    return { date, solved: logged.filter((p) => p.result === "Solved").length, other: logged.filter((p) => p.result !== "Solved").length };
  });

  // when you'll reach the target at your 7-day rate
  let eta: string | null = null;
  if (pp.left > 0 && pp.last7 > 0) {
    const d = new Date(today + "T00:00:00");
    d.setDate(d.getDate() + Math.ceil(pp.left / pp.last7));
    eta = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  const rate = all.length ? all.filter((p) => p.result === "Solved").length / all.length : 0;

  const byTopic = new Map<string, { topic: string; total: number; solved: number }>();
  for (const p of all) {
    const key = p.topic.trim().toLowerCase();
    if (!key) continue;
    const t = byTopic.get(key) ?? { topic: p.topic.trim(), total: 0, solved: 0 };
    t.total++;
    if (p.result === "Solved") t.solved++;
    byTopic.set(key, t);
  }
  const topics = [...byTopic.values()];
  const weak = topics
    .filter((t) => t.solved < t.total)
    .sort((a, b) => a.solved / a.total - b.solved / b.total || b.total - a.total)
    .slice(0, 3);

  const platforms = (["Codility", "LeetCode", "CodingBat"] as const).map((name) => ({
    name,
    count: all.filter((p) => p.platform === name).length,
  }));

  const timed = all.filter((p) => p.minutes);
  const avg = timed.length ? Math.round(timed.reduce((a, p) => a + (p.minutes ?? 0), 0) / timed.length) : null;

  return { ...pp, days, eta, rate, weak, topics: topics.length, platforms, avg, total: all.length };
}

/** A problem with this name that's already in your log, newest first. */
export function findLogged(s: State, name: string) {
  const key = name.trim().toLowerCase();
  if (key.length < 3) return null;
  return [...s.problems].sort((a, b) => b.date.localeCompare(a.date)).find((p) => p.name.trim().toLowerCase() === key) ?? null;
}
