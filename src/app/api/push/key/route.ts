import { connection } from "next/server";
import { configured } from "@/lib/kv";
import { vapid } from "@/lib/push";

/** GET /api/push/key: the public key browsers need to subscribe to reminders. */
export async function GET() {
  await connection();
  if (!configured) return Response.json({ error: "Reminders are not set up on this server" }, { status: 503 });
  return Response.json({ key: vapid().publicKey }, { headers: { "cache-control": "no-store" } });
}
