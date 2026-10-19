import { ImageResponse } from "next/og";

export const alt = "Sequel. The next step, with its reason.";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f6f7f8",
          color: "#2b2f33",
          padding: 72,
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: "#2b2f33" }} />
          <div style={{ width: 70, height: 4, background: "#2b2f33" }} />
          <div style={{ width: 44, height: 44, borderRadius: 22, background: "#b3553d" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 150, lineHeight: 1 }}>Sequel</div>
          <div style={{ fontSize: 48, fontStyle: "italic", color: "#5b626a" }}>The next step, with its reason.</div>
        </div>
        <div style={{ fontSize: 28, color: "#5b626a", fontFamily: "sans-serif" }}>
          Built from public information, invented data, not affiliated with Ramp.
        </div>
      </div>
    ),
    size,
  );
}
