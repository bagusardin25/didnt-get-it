"use client";

import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { useClass, useQuery } from "@/lib/class";
import { clock, crowd } from "@/lib/format";
import type { Moment } from "@/lib/types";
import { LectureLine } from "./lecture-line";
import { LoadError, Loading, Page } from "./page";

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

export function MomentRow({ moment }: { moment: Moment }) {
  const { base } = useClass();
  const cleared = moment.mine && moment.status === "got-it";
  const helped = moment.explanations.length;
  const note = moment.pending
    ? "Waiting for signal"
    : cleared
      ? "You got it"
      : helped === 0
        ? "No explanation yet"
        : helped === 1
          ? "1 explanation"
          : `${helped} explanations`;

  const row = "-mx-3 grid grid-cols-[3.6rem_1fr_auto] items-center gap-x-3 rounded-lg px-3 py-4";
  const content = (
    <>
      <span className={`self-start pt-px text-lg font-bold ${cleared ? "text-ink-soft" : ""}`}>
        {clock(moment.at)}
      </span>
      <span className="min-w-0">
        <span
          className={`block text-lg leading-snug font-semibold ${cleared ? "text-ink-soft line-through decoration-1" : ""}`}
        >
          {moment.words ?? (moment.photo ? "Photo of the board" : "No words yet")}
        </span>
        <span className="mt-1 block text-ink-soft">
          {crowd(moment.count, moment.mine)}
          <span aria-hidden> · </span>
          <span className={helped === 0 && !cleared ? "font-semibold text-ink" : ""}>{note}</span>
        </span>
      </span>
    </>
  );

  return (
    <li className="border-t border-line first:border-t-0">
      {moment.id.startsWith("tap-") ? (
        <div className={row}>{content}</div>
      ) : (
        <Link href={`${base}/m/${moment.id}`} className={`group ${row} hover:bg-desk`}>
          {content}
          <ChevronRight
            aria-hidden
            className="size-5 text-ink-soft transition-transform group-hover:translate-x-0.5"
          />
        </Link>
      )}
    </li>
  );
}

export function AfterClass() {
  const { base, demo } = useClass();
  const { data, problem, reload } = useQuery((api) => api.latest());

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data) return <Loading />;

  const { lecture, moments } = data;

  const mine = moments.filter((m) => m.mine);
  const theirs = moments.filter((m) => !m.mine);
  const withOthers = mine.some((m) => m.count > 1);

  return (
    <Page back={{ href: base, label: "Back to class" }} exam>
      <p className="text-ink-soft">
        {demo ? `${lecture.label}: ${lecture.title}` : `${lecture.title}, ${lecture.label}`}
      </p>
      <h1 className="mt-2 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {mine.length === 0 ? (
          moments.length === 0 ? "Nobody has tapped yet." : "You followed the whole class."
        ) : (
          <>
            You got lost {times(mine.length)}.{" "}
            {withOthers && <span className="marked marked-draw">You weren&rsquo;t the only one.</span>}
          </>
        )}
      </h1>

      <div className="mt-8">
        <LectureLine lecture={lecture} moments={moments} />
        <p className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-ink-soft">
          <span className="flex items-center gap-2">
            <i aria-hidden className="h-4 w-1.5 -skew-x-6 rounded-[2px] bg-marker ring-1 ring-ink/70" /> You
          </span>
          <span className="flex items-center gap-2">
            <i aria-hidden className="h-4 w-0.5 rounded-full bg-ink-soft" /> One classmate each
          </span>
        </p>
      </div>

      {mine.length > 0 && (
        <section className="mt-9">
          <h2 className="text-xl font-bold">Where you got lost</h2>
          <ul className="mt-1">
            {mine.map((m) => (
              <MomentRow key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      )}

      {theirs.length > 0 && (
        <section className="mt-9">
          <h2 className="text-xl font-bold">You followed these. Others didn&rsquo;t.</h2>
          <p className="mt-1 text-ink-soft">Explain one in a minute and everyone who was lost there gets it.</p>
          <ul className="mt-1">
            {theirs.map((m) => (
              <MomentRow key={m.id} moment={m} />
            ))}
          </ul>
        </section>
      )}
    </Page>
  );
}
