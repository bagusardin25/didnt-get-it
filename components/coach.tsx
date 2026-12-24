"use client";

import { useClass } from "@/lib/class";

const STEPS = 4;

/** Walks someone through the demo class. Real classes never show it. */
export function Coach({ step, children }: { step: 1 | 2 | 3 | 4; children: React.ReactNode }) {
  const { demo } = useClass();
  if (!demo) return null;
  return (
    <aside aria-label="Demo guide" className="mb-5 rounded-xl bg-marker px-4 py-3 text-ink">
      <p className="text-sm font-bold">
        Demo, step {step} of {STEPS}
      </p>
      <p className="mt-0.5 text-lg leading-snug font-semibold">{children}</p>
    </aside>
  );
}
