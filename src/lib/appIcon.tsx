import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ImageResponse } from "next/og";

// read once at build: the icon routes are prerendered, so the server never needs this file
const mark = readFileSync(join(process.cwd(), "public/mark.png"), "base64");

/**
 * The app icon: the white mark (public/mark.png) on Anda's charcoal. Full-bleed, with the
 * mark inside the central safe zone, so it also works as a maskable icon.
 */
export function appIcon(px: number) {
  const size = Math.round(px * (px <= 32 ? 0.8 : 0.6));
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#14171c", borderRadius: px <= 32 ? 7 : 0 }}>
        {/* eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text */}
        <img src={`data:image/png;base64,${mark}`} width={size} height={size} />
      </div>
    ),
    { width: px, height: px },
  );
}
