import { bump, configured, readDoc } from "@/lib/kv";
import { MAX_SUBS, cleanPrefs, cleanSub, endpointId, listSubs, localNow, removeSub, saveSub, send, validTz } from "@/lib/push";
import { morningNote } from "@/lib/remind";
import { CODE_RE, unflatten } from "@/lib/sync";

const noStore = { "cache-control": "no-store" };
const fail = (error: string, status: number) => Response.json({ error }, { status, headers: noStore });

/**
 * POST /api/push/:code manages this device's reminders. Reminders read the synced progress
 * for that code, so the app only offers them with sync on.
 *   { action: "subscribe", subscription, tz, prefs }  turn on or update
 *   { action: "unsubscribe", endpoint }               turn off
 *   { action: "test", endpoint, tz }                  send today's morning note now
 */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE_RE.test(code)) return fail("Unknown sync code", 404);
  if (!configured) return fail("Reminders are not set up on this server", 503);

  const text = await request.text();
  if (text.length > 8 * 1024) return fail("Too much data", 413);
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(text);
  } catch {
    return fail("Body must be JSON", 400);
  }

  try {
    if ((await bump(`push:rl:${code}`, 3600)) > 60) return fail("Too many requests. Try again in an hour.", 429);

    if (body.action === "unsubscribe") {
      if (typeof body.endpoint !== "string") return fail("Missing endpoint", 400);
      await removeSub(code, endpointId(body.endpoint));
      return Response.json({ ok: true }, { headers: noStore });
    }

    if (body.action === "subscribe") {
      const sub = cleanSub(body.subscription);
      if (!sub) return fail("That push subscription isn't from a known push service", 400);
      if (!validTz(body.tz)) return fail("Unknown time zone", 400);
      const subs = await listSubs(code);
      const id = endpointId(sub.endpoint);
      if (!subs[id] && Object.keys(subs).length >= MAX_SUBS) return fail(`At most ${MAX_SUBS} devices can get reminders`, 409);
      await saveSub(code, { sub, tz: body.tz, prefs: cleanPrefs(body.prefs), created: subs[id]?.created ?? Date.now() });
      return Response.json({ ok: true }, { headers: noStore });
    }

    if (body.action === "test") {
      if (typeof body.endpoint !== "string") return fail("Missing endpoint", 400);
      if ((await bump(`push:test:${code}`, 3600)) > 5) return fail("That's enough tests for this hour", 429);
      const s = (await listSubs(code))[endpointId(body.endpoint)];
      if (!s) return fail("This device isn't subscribed", 404);
      const today = localNow(validTz(body.tz) ? body.tz : s.tz).date;
      const note = morningNote(unflatten(await readDoc(code)), today) ?? {
        title: "Reminders are on",
        body: "Nothing on the line right now. You'll hear from Training Line when there is.",
        url: "/",
        tag: "test",
      };
      const res = await send(s, { ...note, tag: `test-${Date.now()}`, kind: "test" });
      if (res === "gone") await removeSub(code, endpointId(body.endpoint));
      if (res !== "sent") return fail(res === "gone" ? "This device's subscription expired. Turn reminders on again." : "The push service refused it", 502);
      return Response.json({ ok: true, note }, { headers: noStore });
    }

    return fail("Unknown action", 400);
  } catch (e) {
    console.error("push route failed", e);
    return fail("Reminder storage failed", 502);
  }
}
