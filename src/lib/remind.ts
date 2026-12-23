/**
 * Smart reminders: what each notification says, worked out from your progress.
 * A reminder is skipped when there's nothing useful to say (all done, a rest day, before the start).
 */
import { ASSESSMENTS, DAYS, START } from "./plan";
import { assignmentProgress } from "./assignment";
import { daysBetween } from "./dates";
import type { State } from "./store";
import { missedDays, openParts, pace, partLabel, retryList, streak } from "./insights";
import { isMockText } from "./mock";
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
    if (hw) return { title: "No stop today", body: hw, url: "/", tag: `morning-${today}` };
    const retry = retryList(s, today)[0];
    return retry
      ? { title: "Rest day", body: `If you have 20 minutes, retry ${retry.name}.`, url: "/", tag: `morning-${today}` }
      : null;
  }

  if (day.assessment) {
    return {
      title: `${station?.name ?? day.phase} assessment today`,
      body: clip(day.stretch ?? "Read every task first. Good luck."),
      url: "/",
      tag: `morning-${today}`,
    };
  }

  const open = openParts(day, s);
  // already done (maybe ahead of time)
  if (!open.length) return hw ? { title: "CodingBat today", body: hw, url: "/", tag: `morning-${today}` } : null;

  if ((["course", "stretch", "practice"] as const).some((p) => isMockText(day[p]))) {
    return {
      title: "Timed mock today",
      body: "Block out an hour. Unseen tasks, no AI. Start it from Today when you're ready.",
      url: "/",
      tag: `morning-${today}`,
    };
  }

  const pc = pace(s, today);
  const missed = missedDays(s, today).length;
  let body = `${end(clip(day.course, 70))} ${plural(open.length, "task")} today.`;
  if (missed) body += ` ${plural(missed, "stop")} to catch up too.`;
  else if (away !== null && away > 0 && away <= 7) body += ` ${station!.name} in ${plural(away, "day")}.`;
  if (hw) body += ` ${hw}`;
  return { title: pc.diff < 0 ? "Today, plus a catch-up" : "Today on the line", body, url: "/", tag: `morning-${today}` };
}

/** Evening: only if today still has open tasks. Leads with the streak when there's one to keep. */
export function eveningNote(s: State, today: string): Note | null {
  const day = DAYS.find((d) => d.date === today);
  if (!day || day.assessment) return null;
  const open = openParts(day, s);
  if (!open.length) return null;
  const st = streak(s, today);
  const first = open[0];
  const title = st > 0 ? `Keep your ${st + 1}-day streak` : `${plural(open.length, "task")} left today`;
  const body =
    open.length === 1
      ? `Last one (${partLabel(first).toLowerCase()}): ${end(clip(day[first]!, 70))}`
      : `Next (${partLabel(first).toLowerCase()}): ${end(clip(day[first]!, 60))} ${open.length - 1} more after that.`;
  return { title, body, url: "/", tag: `evening-${today}` };
}

/** Sunday: the week in one line, and a link to the full review. */
export function weeklyNote(s: State, today: string): Note | null {
  const r = weekReview(s, today);
  if (!r.stops.planned && !r.problems.logged) return null;
  const parts = [`${r.stops.done} of ${r.stops.planned} stops`];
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
