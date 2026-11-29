import { ImageResponse } from "next/og";

export const alt = "Jayden Tan";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Link preview shown when the site is shared (LinkedIn, iMessage, Slack, ...).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "72px 80px",
          background: "#0e0f0e",
          color: "#ecebe6",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 28, color: "#8a887f" }}>
          <div style={{ width: 18, height: 18, borderRadius: 4, background: "#34c46e" }} />
          jaydentan.vercel.app
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              alignSelf: "flex-start",
              padding: "10px 22px 10px 18px",
              borderRadius: 999,
              background: "#12291b",
              color: "#4ade80",
              fontSize: 26,
            }}
          >
            <div style={{ width: 14, height: 14, borderRadius: 999, background: "#34c46e" }} />
            All systems operational
          </div>
          <div style={{ fontSize: 132, fontWeight: 700, letterSpacing: "-0.04em", lineHeight: 1 }}>
            Jayden Tan
          </div>
          <div style={{ fontSize: 34, color: "#a3a199" }}>
            CS at UC Santa Barbara · backend and infrastructure
          </div>
        </div>
      </div>
    ),
    size,
  );
}
