"use client";

import Link from "next/link";
import { useClass, useQuery } from "@/lib/class";
import { MomentRow } from "./after-class";
import { LoadError, Loading, Page } from "./page";

export function ExamList() {
  const { base } = useClass();
  const { data: groups, problem, reload } = useQuery((api) => api.stillLost());

  if (problem && !groups) return <LoadError problem={problem} onRetry={reload} />;
  if (!groups) return <Loading />;

  const left = groups.reduce((n, g) => n + g.moments.length, 0);

  return (
    <Page back={{ href: `${base}/after`, label: "Last class" }}>
      <p className="text-ink-soft">Before the exam</p>
      <h1 className="mt-2 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {left === 0 ? (
          "Nothing left. You cleared everything you marked."
        ) : (
          <>
            <span className="marked marked-draw">
              {left} {left === 1 ? "thing" : "things"}
            </span>{" "}
            you still don&rsquo;t get.
          </>
        )}
      </h1>
      <p className="mt-4 text-lg text-ink-soft">
        {left === 0
          ? "New marks from class will show up here."
          : "You marked these in class. Study them first."}
      </p>

      {groups.map(({ lecture, moments }) => (
        <section key={lecture.heading} className="mt-9">
          <h2 className="text-xl font-bold">{lecture.heading}</h2>
          <ul className="mt-1">
            {moments.map((m) => (
              <MomentRow key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      ))}

      {left === 0 && (
        <Link href={base} className="mt-8 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-paper">
          Back to class
        </Link>
      )}
    </Page>
  );
}
