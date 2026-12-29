import type { Lecture, Moment } from "./types";

export interface TimelinePoint {
  moment: Moment;
  /** Horizontal position across the lecture bar, in percent (6..94). */
  percent: number;
  /** Bar height ratio relative to the biggest crowd in this lecture (0.35..1). */
  height: number;
}

/** Places each moment along the lecture bar without letting dots collide on the edges. */
export function timelinePoints(lecture: Pick<Lecture, "start" | "end">, moments: Moment[]): TimelinePoint[] {
  if (!moments.length) return [];
  const sorted = [...moments].sort((a, b) => a.at - b.at);
  const start = Math.min(lecture.start, sorted[0].at);
  const end = Math.max(lecture.end, sorted[sorted.length - 1].at);
  const span = Math.max(1, end - start);
  const peak = Math.max(1, ...sorted.map((m) => m.count));

  const raw = sorted.map((moment) => {
    const t = (moment.at - start) / span;
    return {
      moment,
      percent: 6 + t * 88,
      height: 0.35 + (moment.count / peak) * 0.65,
    };
  });

  // Gentle spread so two nearby taps stay individually tappable.
  const minGap = raw.length > 1 ? Math.min(9, 80 / (raw.length - 1)) : 0;
  for (let i = 1; i < raw.length; i++) {
    if (raw[i].percent - raw[i - 1].percent < minGap) {
      raw[i].percent = Math.min(94, raw[i - 1].percent + minGap);
    }
  }
  return raw;
}
