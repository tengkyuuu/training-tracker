import "server-only";
import { once, readDoc, smembers } from "./kv";
import { listSubs, localNow, removeSub, send, toMinutes, type Sub } from "./push";
import { NOTE_FOR, type ReminderKind } from "./remind";
import { unflatten } from "./sync";

/** A late scheduler run still sends within this many minutes of the chosen time, never after. */
export const WINDOW = 120;
const WEEKLY_AT = "18:00";

/** Which reminders are due for this subscriber right now. */
export function dueKinds(s: Sub, at = Date.now()): { kind: ReminderKind; date: string }[] {
  const now = localNow(s.tz, at);
  const due = (t: string | null) => t !== null && now.minutes >= toMinutes(t) && now.minutes < toMinutes(t) + WINDOW;
  const out: { kind: ReminderKind; date: string }[] = [];
  if (due(s.prefs.morning)) out.push({ kind: "morning", date: now.date });
  if (due(s.prefs.evening)) out.push({ kind: "evening", date: now.date });
  if (s.prefs.weekly && now.sunday && due(WEEKLY_AT)) out.push({ kind: "weekly", date: now.date });
  return out;
}

export type TickReport = { codes: number; subs: number; sent: number; skipped: number; gone: number; failed: number };

/** Send every reminder that is due. Safe to run as often as you like: each one goes out once. */
export async function runTick(at = Date.now()): Promise<TickReport> {
  const r: TickReport = { codes: 0, subs: 0, sent: 0, skipped: 0, gone: 0, failed: 0 };
  const codes = await smembers("push:codes");

  for (const code of codes) {
    const subs = await listSubs(code);
    const ids = Object.keys(subs);
    if (!ids.length) continue;
    r.codes++;
    let state: ReturnType<typeof unflatten> | null = null;

    for (const id of ids) {
      r.subs++;
      const s = subs[id];
      for (const { kind, date } of dueKinds(s, at)) {
        if (!(await once(`push:sent:${code}:${id}:${date}:${kind}`, 60 * 60 * 48))) continue;
        state ??= unflatten(await readDoc(code));
        const note = NOTE_FOR[kind](state, date);
        if (!note) {
          r.skipped++;
          continue;
        }
        const res = await send(s, { ...note, kind });
        if (res === "sent") r.sent++;
        else if (res === "gone") {
          r.gone++;
          await removeSub(code, id);
          break;
        } else r.failed++;
      }
    }
  }
  return r;
}
