import type { ClockMinutes } from "./types";

export function clock(minutes: ClockMinutes): string {
  const whole = Math.floor(minutes);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** "You + 11 others", "12 people", "Just you" */
export function crowd(count: number, mine: boolean): string {
  if (!mine) return count === 1 ? "1 person" : `${count} people`;
  const others = count - 1;
  if (others === 0) return "Just you so far";
  return `You + ${others} ${others === 1 ? "other" : "others"}`;
}
