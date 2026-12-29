/**
 * Smart reminders: what each notification says, worked out from your progress.
 * A reminder is skipped when there's nothing useful to say (all done, a day off, before the start).
 */
import { ASSESSMENTS, DAYS, DAYS_OFF, START } from "./plan";
import { assignmentProgress } from "./assignment";
import { daysBetween, fmt } from "./dates";
import type { State } from "./store";
import { blockName, openItems, pace, retryList } from "./insights";
import { weekReview } from "./review";

export type ReminderKind = "morning" | "evening" | "weekly";
export type Note = { title: string; body: string; url: string; tag: string };

const clip = (s: string, n = 90) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);
/** End a sentence without doubling up after a clipped "…". */
const end = (s: string) => (/[.!?…]$/.test(s) ? s : s + ".");
const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;

/** One line about the CodingBat assignment, while it's still open. */
function assignmentLine(s: State, today: string) {
  const a = assignmentProgress(s, today);
  if (!a.left || a.daysLeft < -7) return null;
  const due = a.daysLeft < 0 ? "overdue" : a.daysLeft === 0 ? "due today" : `${plural(a.daysLeft, "day")} to go`;
  return a.daysLeft > 0 ? `CodingBat: ${a.perDay} today, ${a.left} left, ${due}.` : `CodingBat: ${a.left} left, ${due}.`;
}

/** Morning: today's plan, framed by where you stand. */
export function morningNote(s: State, today: string): Note | null {
  if (today < START) return null;
  const day = DAYS.find((d) => d.date === today);
  const station = ASSESSMENTS.find((a) => a.end >= today);
  const away = station ? daysBetween(today, station.start) : null;

  const hw = assignmentLine(s, today);

  if (!day) {
    if (hw) return { title: DAYS_OFF[today] ?? "No training today", body: hw, url: "/", tag: `morning-${today}` };
    const retry = retryList(s, today)[0];
    return retry
      ? { title: DAYS_OFF[today] ?? "No training today", body: `If you have 20 minutes, retry ${retry.name}.`, url: "/", tag: `morning-${today}` }
      : null;
  }

  if (day.assessment) {
    return {
      title: `${station?.name ?? day.phase} assessment today`,
      body: "Read every task first. Good luck.",
      url: "/",
      tag: `morning-${today}`,
    };
  }

  const open = openItems(day.block, s);
  // already done (maybe ahead of time)
  if (!open.length) return hw ? { title: "CodingBat today", body: hw, url: "/", tag: `morning-${today}` } : null;

  const { behind } = pace(s, today);
  let body = `${end(clip(open[0].title, 70))} ${open.length} of ${day.block.items.length} left by ${fmt(day.block.end, { weekday: "short", month: "short", day: "numeric" })}.`;
  if (behind) body += ` ${behind} to catch up from earlier.`;
  else if (away !== null && away > 0 && away <= 7) body += ` ${station!.name} in ${plural(away, "day")}.`;
  if (hw) body += ` ${hw}`;
  return { title: blockName(day.block), body, url: "/", tag: `morning-${today}` };
}

/** Evening: only while this week's list still has something open. */
export function eveningNote(s: State, today: string): Note | null {
  const day = DAYS.find((d) => d.date === today);
  if (!day || day.assessment) return null;
  const open = openItems(day.block, s);
  if (!open.length) return null;
  const left = daysBetween(today, day.block.end);
  return {
    title: left === 0 ? `Last day of ${day.block.title}` : `${day.block.title}: ${open.length} left`,
    body: `Next: ${end(clip(open[0].title, 70))}${open.length > 1 ? ` ${open.length - 1} more after that.` : ""}`,
    url: "/",
    tag: `evening-${today}`,
  };
}

/** Sunday: the week in one line, and a link to the full review. */
export function weeklyNote(s: State, today: string): Note | null {
  const r = weekReview(s, today);
  if (!r.courses.planned && !r.problems.logged) return null;
  const parts = [`${r.courses.done} of ${r.courses.planned} courses`];
  if (r.problems.logged) parts.push(`${r.problems.solved} solved`);
  if (r.mocks.best !== null) parts.push(`mock ${r.mocks.best}%`);
  return {
    title: "Your week on the line",
    body: `${parts.join(", ")}. ${r.focus[0] ?? ""}`.trim(),
    url: "/?review=1",
    tag: `weekly-${r.from}`,
  };
}

export const NOTE_FOR: Record<ReminderKind, (s: State, today: string) => Note | null> = {
  morning: morningNote,
  evening: eveningNote,
  weekly: weeklyNote,
};
