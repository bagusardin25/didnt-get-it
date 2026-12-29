"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useClass, useQuery } from "@/lib/class";
import { clock, headline, people, stillLost, stillUnclear } from "@/lib/format";

/** Right after someone got help is the best time to ask them to help. */
export function HelpNext({ except, thanks }: { except: string; thanks: boolean }) {
  const { base } = useClass();
  const { data } = useQuery((api) => api.after(), "", false);
  const next = data?.waiting.find((m) => m.id !== except);
  if (!next) return null;
  return (
    <section className="rise on-board mt-8 rounded-2xl border border-board-line/80 bg-board p-5 text-chalk shadow-[0_14px_34px_-18px_rgba(22,33,28,0.55)]">
      <h2 className="text-xl leading-snug font-bold">
        {thanks ? "Someone explained this for you. Can you do one back?" : "Got another minute?"}
      </h2>
      <p className="mt-3 text-chalk-soft">
        {people(stillLost(next))} still {stillLost(next) === 1 ? "doesn't" : "don't"} get this
      </p>
      <p className="mt-1 text-xl leading-snug font-bold break-words">
        {stillUnclear(next) ?? headline(next) ?? `The photo from ${clock(next.at)}`}
      </p>
      <Link
        href={`${base}/m/${next.id}`}
        className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-xl bg-marker px-5 text-lg font-bold text-ink transition-all hover:brightness-95 active:scale-[0.99]"
      >
        I can explain this
        <ArrowRight aria-hidden className="size-5" />
      </Link>
    </section>
  );
}
