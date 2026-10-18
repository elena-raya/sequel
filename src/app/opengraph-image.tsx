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
          background: "#f6f2ea",
          color: "#1b2a2e",
          padding: 72,
          fontFamily: "Georgia, serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 20 }}>
          <div style={{ width: 28, height: 28, borderRadius: 14, background: "#1b2a2e" }} />
          <div style={{ width: 70, height: 4, background: "#1b2a2e" }} />
          <div style={{ width: 44, height: 44, borderRadius: 22, background: "#a8391a" }} />
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
          <div style={{ fontSize: 150, lineHeight: 1 }}>Sequel</div>
          <div style={{ fontSize: 48, fontStyle: "italic", color: "#46575b" }}>The next step, with its reason.</div>
        </div>
        <div style={{ fontSize: 28, color: "#46575b", fontFamily: "sans-serif" }}>
          Built from public information, invented data, not affiliated with Ramp.
        </div>
      </div>
    ),
    size,
  );
}
