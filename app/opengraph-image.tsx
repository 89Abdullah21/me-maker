import { ImageResponse } from "next/og";
import { site } from "@/lib/site";

export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  const [first, ...rest] = site.name.split("-");
  return new ImageResponse(
    <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#2a38e0", color: "#fff" }}>
      <div style={{ display: "flex", fontSize: 44 }}>
        <span style={{ background: "#ffe45c", color: "#151938", padding: "0 8px" }}>{first}</span>
        {rest.length > 0 && <span>{`-${rest.join("-")}`}</span>}
      </div>
      <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-start", fontSize: 104, letterSpacing: -4, lineHeight: 1.15 }}>
        <div style={{ display: "flex" }}>You did the work.</div>
        <div style={{ display: "flex", background: "#ffe45c", color: "#151938", padding: "0 16px", marginLeft: -16 }}>Here’s the write-up.</div>
      </div>
      <div style={{ display: "flex", gap: 14 }}>
        {["#b9dcff", "#b2efca", "#ffc6d8", "#d4ceff", "#ffe45c", "#ffcf9f"].map((c) => <div key={c} style={{ width: 90, height: 22, background: c }} />)}
      </div>
    </div>,
    size,
  );
}
