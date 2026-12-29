"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useClass } from "@/lib/class";
import { clock, crowd, headline, people, stillUnclear } from "@/lib/format";
import type { Moment } from "@/lib/types";
import { BoardThumb } from "./board";

type Step = {
  text: string;
  /** In a list, yellow is for you and dark is something you can give. */
  look?: "read" | "give";
  /** Nothing to do right now. */
  still?: boolean;
};

/** What this card is for, in the words on its button. */
function nextStep(moment: Moment): Step {
  const explained = moment.explanations.length > 0;
  if (moment.id.startsWith("tap-")) return { text: "Waiting for signal", still: true };
  if (moment.mine) {
    if (moment.status === "got-it") return { text: "Read it again" };
    if (explained) return { text: "Read the explanation", look: "read" };
    if (!moment.questions.length) return { text: "Say what lost you", look: "read" };
    return { text: "Waiting for a classmate", still: true };
  }
  const mine = moment.explanations.filter((e) => e.mine);
  const helped = mine.reduce((n, e) => n + e.helped, 0);
  if (explained && moment.open) return { text: "I can explain the rest", look: "give" };
  if (helped > 0) return { text: `${people(helped)} got it because of you` };
  if (mine.length) return { text: "You explained this" };
  if (explained) return { text: "See the explanation" };
  if (!moment.questions.length && !moment.photos.length) return { text: "Nobody said why yet", still: true };
  return { text: "I can explain this", look: "give" };
}

export function MomentCard({ moment, showDay }: { moment: Moment; showDay?: boolean }) {
  const { base } = useClass();
  const got = moment.mine && moment.status === "got-it";
  const unsent = moment.id.startsWith("tap-");
  const step = nextStep(moment);
  const offered = moment.open && !moment.mine;
  const unclear = offered ? stillUnclear(moment) : undefined;
  const more = offered && !unclear ? moment.questions.filter((q) => !q.followUp).length - 1 : 0;

  const body = (
    <>
      <span className="flex gap-4">
        {(moment.photos.length > 0 || moment.board) && (
          <span className="block size-20 shrink-0 overflow-hidden rounded-lg bg-desk">
            <BoardThumb moment={moment} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="flex items-start justify-between gap-2 text-ink-soft">
            <span>
              {showDay && moment.when ? `${moment.when}, ` : ""}
              {clock(moment.at)}, {crowd(moment.count, moment.mine)}
            </span>
            {moment.fresh && <span className="shrink-0 rounded bg-ink px-2 py-0.5 text-sm font-bold text-paper">New</span>}
          </span>
          <span className={`mt-0.5 block text-xl leading-snug font-bold break-words ${got ? "text-ink-soft" : ""}`}>
            {headline(moment) ?? (moment.photos.length ? "See the photo" : "No words yet")}
          </span>
          {unclear && <span className="mt-1 block leading-snug break-words text-ink-soft">Still unclear: {unclear}</span>}
          {more > 0 && (
            <span className="mt-1 block leading-snug text-ink-soft">
              And {more} more {more === 1 ? "question" : "questions"} from this minute
            </span>
          )}
        </span>
      </span>
      <span
        className={`mt-4 flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-center font-bold transition-colors ${
          step.look === "read"
            ? "bg-marker text-ink group-hover:brightness-95"
            : step.look === "give"
              ? "bg-ink text-paper group-hover:bg-board-raised"
              : "bg-desk text-ink-soft"
        }`}
      >
        {got && <Check aria-hidden className="size-5" strokeWidth={3} />}
        {step.text}
        {!step.still && <ArrowRight aria-hidden className="size-5 shrink-0" />}
      </span>
    </>
  );

  const box =
    "group block rounded-2xl border border-line/90 bg-paper p-4 shadow-[0_2px_10px_-4px_rgba(22,33,28,0.06)] transition-all duration-150";
  return (
    <li>
      {unsent ? (
        <div className={box}>{body}</div>
      ) : (
        <Link
          href={`${base}/m/${moment.id}`}
          className={`${box} hover:border-ink/35 hover:shadow-[0_10px_24px_-12px_rgba(22,33,28,0.16)]`}
        >
          {body}
        </Link>
      )}
    </li>
  );
}

/** A moment that needs nothing from you, on one line. */
export function MomentRow({ moment, showDay }: { moment: Moment; showDay?: boolean }) {
  const { base } = useClass();
  return (
    <li className="border-b border-line/80 last:border-0">
      <Link
        href={`${base}/m/${moment.id}`}
        className="group -mx-2 flex min-h-16 items-center gap-3 rounded-xl px-2 py-3 transition-colors hover:bg-desk/70"
      >
        <span className="min-w-0 flex-1">
          <span className="block leading-snug font-semibold break-words underline-offset-4 group-hover:underline">
            {headline(moment) ?? (moment.photos.length ? "See the photo" : `Lost at ${clock(moment.at)}`)}
          </span>
          <span className="mt-0.5 block text-sm text-ink-soft">
            {showDay && moment.when ? `${moment.when}, ` : ""}
            {clock(moment.at)}, {moment.got} of {moment.count} get it now
          </span>
        </span>
        <ArrowRight aria-hidden className="size-5 shrink-0 text-ink-soft" />
      </Link>
    </li>
  );
}
