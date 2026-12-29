"use client";

import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { useClass, useClassName, useQuery } from "@/lib/class";
import { people } from "@/lib/format";
import type { DayLink, Moment } from "@/lib/types";
import { Coach } from "./coach";
import { MomentCard, MomentRow } from "./moment-card";
import { useKeepPages } from "./offline";
import { LoadError, Loading, Page } from "./page";
import { Share } from "./share";
import { LectureTimeline } from "./timeline";

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);
const spots = (n: number) => (n === 1 ? "1 spot" : `${n} spots`);
const canExplain = (m: Moment) => m.questions.length > 0 || m.photos.length > 0;

/** Every lecture stays open, because the best explanation can come a week later. */
function Days({ days, shown, onPick }: { days: DayLink[]; shown: string; onPick: (day: string) => void }) {
  if (days.length < 2) return null;
  return (
    <div role="group" aria-label="Lecture" className="-mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 lg:mx-0 lg:px-0">
      {days.map((d) => (
        <button
          key={d.day}
          type="button"
          aria-pressed={d.day === shown}
          onClick={() => onPick(d.day)}
          className={`min-h-11 shrink-0 rounded-full border px-4 font-semibold transition-colors ${
            d.day === shown ? "border-ink bg-ink text-paper" : "border-line bg-paper hover:border-ink/50 hover:bg-desk/60"
          }`}
        >
          {d.label}
          <span className={`ml-1.5 ${d.day === shown ? "text-chalk-soft" : "text-ink-soft"}`}>{d.count}</span>
        </button>
      ))}
    </div>
  );
}

