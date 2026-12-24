/* eslint-disable @next/next/no-img-element */
import type { Moment } from "@/lib/types";

const LINES: Record<NonNullable<Moment["board"]>, string[]> = {
  island: ["10 loaves,  $10  =  $1 each", "10 loaves,  $20  =  $2 each"],
  fuel: ["fuel up,  delivery up,", "every price up"],
  debt: ["2025:  spent 110, earned 100", "2026:  spent 120, earned 100"],
  shortage: ["want it: 10", "for sale: 5"],
  floor: ["shops charge $5", "lowest allowed: $3"],
};

/** A small picture of the board, for lists. */
export function BoardThumb({ moment }: { moment: Pick<Moment, "board" | "photo"> }) {
  if (moment.photo) return <img src={moment.photo} alt="" className="size-full object-cover" />;
  if (!moment.board) return null;
  return (
    <span aria-hidden className="flex size-full flex-col justify-center bg-board px-1.5 font-hand text-[0.45rem] leading-[1.7] text-chalk">
      {LINES[moment.board].map((line) => (
        <span key={line} className="truncate">
          {line}
        </span>
      ))}
    </span>
  );
}

/** The board at that moment: a real photo, or a drawn example in the demo class. */
export function Board({ moment }: { moment: Pick<Moment, "board" | "photo"> }) {
  if (moment.photo) {
    return <img src={moment.photo} alt="Photo of the board at this moment" className="w-full rounded-md" />;
  }
  if (!moment.board) return null;
  return (
    <figure>
      <div className="rounded-md bg-board px-5 py-6 font-hand text-[clamp(1.15rem,5.2vw,1.6rem)] leading-[1.75] text-chalk">
        {LINES[moment.board].map((line) => (
          <p key={line}>{line}</p>
        ))}
      </div>
      <figcaption className="mt-2 text-sm text-ink-soft">Example board from the demo class</figcaption>
    </figure>
  );
}
