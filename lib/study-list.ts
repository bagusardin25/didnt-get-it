import { clock, headline } from "./format.ts";
import type { DayView, Moment } from "./types.ts";

/** Keeps a longer text inside its own point when it is pasted somewhere. */
const inside = (text: string) => text.trim().replace(/\s*\n\s*/g, "\n  ");

function point(moment: Moment, link: string): string {
  const unclear = moment.questions.find((q) => q.mine && q.followUp)?.text;
  const more = moment.photos.length > 0 || moment.explanations.some((e) => e.photo || e.voice);
  return [
    `- ${clock(moment.at)} ${headline(moment) ?? "(no words yet)"}`,
    ...moment.explanations.filter((e) => e.text).map((e) => `  Explained: ${inside(e.text)}`),
    ...(unclear ? [`  Still unclear: ${unclear}`] : []),
    // Pictures and voices can't be copied as text.
    ...(more ? [`  Photos and voice: ${link}`] : []),
  ].join("\n");
}

/** The exam list as plain text, for someone's own notes. */
export function studyList(name: string, lost: DayView[], linkTo: (momentId: string) => string): string {
  const days = lost.map(({ lecture, moments }) =>
    [lecture.heading, ...moments.map((m) => point(m, linkTo(m.id)))].join("\n"),
  );
  return [`${name}: what I still have to study`, ...days].join("\n\n");
}
