import { ImageResponse } from "next/og";

export const alt = "SPLIT: timed SAT Math drills by FocusED";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OgImage() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "center", padding: 90, background: "#09090b", color: "#fafafa" }}>
        <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: 16, color: "#22c55e" }}>SPLIT</div>
        <div style={{ display: "flex", fontSize: 52, marginTop: 20 }}>Timed SAT Math drills, keyboard first</div>
        <div style={{ display: "flex", fontSize: 32, marginTop: 24, color: "#a1a1aa" }}>No login needed · by FocusED</div>
      </div>
    ),
    size
  );
}
