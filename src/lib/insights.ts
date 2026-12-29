/**
 * The "smart" layer: everything the app reasons about from the plan and your progress.
 * Pure functions, no React, so every screen reads the same answers.
 */
import { ASSESSMENTS, BLOCKS, DAYS, DAYS_OFF, GOALS, type Block, type Day, type Item, type Phase } from "./plan";
import { ASSIGNMENT, assignmentProgress } from "./assignment";
import { daysBetween } from "./dates";
import type { Part, Problem, State } from "./store";

/* ---------- what's done ---------- */

/**
 * Ticks from the earlier day-by-day plan that stand for one of Accenture's courses, so nothing you
 * finished is lost. An explicit tick or untick of the course always wins.
 */
const EARLIER: Record<string, [date: string, part: Part]> = {
  "w1-git": ["2026-12-19", "course"],
  "w1-env": ["2026-12-19", "course"],
  "w1-java11": ["2026-12-19", "course"],
  "w1-oop": ["2026-12-21", "course"],
  "w1-classes": ["2026-12-21", "course"],
  "w1-collections": ["2026-12-22", "course"],
  "w1-lists": ["2026-12-22", "course"],
  "w1-sets": ["2026-12-22", "course"],
  "w1-maps": ["2026-12-22", "course"],
  "w1-checkin": ["2026-12-23", "course"],
  "w2-exceptions": ["2026-12-26", "stretch"],
  "w2-generics": ["2026-12-28", "stretch"],
  "w2-jdbc": ["2026-12-29", "stretch"],
};

export function itemDone(id: string, s: State): boolean {
  const saved = s.courses?.[id];
  if (saved !== undefined) return saved;
  const was = EARLIER[id];
  return !!was && !!s.checks?.[was[0]]?.[was[1]];
}

export const openItems = (b: Block, s: State): Item[] => b.items.filter((i) => !itemDone(i.id, s));
export const blockDone = (b: Block, s: State) => openItems(b, s).length === 0;
export const doneIn = (b: Block, s: State) => b.items.length - openItems(b, s).length;

export const ITEM_TOTAL = BLOCKS.reduce((a, b) => a + b.items.length, 0);
export const itemsDone = (s: State) => BLOCKS.reduce((a, b) => a + doneIn(b, s), 0);

/** The block running on this date. Weekends inside a longer block count; days off between blocks don't. */
export const blockOn = (date: string) => BLOCKS.find((b) => b.start <= date && date <= b.end);
/** The block a date belongs to, or the one coming up. */
export const blockNear = (date: string) => BLOCKS.find((b) => b.end >= date) ?? BLOCKS[BLOCKS.length - 1];
export const nextBlock = (today: string) => BLOCKS.find((b) => b.start > today);
/** Blocks that ended with something still open. */
export const overdueBlocks = (s: State, today: string) => BLOCKS.filter((b) => b.end < today && !blockDone(b, s));

export const blockName = (b: Block) => (b.title.startsWith("Week") ? `${b.title}, ${b.phase}` : b.title);

/* ---------- pace ---------- */

export type Pace = { behind: number; ahead: number; label: string; tone: "ok" | "warn" | "bad" };

/** Behind = still open from a week that has ended. Ahead = already done from a week that hasn't started. */
export function pace(s: State, today: string): Pace {
  const behind = overdueBlocks(s, today).reduce((a, b) => a + openItems(b, s).length, 0);
  const ahead = BLOCKS.filter((b) => b.start > today).reduce((a, b) => a + doneIn(b, s), 0);
  if (behind) return { behind, ahead, label: `${behind} to catch up`, tone: behind > 2 ? "bad" : "warn" };
  if (ahead) return { behind, ahead, label: `${ahead} ahead`, tone: "ok" };
  return { behind, ahead, label: "On track", tone: "ok" };
}

/* ---------- next action ---------- */

export type NextAction =
  | { kind: "now" | "catchup" | "ahead"; block: Block; item: Item; remaining: number }
  | { kind: "retry"; problem: Problem }
  | { kind: "clear" };

export function retryList(s: State, today: string) {
  return s.problems.filter((p) => p.result !== "Solved" && daysBetween(p.date, today) >= 3);
}

/** The one thing to do next: this week's list, then anything left from past weeks, then a retry, then get ahead. */
export function nextAction(s: State, today: string): NextAction {
  const from = (kind: "now" | "catchup" | "ahead", block: Block | undefined): NextAction | null => {
    const open = block ? openItems(block, s) : [];
    return block && open.length ? { kind, block, item: open[0], remaining: open.length } : null;
  };
  const retry = retryList(s, today)[0];
  return (
    from("now", blockOn(today)) ??
    from("catchup", overdueBlocks(s, today)[0]) ??
    (retry ? { kind: "retry", problem: retry } : null) ??
    from("ahead", BLOCKS.find((b) => b.start > today && !b.assessment && !blockDone(b, s))) ?? { kind: "clear" }
  );
}

