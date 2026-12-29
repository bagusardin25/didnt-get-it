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
      className={`mb-6 rounded-2xl px-5 py-4 shadow-[0_6px_22px_-12px_rgba(22,33,28,0.35)] ${
        onBoard ? "bg-chalk text-ink" : "on-board bg-board text-chalk"
      }`}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className={`flex flex-wrap items-center gap-2 text-xs font-bold tracking-wide uppercase ${onBoard ? "text-ink-soft" : "text-chalk-soft"}`}>
            Demo, step {step} of {STEPS}
            <span aria-hidden className="flex gap-1">
              {Array.from({ length: STEPS }, (_, i) => (
                <i
                  key={i}
                  className={`h-3 w-1 -skew-x-6 rounded-[1px] ${
                    i < step ? (onBoard ? "bg-ink" : "bg-marker") : onBoard ? "bg-ink/20" : "bg-chalk-soft/35"
                  }`}
                />
              ))}
            </span>
          </p>
          <p className="mt-1 text-lg leading-snug font-semibold">{children}</p>
        </div>
        {action && (
          <Link
            href={action.href}
            className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-4 text-sm font-bold transition-colors ${
              onBoard ? "bg-ink text-paper hover:bg-board-raised" : "bg-marker text-ink hover:brightness-95"
            }`}
          >
            {action.label}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        )}
      </div>
    </aside>
  );
}
