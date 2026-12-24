"use client";

import { useClass, useQuery } from "@/lib/class";
import type { DayView } from "@/lib/types";
import { Coach } from "./coach";
import { MomentCard } from "./moment-card";
import { useKeepPages } from "./offline";
import { LoadError, Loading, Page } from "./page";

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

/** A lecture from earlier the same day. */
function Earlier({ lecture, moments }: DayView) {
  return (
    <section className="mt-12 border-t-2 border-line pt-6">
      <h2 className="text-xl font-bold">Earlier: {lecture.label}</h2>
      <ul className="mt-3 space-y-3">
        {[...moments].sort((a, b) => Number(b.mine) - Number(a.mine)).map((m) => (
          <MomentCard key={m.id} moment={m} />
        ))}
      </ul>
    </section>
  );
}

export function AfterClass() {
  const { base, demo } = useClass();
  const { data, problem, reload } = useQuery((api) => api.latest());
  useKeepPages(
    (data ?? [])
      .flatMap((d) => d.moments)
      .filter((m) => m.mine && !m.pending)
      .slice(-10)
      .map((m) => `${base}/m/${m.id}`),
  );

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data) return <Loading />;

  const [{ lecture, moments }, ...earlier] = data;
  const mine = moments.filter((m) => m.mine);
  const theirs = moments.filter((m) => !m.mine);
  const withOthers = mine.some((m) => m.count > 1);

  let empty = "You followed the whole class.";
  if (moments.length === 0) empty = "Nobody has tapped yet.";

  return (
    <Page>
      <Coach step={2}>
        {mine.some((m) => m.explanations.length > 0)
          ? "Class is over. A classmate already explained yours. Open it."
          : "Class is over. Pick one you understand and explain it."}
      </Coach>
      <p className="text-ink-soft">
        {demo ? `${lecture.label}: ${lecture.title}` : `${lecture.title}, ${lecture.label}`}
      </p>
      <h1 className="mt-1 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {mine.length === 0 ? (
          empty
        ) : (
          <>
            You got lost {times(mine.length)}.{" "}
            {withOthers && <span className="marked marked-draw">You weren&rsquo;t the only one.</span>}
          </>
        )}
      </h1>
      {moments.length === 0 && (
        <p className="mt-4 text-lg text-ink-soft">When someone gets lost in class, it shows up here.</p>
      )}

      {mine.length > 0 && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">You didn&rsquo;t get</h2>
          <ul className="mt-3 space-y-3">
            {mine.map((m) => (
              <MomentCard key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      )}

      {theirs.length > 0 && (
        <section className="mt-10">
          <h2 className="text-xl font-bold">Classmates didn&rsquo;t get</h2>
          <p className="mt-1 text-ink-soft">If you understood it, explain it once. Everyone who was lost there gets it.</p>
          <ul className="mt-3 space-y-3">
            {theirs.map((m) => (
              <MomentCard key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      )}

      {earlier.map((day) => (
        <Earlier key={day.lecture.label} {...day} />
      ))}
    </Page>
  );
}
