"use client";

import { Check, ChevronDown, Copy, Search, X } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useClass, useClassName, useQuery } from "@/lib/class";
import { useCopy } from "@/lib/copy";
import { clock } from "@/lib/format";
import { studyList } from "@/lib/study-list";
import type { DayView, Moment } from "@/lib/types";
import { Coach } from "./coach";
import { MomentCard, MomentRow } from "./moment-card";
import { LoadError, Loading, Page } from "./page";

type Filter = "all" | "explained" | "waiting";

function matchesQuery(moment: Moment, heading: string, query: string): boolean {
  if (!query) return true;
  const hay = [
    heading,
    clock(moment.at),
    ...moment.questions.map((q) => q.text),
    ...moment.explanations.map((e) => e.text),
  ]
    .join(" ")
    .toLowerCase();
  return hay.includes(query);
}

/** Studying often happens in someone's own notes, so the list can go there. */
function CopyList({ lost }: { lost: DayView[] }) {
  const { base } = useClass();
  const name = useClassName();
  const [copied, copy] = useCopy();
  const [byHand, setByHand] = useState("");

  async function run() {
    const text = studyList(name, lost, (id) => `${window.location.origin}${base}/m/${id}`);
    setByHand((await copy(text)) ? "" : text);
  }

  return (
    <div className="mt-5 max-w-xl">
      <button
        type="button"
        onClick={() => void run()}
        className="flex min-h-12 items-center gap-2 rounded-xl border border-line bg-paper px-4 font-bold transition-colors hover:border-ink/50 hover:bg-desk/50"
      >
        {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
        <span role="status">{copied ? "Copied, paste it in your notes" : "Copy study list"}</span>
      </button>
      {byHand && (
        <div className="rise mt-3 rounded-2xl border border-line/80 bg-desk/80 p-4">
          <p className="font-semibold">This browser doesn&rsquo;t allow copying. Select the text instead.</p>
          <p className="mt-2 leading-snug break-words whitespace-pre-wrap select-all">{byHand}</p>
        </div>
      )}
    </div>
  );
}

export function ExamList() {
  const { base, demo } = useClass();
  const { data, problem, reload } = useQuery((api) => api.exam());
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data) return <Loading />;

  const { lost, done, hardest } = data;
  const allLost = lost.flatMap((g) => g.moments);
  const left = allLost.length;
  const total = left + done.length;
  const readyCount = allLost.filter((m) => m.explanations.length > 0).length;
  const waitingCount = left - readyCount;

  const q = search.trim().toLowerCase();
  const filteredLost = lost
    .map((group) => ({
      ...group,
      moments: group.moments.filter((m) => {
        if (filter === "explained" && m.explanations.length === 0) return false;
        if (filter === "waiting" && m.explanations.length > 0) return false;
        return matchesQuery(m, group.lecture.heading, q);
      }),
    }))
    .filter((group) => group.moments.length > 0);
  const shownCount = filteredLost.reduce((n, g) => n + g.moments.length, 0);
  const hasFilters = left >= 2;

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
            : `Tap “I'm lost” in class${hardest.length ? ", or pick something below you didn't get either" : ""}.`}
      </p>
      {left > 0 && <CopyList lost={lost} />}
      {!demo && total === 0 && (
        <p className="mt-5 max-w-xl rounded-xl border border-line/80 border-l-[6px] border-l-marker bg-desk/60 py-3 pr-4 pl-4 text-lg leading-snug">
          <strong>Marked something before?</strong>{" "}
          <span className="text-ink-soft">
            Your list stays in the browser you tapped in. If that was inside WhatsApp or another app, open the class link
            there again.
          </span>
        </p>
      )}

      {hasFilters && (
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div role="group" aria-label="Filter exam list" className="flex flex-wrap gap-2">
            {(
              [
                { id: "all", label: "All", count: left },
                { id: "explained", label: "Ready to read", count: readyCount },
                { id: "waiting", label: "Waiting", count: waitingCount },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                aria-pressed={filter === item.id}
                onClick={() => setFilter(item.id)}
                className={`min-h-11 rounded-full border px-4 text-sm font-semibold transition-colors ${
                  filter === item.id
                    ? "border-ink bg-ink text-paper"
                    : "border-line bg-paper text-ink hover:border-ink/50 hover:bg-desk/60"
                }`}
              >
                {item.label}
                <span className={`ml-1.5 ${filter === item.id ? "text-chalk-soft" : "text-ink-soft"}`}>{item.count}</span>
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-ink-soft" />
            <input
              type="text"
              inputMode="search"
              enterKeyHint="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search your exam list…"
              aria-label="Search your exam list"
              className="min-h-11 w-full rounded-xl border border-line bg-paper pr-10 pl-10 text-base transition-colors placeholder:text-ink-soft/75 focus:border-ink focus:outline-none"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Clear search"
                className="absolute top-1/2 right-1.5 grid size-9 -translate-y-1/2 place-items-center rounded-lg text-ink-soft hover:bg-desk hover:text-ink"
              >
                <X aria-hidden className="size-4" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className={left > 0 && hardest.length > 0 ? "lg:grid lg:grid-cols-2 lg:gap-12" : "lg:max-w-xl"}>
        {left > 0 && (
          <div>
            {shownCount > 0 ? (
              filteredLost.map(({ lecture, moments }) => (
                <section key={lecture.heading} className="mt-9">
                  <h2 className="text-xl font-bold">{lecture.heading}</h2>
                  <ul className="mt-3 space-y-3">
                    {moments.map((m) => (
                      <MomentCard key={m.id} moment={m} />
                    ))}
                  </ul>
                </section>
              ))
            ) : (
              <div className="mt-9 rounded-2xl border border-line/85 bg-desk/60 p-6">
                <p className="font-bold">Nothing matches that filter.</p>
                <p className="mt-1 text-ink-soft">Try another word or show everything on your list.</p>
                <button
                  type="button"
                  onClick={() => {
                    setFilter("all");
                    setSearch("");
                  }}
                  className="mt-4 min-h-11 rounded-xl border border-line bg-paper px-4 font-bold transition-colors hover:border-ink/50"
                >
                  Show all ({left})
                </button>
              </div>
            )}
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
            <ChevronDown aria-hidden className="size-5 shrink-0 text-ink-soft transition-transform group-open:rotate-180" />
          </summary>
          <ul>
            {done.map((m) => (
              <MomentRow key={m.id} moment={m} showDay />
            ))}
          </ul>
        </details>
      )}

      {!demo && total > 0 && (
        <p className="mt-9 text-ink-soft">This list stays in this browser only. Use the same one until the exam.</p>
      )}

      {!demo && total === 0 && hardest.length === 0 && (
        <Link
          href={base}
          className="mt-8 flex min-h-14 max-w-xl items-center justify-center rounded-xl border border-line bg-paper px-5 text-lg font-bold transition-colors hover:border-ink/50 hover:bg-desk/50"
        >
          Back to class
        </Link>
      )}
    </Page>
  );
}
