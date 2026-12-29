"use client";

import Link from "next/link";
import { useClass } from "@/lib/class";
import { clock, headline, people } from "@/lib/format";
import { timelinePoints } from "@/lib/timeline";
import type { Lecture, Moment } from "@/lib/types";

/** The shape of a lecture at a glance: taller bars mean more classmates got lost there. */
export function LectureTimeline({ lecture, moments }: { lecture: Lecture; moments: Moment[] }) {
  const { base } = useClass();
  if (moments.length < 2) return null;

  const points = timelinePoints(lecture, moments);
  const peak = [...moments].sort((a, b) => b.count - a.count)[0];
  const start = Math.min(lecture.start, points[0].moment.at);
  const end = Math.max(lecture.end, points[points.length - 1].moment.at);

  return (
    <section
      aria-label="Lecture timeline"
      className="mt-7 rounded-2xl border border-line/85 bg-desk/65 p-4 shadow-[0_2px_10px_-4px_rgba(22,33,28,0.05)] sm:p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-bold text-ink">Where the lecture got tough</p>
        <p className="text-sm text-ink-soft">
          Peak at <strong className="text-ink">{clock(peak.at)}</strong> ({people(peak.count)})
        </p>
      </div>

      <div className="relative mt-4 h-20">
        <div aria-hidden className="absolute right-0 bottom-5 left-0 h-0.5 rounded-full bg-line" />
        {points.map(({ moment, percent, height }) => {
          const unsent = moment.id.startsWith("tap-");
          const barPx = Math.round(height * 42);
          const label = `${clock(moment.at)}, ${people(moment.count)}${headline(moment) ? `: ${headline(moment)}` : ""}`;
          const bar = (
            <>
              <span
                aria-hidden
                style={{ height: `${barPx}px` }}
                className={`block w-2.5 -skew-x-6 rounded-[2px] transition-transform duration-150 group-hover:scale-y-110 ${
                  moment.mine ? "bg-marker ring-1 ring-ink/70" : moment.open ? "bg-ink" : "bg-ink-soft/45"
                }`}
              />
              <span className="mt-1.5 text-[0.7rem] leading-none font-semibold text-ink-soft group-hover:text-ink">{clock(moment.at)}</span>
            </>
          );

          const common =
            "group absolute bottom-0 flex -translate-x-1/2 flex-col items-center rounded px-1 pt-1 focus-visible:z-10";
          return unsent ? (
            <span key={moment.id} style={{ left: `${percent}%` }} className={common} aria-label={label}>
              {bar}
            </span>
          ) : (
            <Link key={moment.id} href={`${base}/m/${moment.id}`} style={{ left: `${percent}%` }} className={common} aria-label={label} title={label}>
              {bar}
            </Link>
          );
        })}
      </div>

      <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-ink-soft">
        <span>
          {clock(start)} – {clock(end)}
        </span>
        <span className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden className="inline-block h-3 w-1.5 -skew-x-6 rounded-[1px] bg-marker ring-1 ring-ink/60" />
            You tapped
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden className="inline-block h-3 w-1.5 -skew-x-6 rounded-[1px] bg-ink" />
            Needs explanation
          </span>
          <span className="inline-flex items-center gap-1.5">
            <i aria-hidden className="inline-block h-3 w-1.5 -skew-x-6 rounded-[1px] bg-ink-soft/45" />
            Explained
          </span>
        </span>
      </div>
    </section>
  );
}
