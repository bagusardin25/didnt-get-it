"use client";

import { useEffect, useState } from "react";
import { people } from "@/lib/format";
import { Tally } from "./tally";

const PEOPLE = 12;
const GET_IT = 11;
/** When each part shows up, in ms. */
const LOST = 500;
const EXPLAINED = 2600;
const FIRST_GOT = 4200;
const EACH = 260;

/** The whole idea in eight seconds: twelve get lost, one explains, the strokes light up. */
export function Scene() {
  const [step, setStep] = useState(0);
  const got = Math.max(0, step - 2);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const all = setTimeout(() => setStep(2 + GET_IT), 0);
      return () => clearTimeout(all);
    }
    const timers = [LOST, EXPLAINED, ...Array.from({ length: GET_IT }, (_, i) => FIRST_GOT + i * EACH)].map((ms, i) =>
      setTimeout(() => setStep(i + 1), ms),
    );
    return () => timers.forEach(clearTimeout);
  }, []);

  return (
    <figure className="w-full max-w-md">
      <div className="rounded-2xl border-2 border-board-line bg-board-raised p-5 sm:p-6">
        <p className="text-chalk-soft">10:42, Economics 101</p>
        <p className="mt-1 text-2xl leading-tight font-bold">Why can&rsquo;t a poor country just print more money?</p>
        <div className="mt-5 min-h-8">{step >= 1 && <Tally count={PEOPLE} got={got} onBoard arrive={got === 0} />}</div>
        <p className="mt-2 min-h-6 font-semibold">
          {got > 0 ? `${got} of ${PEOPLE} get it now` : step >= 1 ? `${PEOPLE} people got lost here` : ""}
        </p>
        <div className="mt-4 min-h-44 sm:min-h-40">
          {step >= 2 && (
            <div className="rise rounded-xl bg-chalk p-4 text-ink">
              <p className="text-lg leading-snug">
                Ten loaves, ten dollars: a dollar each. Print ten more dollars and there are still ten loaves. Now they cost
                two. Nobody got richer.
              </p>
              <p className="mt-2 text-sm text-ink-soft">
                From a classmate
                <strong className="block min-h-5 text-ink">{got > 0 && `Helped ${people(got)}`}</strong>
              </p>
            </div>
          )}
        </div>
      </div>
      <figcaption className="mt-2 text-sm text-chalk-soft">Example with made-up numbers.</figcaption>
    </figure>
  );
}
