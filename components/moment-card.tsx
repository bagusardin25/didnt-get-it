"use client";

import { ArrowRight, Check } from "lucide-react";
import Link from "next/link";
import { useClass } from "@/lib/class";
import { clock, crowd } from "@/lib/format";
import type { Moment } from "@/lib/types";
import { BoardThumb } from "./board";

/** What this card is for, in the words on its button. */
function nextStep(moment: Moment): { text: string; strong: boolean } {
  const explained = moment.explanations.length > 0;
  if (!moment.mine) return { text: explained ? "Add your explanation" : "Explain this", strong: !explained };
  if (moment.status === "got-it") return { text: "Read it again", strong: false };
  if (explained) return { text: "Read the explanation", strong: true };
  if (!moment.words) return { text: "Say what lost you", strong: true };
  return { text: "Waiting for a classmate", strong: false };
}

export function MomentCard({ moment }: { moment: Moment }) {
  const { base } = useClass();
  const got = moment.mine && moment.status === "got-it";
  const unsent = moment.id.startsWith("tap-");
  const step = nextStep(moment);

  const body = (
    <>
      <span className="flex gap-4">
        {(moment.photo || moment.board) && (
          <span className="block size-20 shrink-0 overflow-hidden rounded-lg bg-desk">
            <BoardThumb moment={moment} />
          </span>
        )}
        <span className="min-w-0 flex-1">
          <span className="block text-ink-soft">
            {clock(moment.at)}, {crowd(moment.count, moment.mine)}
          </span>
          <span className={`mt-0.5 block text-xl leading-snug font-bold ${got ? "text-ink-soft line-through decoration-1" : ""}`}>
            {moment.words ?? (moment.photo ? "See the photo" : "No words yet")}
          </span>
        </span>
      </span>
      <span
        className={`mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-bold ${
          step.strong && !unsent ? "bg-marker" : "bg-desk text-ink-soft"
        }`}
      >
        {got && <Check aria-hidden className="size-5" strokeWidth={3} />}
        {unsent ? "Waiting for signal" : step.text}
        {!unsent && step.text !== "Waiting for a classmate" && <ArrowRight aria-hidden className="size-5" />}
      </span>
    </>
  );

  const box = "block rounded-xl border-2 border-line p-3";
  return (
    <li>
      {unsent ? (
        <div className={box}>{body}</div>
      ) : (
        <Link href={`${base}/m/${moment.id}`} className={`${box} hover:border-ink`}>
          {body}
        </Link>
      )}
    </li>
  );
}
