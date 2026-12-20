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
