import { ImageResponse } from "next/og";

/**
 * The app icon: a station on the line. Full-bleed so it also works as a maskable icon
 * (everything sits inside the central safe zone).
 */
export function appIcon(px: number) {
  const bar = Math.round(px * 0.18);
  const ring = Math.round(px * 0.42);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: "#1c1c1e" }}>
        <div style={{ position: "absolute", left: px * 0.12, width: px * 0.76, height: bar, borderRadius: bar, background: "#e8710a", display: "flex" }} />
        <div style={{ position: "absolute", left: px * 0.5, width: px * 0.38, height: bar, borderRadius: bar, background: "#2a9d5c", display: "flex" }} />
        <div
          style={{
            width: ring,
            height: ring,
            borderRadius: ring,
            background: "#ffffff",
            border: `${Math.round(px * 0.085)}px solid #1c1c1e`,
            boxShadow: `0 0 0 ${Math.max(1, Math.round(px * 0.03))}px #ffcc00`,
            display: "flex",
          }}
        />
      </div>
    ),
    { width: px, height: px },
  );
}
