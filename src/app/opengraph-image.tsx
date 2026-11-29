import { ImageResponse } from "next/og";

export const alt = "xeroxviper.tech — Interactive Dark Glass & Bento UI Showcase";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #06080f 0%, #0f172a 60%, #091526 100%)",
          color: "#f8fafc",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 14,
            fontSize: 24,
            color: "#38bdf8",
            fontWeight: 700,
          }}
        >
          <span>xeroxviper.tech</span>
          <span style={{ color: "#64748b" }}>•</span>
          <span style={{ color: "#34d399" }}>Vercel Edge Powered</span>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 64,
              fontWeight: 800,
              lineHeight: 1.08,
              letterSpacing: "-0.03em",
            }}
          >
            Interactive Dark Glass & Bento UI Showcase
          </div>
          <div style={{ fontSize: 28, color: "#94a3b8", lineHeight: 1.4 }}>
            Layered bento widgets, live component states, and sub-20ms Vercel Edge API routes.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            gap: 24,
            fontSize: 20,
            color: "#cbd5e1",
          }}
        >
          <span>Next.js App Router</span>
          <span>·</span>
          <span>SWR + ETag Caching</span>
          <span>·</span>
          <span>Core Web Vitals Optimized</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
