import { timingSafeEqual } from "node:crypto";
import { connection } from "next/server";
import { bump, configured } from "@/lib/kv";
import { runTick } from "@/lib/tick";

const same = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/**
 * GET /api/push/tick sends every reminder that's due. Vercel Cron calls it about twice an hour
 * (vercel.json), and a GitHub Action is the backup.
 * It's idempotent, and if CRON_SECRET is set it must be sent as a Bearer token.
 */
export async function GET(request: Request) {
  await connection();
  if (!configured) return Response.json({ error: "Not set up" }, { status: 503 });
  const secret = process.env.CRON_SECRET;
  if (secret && !same(request.headers.get("authorization") ?? "", `Bearer ${secret}`)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  if ((await bump(`push:tick:${Math.floor(Date.now() / 60_000)}`, 120)) > 3) {
    return Response.json({ error: "Too many runs this minute" }, { status: 429 });
  }
  try {
    const report = await runTick();
    return Response.json(report, { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("tick failed", e);
    return Response.json({ error: "Tick failed" }, { status: 502 });
  }
}