function Lists() {
  const { base, demo } = useClass();
  const name = useClassName();
  const wanted = useSearchParams().get("day") ?? undefined;
  const { data, problem, reload } = useQuery((api) => api.after(wanted), wanted ?? "");
  useKeepPages(
    (data?.lectures ?? [])
      .flatMap((d) => d.moments)
      .filter((m) => m.mine && !m.pending)
      .slice(-10)
      .map((m) => `${base}/m/${m.id}`),
  );

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data) return <Loading />;

  const { lectures, days, waiting, helped, day } = data;
  const [{ lecture, moments }, ...earlier] = lectures;
  const all = lectures.flatMap((l) => l.moments);
  const mine = moments.filter((m) => m.mine);
  const others = all.filter((m) => !m.mine);
  const here = others.filter((m) => m.open);
  const open = [...here, ...waiting.filter((m) => !all.some((x) => x.id === m.id))].sort(
    (a, b) => Number(canExplain(b)) - Number(canExplain(a)) || b.count - a.count,
  );
  const explained = others.filter((m) => !m.open);
  const waitingHere = all.filter((m) => m.open).length;
  const twoColumns = mine.length > 0 && others.length + open.length > 0;
  // On a laptop, a short list of mine leaves room below it.
  const besideMine = twoColumns && open.length > all.filter((m) => m.mine).length;
  const read = mine.find((m) => m.status === "lost" && m.explanations.length > 0);

  const title = () => {
    if (mine.length) {
      return (
        <>
          You got lost {times(mine.length)}.{" "}
          {mine.some((m) => m.count > 1) && <span className="marked marked-draw">You weren&rsquo;t the only one.</span>}
        </>
      );
    }
    if (all.length === 0) return "Nobody has tapped yet.";
    if (open.length) {
      return (
        <>
          You kept up. <span className="marked marked-draw">{spots(open.length)}</span> still {open.length === 1 ? "needs" : "need"}{" "}
          someone who did.
        </>
      );
    }
    return "You kept up, and everything is explained.";
  };

  return (
    <Page wide>
      <Days
        days={days}
        shown={day}
        onPick={(next) => window.history.replaceState(null, "", next === days[0].day ? `${base}/after` : `${base}/after?day=${next}`)}
      />
      {read ? (
        <Coach step={2} action={{ href: `${base}/m/${read.id}`, label: "Open the explanation" }}>
          Class is over. A classmate already explained the part you missed.
        </Coach>
      ) : (
        <Coach step={helped > 0 ? 5 : 4} action={helped > 0 ? { href: `${base}/exam`, label: "See the exam list" } : undefined}>
          {helped > 0 ? "That's the whole loop. One last thing: the exam list." : "Pick one you understand and explain it."}
        </Coach>
      )}

      <p className="text-ink-soft">{lecture.heading}</p>
      <h1 className="mt-1 max-w-[18ch] text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        {title()}
      </h1>
      {all.length === 0 && (
        <p className="mt-4 text-lg text-ink-soft">When someone gets lost in class, it shows up here, without a name.</p>
      )}

      {helped > 0 && (
        <p className="mt-5 rounded-xl border border-line/80 border-l-[6px] border-l-marker bg-desk/60 py-3 pr-4 pl-4 text-lg leading-snug">
          <strong>{people(helped)} got it because of you.</strong>
          <span className="block text-ink-soft">Nobody knows it was you. Thank you anyway.</span>
        </p>
      )}

      <LectureTimeline lecture={lecture} moments={moments} />

      <div className={twoColumns ? "lg:grid lg:grid-cols-2 lg:grid-rows-[auto_1fr] lg:gap-x-12" : "lg:max-w-xl"}>
        {(mine.length > 0 || earlier.some((l) => l.moments.some((m) => m.mine))) && (
          <section className={`mt-9 ${besideMine ? "" : "lg:row-span-2"}`}>
            <h2 className="text-xl font-bold">You didn&rsquo;t get</h2>
            <ul className="mt-3 space-y-3">
              {mine.map((m) => (
                <MomentCard key={m.id} moment={m} />
              ))}
            </ul>
            {earlier.map((l) => {
              const before = l.moments.filter((m) => m.mine);
              return before.length === 0 ? null : (
                <div key={l.lecture.label} className="mt-7">
                  <h3 className="font-bold">Earlier: {l.lecture.label}</h3>
                  <ul className="mt-3 space-y-3">
                    {before.map((m) => (
                      <MomentCard key={m.id} moment={m} />
                    ))}
                  </ul>
                </div>
              );
            })}
          </section>
        )}

        {open.length > 0 && (
          <section className={`mt-9 lg:col-start-2 ${besideMine ? "lg:row-span-2" : ""}`}>
            <h2 className="text-xl font-bold">Can you explain one?</h2>
            <p className="mt-1 text-ink-soft">One minute from you reaches everyone who was lost there.</p>
            <ul className="mt-3 space-y-3">
              {open.map((m) => (
                <MomentCard key={m.id} moment={m} showDay={!all.some((x) => x.id === m.id)} />
              ))}
            </ul>
          </section>
        )}
        {explained.length > 0 && (
          <section className={`mt-9 ${besideMine ? "" : "lg:col-start-2"}`}>
            <h2 className="text-xl font-bold">Already explained</h2>
            <p className="mt-1 text-ink-soft">Worth a read if you weren&rsquo;t sure either.</p>
            <ul className="mt-1">
              {explained.map((m) => (
                <MomentRow key={m.id} moment={m} />
              ))}
            </ul>
          </section>
        )}
      </div>

      {all.length > 0 && (
        <div className={twoColumns ? "mt-10 lg:max-w-md" : "mt-10 max-w-xl"}>
          <Share
            label="Post this list to the class chat"
            path={days[0]?.day === day ? `${base}/after` : `${base}/after?day=${day}`}
            text={`${name}, ${demo ? lecture.title : lecture.label.replace("Today", "today")}: people got lost at ${spots(all.length)}. ${
              waitingHere ? `${waitingHere} still ${waitingHere === 1 ? "needs" : "need"} an explanation. Got a minute?` : "All explained now."
            }`}
          />
        </div>
      )}
    </Page>
  );
}

export function AfterClass() {
  return (
    <Suspense fallback={<Loading />}>
      <Lists />
    </Suspense>
  );
}
