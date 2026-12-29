/* eslint-disable @next/next/no-img-element */
import { clock } from "@/lib/format";
import type { Moment } from "@/lib/types";
import { Enlarge, type Picture } from "./viewer";

const LINES: Record<NonNullable<Moment["board"]>, string[]> = {
  island: ["10 loaves,  $10  =  $1 each", "10 loaves,  $20  =  $2 each"],
  fuel: ["fuel up,  delivery up,", "every price up"],
  debt: ["2025:  spent 110, earned 100", "2026:  spent 120, earned 100"],
  shortage: ["want it: 10", "for sale: 5"],
  floor: ["shops charge $5", "lowest allowed: $3"],
};

/** Every picture of the board at that minute: photos, and a drawn example in the demo class. */
function picturesOf({ photos, board, at }: Pick<Moment, "board" | "photos" | "at">): Picture[] {
  const many = photos.length > 1;
  return [
    ...photos.map((src, i) => ({ src, alt: `Photo ${many ? `${i + 1} ` : ""}of the board at ${clock(at)}` })),
    ...(board ? [{ lines: LINES[board], alt: `Example board at ${clock(at)}` }] : []),
  ];
}

function Thumb({ picture }: { picture: Picture }) {
  if ("src" in picture) return <img src={picture.src} alt="" loading="lazy" className="size-full object-cover" />;
  return (
    <span aria-hidden className="flex size-full flex-col justify-center bg-board px-1.5 font-hand text-[0.45rem] leading-[1.7] text-chalk">
      {picture.lines.map((line) => (
        <span key={line} className="truncate">
          {line}
        </span>
      ))}
    </span>
  );
}

/** A small picture of the board, for lists. */
export function BoardThumb({ moment }: { moment: Pick<Moment, "board" | "photos" | "at"> }) {
  const [first] = picturesOf(moment);
  return first ? <Thumb picture={first} /> : null;
}

/** The board at that minute. Small once there is an explanation, so both fit on one screen. */
export function Board({ moment, small }: { moment: Moment; small?: boolean }) {
  const pictures = picturesOf(moment);
  if (!pictures.length) return null;
  const [first] = pictures;
  const row = small ? pictures : pictures.slice(1);

  const thumbs = row.length > 0 && (
    <ul className="flex max-w-full gap-2 overflow-x-auto">
      {row.map((picture) => (
        <li key={picture.alt} className="shrink-0">
          <Enlarge pictures={pictures} at={pictures.indexOf(picture)} className="h-20 w-28 rounded-lg bg-desk">
            <Thumb picture={picture} />
          </Enlarge>
        </li>
      ))}
    </ul>
  );

  if (small) {
    return (
      <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2">
        {thumbs}
        <p className="leading-snug">
          <strong className="block">The board at {clock(moment.at)}</strong>
          <span className="text-ink-soft">Tap to enlarge</span>
        </p>
      </div>
    );
  }
  return (
    <div className="mt-8">
      {"src" in first ? (
        <Enlarge pictures={pictures} className="w-full rounded-md">
          <img src={first.src} alt={first.alt} className="w-full" />
        </Enlarge>
      ) : (
        <figure>
          <Enlarge pictures={pictures} className="w-full rounded-md bg-board px-5 py-6 font-hand text-[clamp(1.15rem,5.2vw,1.6rem)] leading-[1.75] text-chalk">
            {first.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </Enlarge>
          <figcaption className="mt-2 text-sm text-ink-soft">Example board from the demo class</figcaption>
        </figure>
      )}
      {row.length > 0 && (
        <>
          <p className="mt-3 mb-2 font-semibold">{row.length === 1 ? "One more from this minute" : `${row.length} more from this minute`}</p>
          {thumbs}
        </>
      )}
    </div>
  );
}
