import manifest from "@/app/manifest";
import { CODE_RE } from "@/lib/sync";

/**
 * The app manifest with this device's sync code in the start address. iPhones give an installed
 * app its own empty storage, so this is how it joins the same progress as the Safari tab.
 */
export async function GET(_: Request, { params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  if (!CODE_RE.test(code)) return Response.json({ error: "Unknown sync code" }, { status: 404 });
  return Response.json(
    { ...manifest(), start_url: `/?sync=${code}` },
    { headers: { "content-type": "application/manifest+json", "cache-control": "no-store" } },
  );
}
