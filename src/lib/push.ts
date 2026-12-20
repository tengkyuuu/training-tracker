import "server-only";
import { createECDH, createHash, hkdfSync } from "node:crypto";
import { sendNotification, WebPushError, type PushSubscription } from "web-push";
import { hdel, hgetall, hset, sadd, serverSecret, srem } from "./kv";
import type { Note, ReminderKind } from "./remind";

/**
 * Web Push for reminders. The VAPID key pair is derived from a secret the server already has,
 * so there's nothing extra to configure (VAPID_PUBLIC_KEY / VAPID_PRIVATE_KEY override it).
 */
const b64u = (b: Buffer) => b.toString("base64url");
const N = BigInt("0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551"); // P-256 order

function deriveKeys() {
  if (process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY) {
    return { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY };
  }
  for (let i = 0; ; i++) {
    const d = Buffer.from(hkdfSync("sha256", serverSecret(), "training-line", `vapid-p256-${i}`, 32));
    const n = BigInt("0x" + d.toString("hex"));
    if (n === BigInt(0) || n >= N) continue;
    const ecdh = createECDH("prime256v1");
    ecdh.setPrivateKey(d);
    return { publicKey: b64u(ecdh.getPublicKey()), privateKey: b64u(d) };
  }
}

let keys: { publicKey: string; privateKey: string } | null = null;
export const vapid = () => (keys ??= deriveKeys());

const SUBJECT = process.env.VAPID_SUBJECT ?? "https://training-tracker-rho-weld.vercel.app";

/* ---------- subscriptions ---------- */

export type Prefs = { morning: string | null; evening: string | null; weekly: boolean };
export type Sub = { sub: PushSubscription; tz: string; prefs: Prefs; created: number };

export const DEFAULT_PREFS: Prefs = { morning: "08:30", evening: "20:00", weekly: true };
export const MAX_SUBS = 10;

const subsKey = (code: string) => `push:${code}`;
export const endpointId = (endpoint: string) => createHash("sha256").update(endpoint).digest("base64url").slice(0, 22);

// Only real push services, so the server never posts to an arbitrary address.
const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /^updates\.push\.services\.mozilla\.com$/,
  /^[\w-]+\.push\.services\.mozilla\.com$/,
  /^[\w-]+\.notify\.windows\.com$/,
  /^web\.push\.apple\.com$/,
  /^[\w-]+\.push\.apple\.com$/,
];
const B64U = /^[A-Za-z0-9_-]+={0,2}$/;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export function validTz(tz: unknown): tz is string {
  if (typeof tz !== "string" || tz.length > 64) return false;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

export function cleanSub(input: unknown): PushSubscription | null {
  const s = input as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } } | null;
  if (!s || typeof s.endpoint !== "string" || s.endpoint.length > 1024) return null;
  let url: URL;
  try {
    url = new URL(s.endpoint);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !PUSH_HOSTS.some((r) => r.test(url.hostname))) return null;
  const { p256dh, auth } = s.keys ?? {};
  if (typeof p256dh !== "string" || typeof auth !== "string") return null;
  if (!B64U.test(p256dh) || !B64U.test(auth) || p256dh.length > 128 || auth.length > 64) return null;
  return { endpoint: s.endpoint, keys: { p256dh, auth } };
}

export function cleanPrefs(input: unknown): Prefs {
  const p = (input ?? {}) as Partial<Record<keyof Prefs, unknown>>;
  const time = (v: unknown, d: string | null) => (v === null ? null : typeof v === "string" && TIME_RE.test(v) ? v : d);
  return {
    morning: time(p.morning, DEFAULT_PREFS.morning),
    evening: time(p.evening, DEFAULT_PREFS.evening),
    weekly: typeof p.weekly === "boolean" ? p.weekly : DEFAULT_PREFS.weekly,
  };
}

export async function listSubs(code: string): Promise<Record<string, Sub>> {
  const raw = await hgetall(subsKey(code));
  const out: Record<string, Sub> = {};
  for (const [id, v] of Object.entries(raw)) {
    try {
      out[id] = JSON.parse(v) as Sub;
    } catch {
      /* skip a bad record */
    }
  }
  return out;
}

export async function saveSub(code: string, s: Sub) {
  await hset(subsKey(code), endpointId(s.sub.endpoint), JSON.stringify(s));
  await sadd("push:codes", code);
}

export async function removeSub(code: string, id: string) {
  await hdel(subsKey(code), id);
  if (!Object.keys(await hgetall(subsKey(code))).length) await srem("push:codes", code);
}

/* ---------- sending ---------- */

export type SendResult = "sent" | "gone" | "failed";

export async function send(s: Sub, note: Note & { kind?: ReminderKind | "test" }): Promise<SendResult> {
  const { publicKey, privateKey } = vapid();
  try {
    await sendNotification(s.sub, JSON.stringify(note), {
      vapidDetails: { subject: SUBJECT, publicKey, privateKey },
      TTL: 60 * 60 * 6, // a reminder older than 6 hours isn't useful
      urgency: "normal",
      topic: note.tag.replace(/[^A-Za-z0-9_-]/g, "").slice(0, 32),
      timeout: 10_000,
    });
    return "sent";
  } catch (e) {
    if (e instanceof WebPushError && (e.statusCode === 404 || e.statusCode === 410)) return "gone";
    console.error("push failed", e instanceof WebPushError ? `${e.statusCode} ${e.body}` : e);
    return "failed";
  }
}

/* ---------- local time for a subscriber ---------- */

/** The date key and minutes after midnight, in a time zone. */
export function localNow(tz: string, at = Date.now()) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: tz,
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      weekday: "short",
      hourCycle: "h23",
    })
      .formatToParts(new Date(at))
      .map((p) => [p.type, p.value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    sunday: parts.weekday === "Sun",
  };
}

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
