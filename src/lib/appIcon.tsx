import { ImageResponse } from "next/og";

/**
 * The app icon, in Anda's launcher style: a cobalt tile carrying an ivory line and station.
 * Full-bleed so it also works as a maskable icon (everything sits inside the central safe zone).
 */
export function appIcon(px: number) {
  const bar = Math.round(px * 0.18);
  const ring = Math.round(px * 0.42);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#0758e8" }}>
        <div style={{ position: "absolute", left: px * 0.14, width: px * 0.72, height: bar, borderRadius: bar, background: "rgba(244, 241, 234, 0.5)", display: "flex" }} />
        <div style={{ position: "absolute", left: px * 0.14, width: px * 0.36, height: bar, borderRadius: bar, background: "#f4f1ea", display: "flex" }} />
        <div
          style={{
            width: ring,
            height: ring,
            borderRadius: ring,
            background: "#0758e8",
            border: `${Math.round(px * 0.075)}px solid #f4f1ea`,
            display: "flex",
          }}
        />
      </div>
    ),
    { width: px, height: px },
  );
}
