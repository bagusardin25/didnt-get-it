import type { ClockMinutes, Moment } from "./types";

export function clock(minutes: ClockMinutes): string {
  const whole = Math.floor(minutes);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

/** "1 person", "12 people" */
export const people = (n: number) => (n === 1 ? "1 person" : `${n} people`);

/** "You + 11 others", "12 people", "Just you" */
export function crowd(count: number, mine: boolean): string {
  if (!mine) return people(count);
  const others = count - 1;
  if (others === 0) return "Just you so far";
  return `You + ${others} ${others === 1 ? "other" : "others"}`;
}

/** The first thing someone said about this moment. */
export const headline = (moment: Moment): string | undefined => moment.questions.find((q) => !q.followUp)?.text;

/** The last thing someone still didn't get after an explanation. */
export const stillUnclear = (moment: Moment): string | undefined =>
  moment.explanations.length ? moment.questions.findLast((q) => q.followUp)?.text : undefined;

/** People at this moment who still don't get it, not counting me. */
export const stillLost = (moment: Moment): number =>
  Math.max(0, moment.count - moment.got - (moment.mine && moment.status === "lost" ? 1 : 0));
