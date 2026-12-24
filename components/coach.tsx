"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useClass } from "@/lib/class";

const STEPS = 5;

type Props = {
  step: 1 | 2 | 3 | 4 | 5;
  children: React.ReactNode;
  action?: { href: string; label: string };
  onBoard?: boolean;
};

/** Walks someone through the demo class. Real classes never show it. */
export function Coach({ step, children, action, onBoard }: Props) {
  const { demo } = useClass();
  if (!demo) return null;
  return (
    <aside
      aria-label="Demo guide"
      className={`mb-6 rounded-xl px-4 py-3 ${onBoard ? "bg-chalk text-ink" : "on-board bg-ink text-chalk"}`}
    >
      <p className={`flex items-center gap-2 text-sm font-bold ${onBoard ? "text-ink-soft" : "text-chalk-soft"}`}>
        Demo, step {step} of {STEPS}
        <span aria-hidden className="flex gap-1">
          {Array.from({ length: STEPS }, (_, i) => (
            <i
              key={i}
              className={`h-3.5 w-1 -skew-x-6 rounded-[1px] ${
                i < step ? (onBoard ? "bg-ink" : "bg-marker") : onBoard ? "bg-ink/20" : "bg-chalk-soft/40"
              }`}
            />
          ))}
        </span>
      </p>
      <p className="mt-1 text-lg leading-snug font-semibold">{children}</p>
      {action && (
        <Link
          href={action.href}
          className={`mt-2 -mb-1 flex min-h-11 w-fit items-center gap-2 font-bold underline decoration-2 underline-offset-4 ${
            onBoard ? "" : "text-marker"
          }`}
        >
          {action.label}
          <ArrowRight aria-hidden className="size-5" />
        </Link>
      )}
    </aside>
  );
}
