import { ImageResponse } from "next/og";

export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "PickMyPhone: the phone you needed, without the research";

/** The preview picture shown when a page is shared on WhatsApp and elsewhere. */
export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "space-between", background: "#0c0d10", color: "#f3f4f6", padding: "0 90px" }}>
        <div style={{ display: "flex", flexDirection: "column", width: 700 }}>
          <div style={{ fontSize: 40, color: "#c8f43e" }}>PickMyPhone</div>
          <div style={{ fontSize: 78, lineHeight: 1.08, marginTop: 24 }}>The phone you needed, without the research</div>
        </div>
        <div style={{ display: "flex", width: 210, height: 430, borderRadius: 44, border: "8px solid #3b3e49", background: "#c8f43e", padding: 22 }}>
          <div style={{ display: "flex", width: 84, height: 84, borderRadius: 24, background: "#15161b" }} />
        </div>
      </div>
    ),
    size,
  );
}
