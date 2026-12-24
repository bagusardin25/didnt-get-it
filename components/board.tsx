/* eslint-disable @next/next/no-img-element */
import type { Moment } from "@/lib/types";

const LINES: Record<NonNullable<Moment["board"]>, string[]> = {
  shift: ["Av = λv", "Av − λv = 0", "(A − λI) v = 0"],
  eigen: ["(A − λI) v = 0,  v ≠ 0", "so  det(A − λI) = 0", "solve for λ"],
  multiplicity: ["det(A − λI) = (λ − 2)²(λ − 5)", "λ = 2,  multiplicity 2", "λ = 5,  multiplicity 1"],
  span: ["span{v₁, v₂, v₃} = R²", "basis: {v₁, v₂}"],
};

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
