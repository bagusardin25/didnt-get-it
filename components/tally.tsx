"use client";

import { useState } from "react";

const MOST = 40;

type Props = {
  count: number;
  got: number;
  onBoard?: boolean;
  /** Strokes appear one after another, for the moment you find out you weren't alone. */
  arrive?: boolean;
  label?: string;
};

/** One stroke per person who got lost here. A stroke turns yellow when that person gets it. */
export function Tally({ count, got, onBoard, arrive, label = `${got} of ${count} get it` }: Props) {
  const strokes = Math.min(count, MOST);
  const lit = count > MOST ? Math.round((got / count) * MOST) : got;
  // Only strokes that light up while you watch should move.
  const [before] = useState(lit);
  return (
    <div role="img" aria-label={label} className="flex flex-wrap items-end gap-x-[7px] gap-y-2 pl-1">
      {Array.from({ length: strokes }, (_, i) => (
        <i
          key={i}
          className={`h-8 w-[7px] -skew-x-6 rounded-[2px] ${arrive ? "land" : ""} ${
            i < lit
              ? `bg-marker ${i >= before ? "lit" : ""} ${onBoard ? "" : "ring-1 ring-ink/70"}`
              : onBoard
                ? "bg-chalk-soft/60"
                : "bg-ink-soft/35"
          }`}
          style={arrive ? { animationDelay: `${180 + i * 45}ms` } : undefined}
        />
      ))}
    </div>
  );
}
