import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#0D0B0A",
          borderRadius: 36,
          border: "4px solid rgba(212,168,87,0.45)",
          color: "#D4A857",
          fontSize: 108,
          fontFamily: "serif",
          fontWeight: 700,
        }}
      >
        N
      </div>
    ),
    { ...size }
  );
}
