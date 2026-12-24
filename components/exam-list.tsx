"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useClass, useQuery } from "@/lib/class";
import { Coach } from "./coach";
import { MomentCard, MomentRow } from "./moment-card";
import { LoadError, Loading, Page } from "./page";

export function ExamList() {
  const { base, demo } = useClass();
  const { data, problem, reload } = useQuery((api) => api.exam());

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data) return <Loading />;

  const { lost, done, hardest } = data;
  const left = lost.reduce((n, g) => n + g.moments.length, 0);
  const total = left + done.length;

  return (
    <Page wide>
      <Coach step={5} action={{ href: "/new", label: "Start your own class" }}>
        {left === 0
          ? "All clear. That's the whole app: get help, give help, keep what's left."
          : "Whatever you still don't get waits here until the exam. That's the whole app."}
      </Coach>
      <h1 className="max-w-[16ch] text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {left > 0 ? (
          <>
            Study{" "}
            <span className="marked marked-draw">
              {left} {left === 1 ? "thing" : "things"}
            </span>{" "}
            before the exam.
          </>
        ) : (
          "Nothing left to study."
        )}
      </h1>
      <p className="mt-4 max-w-[44ch] text-lg text-ink-soft">
        {left > 0
          ? `You marked ${total === 1 ? "this" : "these"} and don't get ${total === 1 ? "it" : "them"} yet.${done.length ? ` ${done.length} of ${total} done.` : ""}`
          : total > 0
            ? "You get everything you marked. New marks from class show up here."
            : "Tap “I'm lost” in class, or pick something below you didn't get either."}
      </p>

      <div className={left > 0 && hardest.length > 0 ? "lg:grid lg:grid-cols-2 lg:gap-12" : "lg:max-w-xl"}>
        {left > 0 && (
          <div>
            {lost.map(({ lecture, moments }) => (
              <section key={lecture.heading} className="mt-9">
                <h2 className="text-xl font-bold">{lecture.heading}</h2>
                <ul className="mt-3 space-y-3">
                  {moments.map((m) => (
                    <MomentCard key={m.id} moment={m} />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}

        {hardest.length > 0 && (
          <section className="mt-9">
            <h2 className="text-xl font-bold">Where the class got stuck most</h2>
            <p className="mt-1 text-ink-soft">Not on your list. Check that you really get these.</p>
            <ul className="mt-1">
              {hardest.map((m) => (
                <MomentRow key={m.id} moment={m} showDay />
              ))}
            </ul>
          </section>
        )}
      </div>

      {done.length > 0 && (
        <details className="group mt-9 max-w-xl border-t border-line pt-2">
          <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 rounded text-xl font-bold [&::-webkit-details-marker]:hidden">
            {done.length === 1 ? "1 thing you get now" : `${done.length} things you get now`}
            <ChevronDown aria-hidden className="size-5 shrink-0 text-ink-soft group-open:rotate-180" />
          </summary>
          <ul>
            {done.map((m) => (
              <MomentRow key={m.id} moment={m} showDay />
            ))}
          </ul>
        </details>
      )}

      {!demo && total === 0 && hardest.length === 0 && (
        <Link
          href={base}
          className="mt-8 flex min-h-14 max-w-xl items-center justify-center rounded-lg border-2 border-line px-5 text-lg font-bold hover:border-ink"
        >
          Back to class
        </Link>
      )}
    </Page>
  );
}
