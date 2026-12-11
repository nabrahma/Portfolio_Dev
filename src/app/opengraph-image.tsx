import { ImageResponse } from "next/og";
import { mergedPrCount } from "@/content/open-source";
import { projects } from "@/content/projects";
import { site } from "@/content/site";

export const alt = `${site.name}, ${site.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/** The social card, drawn at build time. */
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
          padding: 72,
          background: "#f4f2ef",
          color: "#1e1b18",
          fontFamily: "sans-serif",
          backgroundImage: "radial-gradient(#1e1b1814 1.5px, transparent 1.5px)",
          backgroundSize: "28px 28px",
        }}
      >
        <div style={{ display: "flex", fontSize: 26, color: "#66615a", letterSpacing: 2 }}>
          NABASKAR / SDE
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 76, fontWeight: 600, letterSpacing: -3 }}>{site.name}</div>
          <div style={{ display: "flex", fontSize: 40, marginTop: 18, letterSpacing: -1 }}>
            <span>I build tools.</span>
          </div>
        </div>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 24, color: "#66615a" }}>
          <span>{projects.map((p) => p.name).join(" · ")}</span>
          <span style={{ color: "#e2531d" }}>{mergedPrCount} upstream PRs merged</span>
        </div>
      </div>
    ),
    size,
  );
}
