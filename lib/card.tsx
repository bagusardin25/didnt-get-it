import { ImageResponse } from "next/og";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const cardSize = { width: 1200, height: 630 };

const font = (weight: number) => readFile(join(process.cwd(), `assets/schibsted-grotesk-latin-${weight}-normal.woff`));

type Card = {
  /** Small line on top, like the class name. */
  top: string;
  title: string;
  /** What to do about it. */
  bottom: string;
  count?: number;
  got?: number;
};

/** The picture a link shows in a chat: a dark board, big words, and one stroke per person. */
export async function linkCard({ top, title, bottom, count = 12, got = 0 }: Card) {
  const [medium, heavy] = await Promise.all([font(500), font(800)]);
  const strokes = Math.min(count, 30);
  const lit = count > 30 ? Math.round((got / count) * 30) : got;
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
          background: "#16211c",
          color: "#eef3ef",
          fontFamily: "Schibsted",
          fontWeight: 500,
        }}
      >
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 34, color: "#a9b8b0" }}>
          <span>{top.length > 44 ? `${top.slice(0, 43)}…` : top}</span>
          <span style={{ fontWeight: 800, color: "#eef3ef" }}>Didn’t Get It</span>
        </div>
        <div style={{ display: "flex", fontSize: title.length > 60 ? 70 : 84, lineHeight: 1.06, fontWeight: 800, letterSpacing: "-0.035em" }}>
          {title}
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ display: "flex", gap: 14, paddingLeft: 4 }}>
            {Array.from({ length: strokes }, (_, i) => (
              <div
                key={i}
                style={{
                  width: 14,
                  height: 60,
                  borderRadius: 4,
                  transform: "skewX(-6deg)",
                  background: i < lit ? "#ffe03d" : "#5f7268",
                }}
              />
            ))}
          </div>
          <span style={{ fontSize: 40, color: "#ffe03d" }}>{bottom}</span>
        </div>
      </div>
    ),
    {
      ...cardSize,
      fonts: [
        { name: "Schibsted", data: medium, weight: 500, style: "normal" },
        { name: "Schibsted", data: heavy, weight: 800, style: "normal" },
      ],
    },
  );
}
