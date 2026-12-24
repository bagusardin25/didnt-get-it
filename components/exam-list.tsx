"use client";

import Link from "next/link";
import { useClass, useQuery } from "@/lib/class";
import { Coach } from "./coach";
import { MomentCard } from "./moment-card";
import { LoadError, Loading, Page } from "./page";

export function ExamList() {
  const { base, demo } = useClass();
  const { data: groups, problem, reload } = useQuery((api) => api.stillLost());

  if (problem && !groups) return <LoadError problem={problem} onRetry={reload} />;
  if (!groups) return <Loading />;

  const left = groups.reduce((n, g) => n + g.moments.length, 0);

  return (
    <Page>
      <Coach step={4}>
        {left === 0 ? "All clear. That's the whole app." : "Whatever you still don't get waits here until the exam."}
      </Coach>
      <h1 className="text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {left === 0 ? (
          "Nothing left to study."
        ) : (
          <>
            Study{" "}
            <span className="marked marked-draw">
              {left} {left === 1 ? "thing" : "things"}
            </span>{" "}
            before the exam.
          </>
        )}
      </h1>
      <p className="mt-4 text-lg text-ink-soft">
        {left === 0
          ? "You got everything you marked. New marks from class show up here."
          : "You marked these in class and haven't said “Got it” yet."}
      </p>

      {groups.map(({ lecture, moments }) => (
        <section key={lecture.heading} className="mt-8">
          <h2 className="text-xl font-bold">{lecture.heading}</h2>
          <ul className="mt-3 space-y-3">
            {moments.map((m) => (
              <MomentCard key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      ))}

      <Link
        href={demo ? "/new" : base}
        className={`mt-8 flex min-h-14 items-center justify-center rounded-lg px-5 text-lg font-bold ${
          demo ? "bg-ink text-paper" : "border-2 border-line hover:border-ink"
        }`}
      >
        {demo ? "Start your own class" : "Back to class"}
      </Link>
    </Page>
  );
}
