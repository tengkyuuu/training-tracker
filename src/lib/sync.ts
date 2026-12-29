/**
 * Sync model shared by the browser and the server.
 *
 * Progress is stored as a flat map of small entries, one per checkmark, note, milestone and
 * problem. Each entry carries a timestamp, and merging keeps the newer entry per key
 * (last-writer-wins per field). So ticking one course on the phone never undoes another
 * ticked on the laptop, and both devices converge to the same state in any order.
 * Deletions are kept as entries with no value (tombstones) so they sync too.
 */
import type { GoalStatus } from "./plan";
import type { Mock, Part, Problem, Profile, State } from "./store";

export type Entry = { t: number; v: string | null };
export type Doc = Record<string, Entry>;

export const EMPTY_STATE: State = { courses: {}, checks: {}, notes: {}, goals: {}, problems: [], mocks: {}, profile: {} };

/* ---------- keys ---------- */

const DATE = String.raw`\d{4}-\d{2}-\d{2}`;
export const KEY_RE = new RegExp(String.raw`^(k\|[a-z0-9-]{1,40}|c\|${DATE}\|(course|stretch|practice)|n\|${DATE}|g\|g\d{1,3}|[pm]\|[\w-]{1,64}|u\|(name|role|team|location|about|photo))$`);
export const MAX_VALUE = 20_000;
export const MAX_ENTRIES = 5_000;

/* ---------- state <-> entries ---------- */

export function flatten(s: State): Record<string, string> {
  const out: Record<string, string> = {};
  for (const [id, on] of Object.entries(s.courses ?? {})) out[`k|${id}`] = on ? "1" : "0";
  for (const [date, parts] of Object.entries(s.checks ?? {}))
    for (const [part, on] of Object.entries(parts ?? {})) if (on !== undefined) out[`c|${date}|${part}`] = on ? "1" : "0";
  for (const [date, note] of Object.entries(s.notes ?? {})) out[`n|${date}`] = JSON.stringify(note);
  for (const [id, g] of Object.entries(s.goals ?? {})) out[`g|${id}`] = JSON.stringify(g);
  for (const p of s.problems ?? []) out[`p|${p.id}`] = JSON.stringify(p);
  for (const [id, m] of Object.entries(s.mocks ?? {})) out[`m|${id}`] = JSON.stringify(m);
  for (const [field, v] of Object.entries(s.profile ?? {})) if (typeof v === "string" && v) out[`u|${field}`] = JSON.stringify(v);
  return out;
}

export function unflatten(doc: Doc): State {
  const s: State = { courses: {}, checks: {}, notes: {}, goals: {}, problems: [], mocks: {}, profile: {} };
  const problems: { p: Problem; t: number }[] = [];
  for (const [key, e] of Object.entries(doc)) {
    if (e.v === null) continue;
    const [kind, a, b] = key.split("|");
    try {
      if (kind === "k") s.courses[a] = e.v === "1";
      else if (kind === "c") s.checks[a] = { ...s.checks[a], [b as Part]: e.v === "1" };
      else if (kind === "n") s.notes[a] = JSON.parse(e.v);
      else if (kind === "g") s.goals[a] = JSON.parse(e.v) as GoalStatus;
      else if (kind === "p") problems.push({ p: JSON.parse(e.v), t: e.t });
      else if (kind === "u") s.profile[a as keyof Profile] = JSON.parse(e.v);
      else if (kind === "m") s.mocks[a] = JSON.parse(e.v) as Mock;
    } catch {
      // a malformed entry is skipped rather than breaking the app
    }
  }
  s.problems = problems.sort((x, y) => x.p.date.localeCompare(y.p.date) || x.t - y.t).map((x) => x.p);
  return s;
}

/* ---------- clock ---------- */

/**
 * A hybrid clock: wall time, but never behind anything already seen. If a device's clock runs
 * slow, its next edit still sorts after the change it just received instead of losing to it.
 */
let last = 0;
export function observe(doc: Doc) {
  for (const e of Object.values(doc)) if (e.t > last) last = e.t;
}
export function tick() {
  last = Math.max(Date.now(), last + 1);
  return last;
}

/** Entries that changed between two states, stamped now. Removed keys become tombstones. */
export function diff(prev: Record<string, string>, next: Record<string, string>): Doc {
  const out: Doc = {};
  for (const [k, v] of Object.entries(next)) if (prev[k] !== v) out[k] = { t: tick(), v };
  for (const k of Object.keys(prev)) if (!(k in next)) out[k] = { t: tick(), v: null };
  return out;
}

/* ---------- merge ---------- */

/** Wire/storage encoding: "t|=value" or "t|~" for a deletion. Also the tie-break order. */
export const encode = (e: Entry) => `${e.t}|${e.v === null ? "~" : "=" + e.v}`;
export function decode(s: string): Entry | null {
  const bar = s.indexOf("|");
  const t = Number(s.slice(0, bar));
  if (bar < 1 || !Number.isFinite(t)) return null;
  const rest = s.slice(bar + 1);
  return { t, v: rest === "~" ? null : rest.slice(1) };
}

export const newer = (a: Entry, b: Entry) => a.t > b.t || (a.t === b.t && encode(a) > encode(b));

/** Merge b into a, keeping the newer entry per key. Returns a new doc and whether anything changed. */
export function merge(a: Doc, b: Doc): { doc: Doc; changed: boolean } {
  let changed = false;
  const doc = { ...a };
  for (const [k, e] of Object.entries(b)) {
    if (!doc[k] || newer(e, doc[k])) {
      doc[k] = e;
      changed = true;
    }
  }
  return { doc, changed };
}

/** Import old (pre-sync) saved progress. Stamped at 1 so anything already synced wins a conflict. */
export function fromState(s: State): Doc {
  const doc: Doc = {};
  for (const [k, v] of Object.entries(flatten(s))) doc[k] = { t: 1, v };
  return doc;
}

/** Validate entries from the network. Drops anything malformed. */
export function clean(input: unknown, now = Date.now()): Doc {
  const out: Doc = {};
  if (!input || typeof input !== "object") return out;
  let n = 0;
  for (const [k, e] of Object.entries(input as Record<string, unknown>)) {
    if (++n > MAX_ENTRIES) break;
    if (!KEY_RE.test(k) || !e || typeof e !== "object") continue;
    const { t, v } = e as Entry;
    if (!Number.isSafeInteger(t) || t < 1 || t > now + 86_400_000) continue;
    if (v !== null && (typeof v !== "string" || v.length > MAX_VALUE)) continue;
    out[k] = { t, v };
  }
  return out;
}

/* ---------- sync codes ---------- */

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789"; // no 0/o, 1/l/i
export const CODE_RE = /^[a-hj-km-np-z2-9]{20}$/;

/** 20 characters from a 31-letter alphabet: about 99 bits, so codes can't be guessed. */
export function newCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(20));
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

export const normalizeCode = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "");
export const prettyCode = (c: string) => c.match(/.{1,5}/g)?.join("-") ?? c;
