import type { ClockMinutes } from "./types";

/** Two hours without a single tap means the next one belongs to another lecture. */
export const NEW_LECTURE_AFTER = 120;

/** Splits one day into lectures, earliest first. */
export function splitLectures<T extends { at: ClockMinutes }>(moments: T[]): T[][] {
  const lectures: T[][] = [];
  for (const moment of [...moments].sort((a, b) => a.at - b.at)) {
    const current = lectures[lectures.length - 1];
    const previous = current?.[current.length - 1];
    if (previous && moment.at - previous.at <= NEW_LECTURE_AFTER) current.push(moment);
    else lectures.push([moment]);
  }
  return lectures;
}
