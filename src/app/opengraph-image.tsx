import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "NORD THINGS — Kitchen & Café";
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
          padding: "56px 68px",
          background:
            "radial-gradient(circle at 80% 30%, #2A1E17 0%, #110F0E 48%, #070606 100%)",
          color: "#F7F3EB",
          border: "3px solid rgba(212, 168, 87, 0.45)",
          fontFamily: "Georgia, serif",
        }}
      >
        {/* Top Brand Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "16px",
              background: "#110F0E",
              border: "2px solid #D4A857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "34px",
              fontWeight: 700,
              color: "#D4A857",
            }}
          >
            N
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span
              style={{
                fontSize: "28px",
                letterSpacing: "0.24em",
                color: "#F7F3EB",
              }}
            >
              NORD THINGS
            </span>
            <span
              style={{
                fontSize: "13px",
                letterSpacing: "0.34em",
                color: "#D4A857",
                marginTop: "4px",
              }}
            >
              KITCHEN &amp; CAFÉ
            </span>
          </div>
        </div>

        {/* Center Editorial Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
          <span
            style={{
              fontSize: "15px",
              letterSpacing: "0.28em",
              color: "#D4A857",
              textTransform: "uppercase",
            }}
          >
            NAMASTE · THE ART OF GOOD FOOD
          </span>
          <div
            style={{
              fontSize: "68px",
              lineHeight: 1.02,
              fontWeight: 600,
              color: "#F7F3EB",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>GOOD FOOD.</span>
            <span style={{ color: "#D4A857", fontStyle: "italic" }}>
              GREAT MOMENTS.
            </span>
          </div>
          <p
            style={{
              fontSize: "22px",
              color: "#B8AD9E",
              maxWidth: "820px",
              margin: 0,
              lineHeight: 1.4,
            }}
          >
            Fine dining, single-origin Nordic coffee, 35-day dry-aged cuts, and
            live-fire gastronomy.
          </p>
        </div>

        {/* Bottom Credential Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(212, 168, 87, 0.25)",
            paddingTop: "20px",
            fontSize: "16px",
            color: "#F3E6CE",
            letterSpacing: "0.14em",
          }}
        >
          <span>FINE DINING · SPECIALTY COFFEE · TABLE RESERVATIONS</span>
          <span style={{ color: "#D4A857" }}>nord-things.vercel.app</span>
        </div>
      </div>
    ),
    { ...size }
  );
}