/* ---------- problems ---------- */

export function problemPace(s: State, today: string) {
  const solved = s.problems.filter((p) => p.result === "Solved");
  return { solved: solved.length, last7: solved.filter((p) => daysBetween(p.date, today) < 7).length / 7 };
}

/* ---------- readiness ---------- */

export type Readiness = {
  station: (typeof ASSESSMENTS)[number];
  daysAway: number;
  score: number;
  parts: { label: string; done: number; total: number }[];
};

/** How prepared you are for the next assessment: the courses before it, plus the CodingBat set for Codility. */
export function readiness(s: State, today: string): Readiness | null {
  const station = ASSESSMENTS.find((a) => a.end >= today);
  if (!station) return null;
  const prev = [...ASSESSMENTS].reverse().find((a) => a.end < station.start);
  const from = prev ? prev.end : "";

  const before = BLOCKS.filter((b) => b.start > from && b.end < station.start);
  const parts = [
    { label: "Courses before it", done: before.reduce((a, b) => a + doneIn(b, s), 0), total: before.reduce((a, b) => a + b.items.length, 0) },
  ];
  if (station.name === "Codility") {
    const a = assignmentProgress(s, today);
    parts.push({ label: "CodingBat assignment", done: a.done, total: a.total });
  }
  const scored = parts.filter((p) => p.total > 0);
  const score = scored.length ? scored.reduce((a, p) => a + p.done / p.total, 0) / scored.length : 0;
  return { station, daysAway: daysBetween(today, station.start), score, parts };
}

/* ---------- week ---------- */

export type WeekCell = { date: string; day?: Day; off?: string; state: "done" | "passed" | "missed" | "today" | "upcoming" | "rest" };

/** Monday to Sunday around today, each training day with the state of its block. */
export function week(s: State, today: string): WeekCell[] {
  const t = new Date(today + "T00:00:00");
  const monday = new Date(t);
  monday.setDate(t.getDate() - ((t.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const day = DAYS.find((x) => x.date === date);
    if (!day) return { date, off: DAYS_OFF[date], state: "rest" };
    const state: WeekCell["state"] = blockDone(day.block, s)
      ? "done"
      : date === today
        ? "today"
        : day.block.end < today
          ? "missed"
          : date < today
            ? "passed"
            : "upcoming";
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
};

/** The phases whose courses and exam count toward each milestone. */
const GOAL_PHASES: Record<string, Phase[]> = {
  g4: ["Java Core", "Codility"],
  g7: ["Microservices"],
  g8: ["FED Core"],
  g11: ["React"],
  g12: ["AI + Comms"],
};

export function goalInsight(g: (typeof GOALS)[number], s: State, today: string): GoalInsight {
  const status = s.goals[g.id] ?? "Not started";
  const daysLeft = daysBetween(today, g.by);
  let evidence: GoalInsight["evidence"] = null;
  let expected = 0;

  if (g.id === ASSIGNMENT.goal) {
    const a = assignmentProgress(s, today);
    evidence = { done: a.done, total: a.total, unit: "problems" };
    expected = Math.min(1, Math.max(0, daysBetween(ASSIGNMENT.from, today) / daysBetween(ASSIGNMENT.from, g.by)));
  } else if (GOAL_PHASES[g.id]) {
    const blocks = BLOCKS.filter((b) => GOAL_PHASES[g.id].includes(b.phase));
    const count = (list: Block[]) => list.reduce((a, b) => a + b.items.length, 0);
    evidence = { done: blocks.reduce((a, b) => a + doneIn(b, s), 0), total: count(blocks), unit: g.id === "g7" ? "parts" : "courses and exam" };
    if (g.id === "g12") evidence.unit = "courses";
    expected = count(blocks.filter((b) => b.end < today)) / evidence.total;
  }

  const ratio = evidence ? evidence.done / evidence.total : 0;
  let flag: GoalInsight["flag"] = null;
  if (status !== "Done") {
    if (daysLeft < 0) flag = "overdue";
    else if (evidence && ratio >= 1) flag = "ready";
    else if (evidence && daysLeft <= 7 && ratio < expected - 0.15) flag = "risk";
    else if (status === "Not started" && evidence && evidence.done > 0) flag = "started";
  }
  return { evidence, daysLeft, expected, flag };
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

  return { ...pp, days, rate, weak, topics: topics.length, platforms, avg, total: all.length };
}

/** A problem with this name that's already in your log, newest first. */
export function findLogged(s: State, name: string) {
  const key = name.trim().toLowerCase();
  if (key.length < 3) return null;
  return [...s.problems].sort((a, b) => b.date.localeCompare(a.date)).find((p) => p.name.trim().toLowerCase() === key) ?? null;
}
