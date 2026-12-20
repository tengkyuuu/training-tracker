import { configured, mergeDoc } from "@/lib/kv";
import { CODE_RE, clean } from "@/lib/sync";

const MAX_BODY = 512 * 1024;
const noStore = { "cache-control": "no-store" };

/**
 * POST /api/sync/:code with { entries } merges this device's progress into the synced copy
 * and returns the merged whole. The code is the only secret, so it must look like one we issued.
 */
export async function POST(request: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Unknown sync code" }, { status: 404, headers: noStore });
  if (!configured) return Response.json({ error: "Sync is not set up on this server" }, { status: 503, headers: noStore });

  const text = await request.text();
  if (text.length > MAX_BODY) return Response.json({ error: "Too much data" }, { status: 413, headers: noStore });

  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return Response.json({ error: "Body must be JSON" }, { status: 400, headers: noStore });
  }

  try {
    const entries = await mergeDoc(code, clean((body as { entries?: unknown })?.entries));
    return Response.json({ entries }, { headers: noStore });
  } catch (e) {
    console.error("sync merge failed", e);
    return Response.json({ error: "Sync storage failed" }, { status: 502, headers: noStore });
  }
}
