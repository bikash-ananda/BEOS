import { ImageResponse } from "next/og";

export const dynamic = "force-static";

export const alt = "Mitra — Engineering, Technology, Innovation";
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
          padding: "64px",
          color: "white",
          background:
            "radial-gradient(circle at 78% 40%, #28618d 0, transparent 36%), linear-gradient(130deg, #0d2438, #102b45 58%, #173d5c)",
          fontFamily: "Arial, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
          <div
            style={{
              width: "66px",
              height: "66px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              background: "#e55a2f",
              fontSize: "38px",
              fontWeight: 800,
            }}
          >
            M
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "30px", fontWeight: 800, letterSpacing: "8px" }}>
              MITRA
            </span>
            <span style={{ color: "#b9c9d8", fontSize: "15px" }}>
              ENGINEERING • TECHNOLOGY • INNOVATION
            </span>
          </div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <span style={{ color: "#ff9b78", fontSize: "18px", letterSpacing: "5px" }}>
            ENGINEERING · TECHNOLOGY · INNOVATION
          </span>
          <span style={{ maxWidth: "900px", fontSize: "64px", fontWeight: 750, lineHeight: 1.1 }}>
            Engineering ideas into real-world solutions.
          </span>
          <span style={{ color: "#d3deea", fontSize: "23px" }}>
            Pokhara, Nepal
          </span>
        </div>
        <div
          style={{
            position: "absolute",
            right: "64px",
            top: "130px",
            width: "280px",
            height: "280px",
            border: "1px solid rgba(255,255,255,.24)",
            borderRadius: "50%",
          }}
        />
      </div>
    ),
    { ...size },
  );
}


