import { decode, encode, newer, type Doc } from "./sync";

/**
 * Storage for synced progress: one Redis hash per sync code, one field per entry.
 * Uses Upstash Redis over its REST API (the env vars the Vercel integration adds).
 * Without them, development falls back to memory; production reports sync as unavailable.
 */
const URL_ = process.env.KV_REST_API_URL ?? process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN ?? process.env.UPSTASH_REDIS_REST_TOKEN;
const TTL = 60 * 60 * 24 * 400; // kept 400 days after the last change

// SYNC_MEMORY=1 allows the in-memory store in a local production build, for testing
export const configured = Boolean(URL_ && TOKEN) || process.env.NODE_ENV !== "production" || process.env.SYNC_MEMORY === "1";

/**
 * Merge entries atomically on the server, keeping the newer value per field, and return the
 * whole doc. Done in one Lua script so two devices syncing at once can't overwrite each other.
 */
const MERGE = `
local key = KEYS[1]
for i = 1, #ARGV, 2 do
  local f, nv = ARGV[i], ARGV[i + 1]
  local cur = redis.call('HGET', key, f)
  local take = not cur
  if cur then
    local ct = tonumber(string.sub(cur, 1, string.find(cur, '|', 1, true) - 1))
    local nt = tonumber(string.sub(nv, 1, string.find(nv, '|', 1, true) - 1))
    take = nt > ct or (nt == ct and nv > cur)
  end
  if take then redis.call('HSET', key, f, nv) end
end
redis.call('EXPIRE', key, ${TTL})
return redis.call('HGETALL', key)
`;

async function redis(args: (string | number)[]) {
  const res = await fetch(URL_!, {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(args),
    cache: "no-store",
  });
  const json = (await res.json()) as { result?: unknown; error?: string };
  if (!res.ok || json.error) throw new Error(json.error ?? `Redis ${res.status}`);
  return json.result;
}

function toDoc(flat: string[]): Doc {
  const doc: Doc = {};
  for (let i = 0; i < flat.length; i += 2) {
    const e = decode(flat[i + 1]);
    if (e) doc[flat[i]] = e;
  }
  return doc;
}

// development fallback
const mem: Map<string, Map<string, string>> =
  ((globalThis as Record<string, unknown>).__syncMem as Map<string, Map<string, string>>) ?? new Map();
(globalThis as Record<string, unknown>).__syncMem = mem;

export async function mergeDoc(code: string, entries: Doc): Promise<Doc> {
  const key = `sync:${code}`;
  const args = Object.entries(entries).flatMap(([k, e]) => [k, encode(e)]);

  if (URL_ && TOKEN) {
    const flat = (await redis(["EVAL", MERGE, 1, key, ...args])) as string[];
    return toDoc(flat);
  }

  const h = mem.get(key) ?? new Map<string, string>();
  for (const [k, e] of Object.entries(entries)) {
    const cur = h.get(k);
    const curE = cur ? decode(cur) : null;
    if (!curE || newer(e, curE)) h.set(k, encode(e));
  }
  mem.set(key, h);
  return toDoc([...h.entries()].flat());
}

/* ---------- small helpers for reminders and reviews (same store, same fallback) ---------- */

const live = () => Boolean(URL_ && TOKEN);
type MemVal = { v: string; exp: number } | Map<string, string> | Set<string>;
const box: Map<string, MemVal> =
  ((globalThis as Record<string, unknown>).__kvMem as Map<string, MemVal>) ?? new Map();
(globalThis as Record<string, unknown>).__kvMem = box;
const memStr = (k: string) => {
  const e = box.get(k) as { v: string; exp: number } | undefined;
  if (e && e.exp && e.exp < Date.now()) box.delete(k);
  return box.get(k) as { v: string; exp: number } | undefined;
};
const memHash = (k: string) => (box.get(k) as Map<string, string>) ?? box.set(k, new Map()).get(k)!;
const memSet = (k: string) => (box.get(k) as Set<string>) ?? box.set(k, new Set()).get(k)!;

/** The whole synced doc for a code (empty if none). */
export async function readDoc(code: string): Promise<Doc> {
  const key = `sync:${code}`;
  if (live()) return toDoc(((await redis(["HGETALL", key])) as string[]) ?? []);
  return toDoc([...(mem.get(key)?.entries() ?? [])].flat());
}

export async function hset(key: string, field: string, value: string, ttl = TTL) {
  if (live()) {
    await redis(["HSET", key, field, value]);
    await redis(["EXPIRE", key, ttl]);
  } else memHash(key).set(field, value);
}
export async function hdel(key: string, field: string) {
  if (live()) await redis(["HDEL", key, field]);
  else memHash(key).delete(field);
}
export async function hgetall(key: string): Promise<Record<string, string>> {
  if (!live()) return Object.fromEntries(memHash(key));
  const flat = ((await redis(["HGETALL", key])) as string[]) ?? [];
  const out: Record<string, string> = {};
  for (let i = 0; i < flat.length; i += 2) out[flat[i]] = flat[i + 1];
  return out;
}
export async function sadd(key: string, member: string) {
  if (live()) await redis(["SADD", key, member]);
  else memSet(key).add(member);
}
export async function srem(key: string, member: string) {
  if (live()) await redis(["SREM", key, member]);
  else memSet(key).delete(member);
}
export async function smembers(key: string): Promise<string[]> {
  if (live()) return ((await redis(["SMEMBERS", key])) as string[]) ?? [];
  return [...memSet(key)];
}

/** Set once: true the first time within ttl seconds, false after. Used to send each reminder once. */
export async function once(key: string, ttl: number): Promise<boolean> {
  if (live()) return (await redis(["SET", key, "1", "NX", "EX", ttl])) === "OK";
  if (memStr(key)) return false;
  box.set(key, { v: "1", exp: Date.now() + ttl * 1000 });
  return true;
}

/** Count within a window, for rate limits. Returns the new count. */
export async function bump(key: string, ttl: number): Promise<number> {
  if (live()) {
    const n = (await redis(["INCR", key])) as number;
    if (n === 1) await redis(["EXPIRE", key, ttl]);
    return n;
  }
  const cur = memStr(key);
  const n = (cur ? Number(cur.v) : 0) + 1;
  box.set(key, { v: String(n), exp: cur?.exp || Date.now() + ttl * 1000 });
  return n;
}

export async function getStr(key: string): Promise<string | null> {
  if (live()) return ((await redis(["GET", key])) as string | null) ?? null;
  return memStr(key)?.v ?? null;
}
export async function setStr(key: string, value: string, ttl: number) {
  if (live()) await redis(["SET", key, value, "EX", ttl]);
  else box.set(key, { v: value, exp: Date.now() + ttl * 1000 });
}

/** A server-only secret the app already has (the storage token), for deriving keys. */
export const serverSecret = () => TOKEN ?? "training-line-development-only";
