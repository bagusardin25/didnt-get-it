"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useState } from "react";
import { people } from "@/lib/format";
import { Tally } from "./tally";

const PEOPLE = 12;
const GET_IT = 11;
/** When each part shows up, in ms. */
const LOST = 450;
const EXPLAINED = 2400;
const FIRST_GOT = 3900;
const EACH = 240;

/** The whole idea in eight seconds: twelve get lost, one explains, the strokes light up. */
export function Scene() {
  const [run, setRun] = useState(0);
  const [step, setStep] = useState(0);
  const got = Math.max(0, step - 2);
  const done = step >= 2 + GET_IT;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const all = setTimeout(() => setStep(2 + GET_IT), 0);
      return () => clearTimeout(all);
    }
    const timers = [LOST, EXPLAINED, ...Array.from({ length: GET_IT }, (_, i) => FIRST_GOT + i * EACH)].map((ms, i) =>
      setTimeout(() => setStep(i + 1), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, [run]);

  function replay() {
    setStep(0);
    setRun((n) => n + 1);
  }

  return (
    <figure className="w-full max-w-md lg:justify-self-end">
      <div className="rounded-2xl border border-board-line/90 bg-board-raised/95 p-5 shadow-[0_24px_64px_-20px_rgba(0,0,0,0.55)] sm:p-6">
        <div className="flex items-center justify-between gap-3 text-sm text-chalk-soft">
          <p className="flex items-center gap-2 font-medium">
            <span aria-hidden className="size-2 rounded-full bg-marker" />
            10:42 · Economics 101
          </p>
          {done && (
            <button
              type="button"
              onClick={replay}
              className="-mr-1 inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-semibold text-chalk-soft transition-colors hover:bg-board hover:text-chalk"
            >
              <RotateCcw aria-hidden className="size-3.5" />
              Replay
            </button>
          )}
        </div>

        <p className="mt-2 text-2xl leading-tight font-bold tracking-[-0.02em]">
          Why can&rsquo;t a poor country just print more money?
        </p>

        <div className="mt-5 min-h-8">
          {step >= 1 && <Tally key={run} count={PEOPLE} got={got} onBoard arrive={got === 0} />}
        </div>
        <p className="mt-2.5 min-h-6 text-sm font-semibold text-chalk">
          {got > 0 ? `${got} of ${PEOPLE} get it now` : step >= 1 ? `${PEOPLE} people got lost here. Nobody asked.` : "\u00A0"}
        </p>

        <div className="mt-4 min-h-40 sm:min-h-36">
          {step >= 2 ? (
            <div className="rise rounded-xl bg-paper p-4 text-ink shadow-sm">
              <p className="text-[1.05rem] leading-snug">
                Ten loaves, ten dollars: a dollar each. Print ten more dollars and there are still ten loaves. Now they cost
                two. Nobody got richer.
              </p>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-line/80 pt-2.5 text-sm text-ink-soft">
                <span>From a classmate</span>
                <strong className="min-h-5 text-ink">{got > 0 && `Helped ${people(got)}`}</strong>
              </div>
            </div>
          ) : (
            <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-board-line/90 bg-board/40 p-4 text-center text-sm text-chalk-soft sm:min-h-36">
              Waiting for a classmate who got it…
            </div>
          )}
        </div>
      </div>
      <figcaption className="mt-2.5 text-sm text-chalk-soft">Example moment with made-up numbers.</figcaption>
    </figure>
  );
}
