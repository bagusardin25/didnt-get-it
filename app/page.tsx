import Link from "next/link";
import { StartDemo } from "@/components/start-demo";
import { LectureLine } from "@/components/lecture-line";
import { YourClasses } from "@/components/your-classes";
import type { Lecture, Moment } from "@/lib/types";

const at = (h: number, m: number) => h * 60 + m;

const lecture: Lecture = {
  title: "Eigenvalues",
  label: "Linear Algebra, week 9",
  heading: "Week 9: Eigenvalues",
  start: at(10, 0),
  end: at(11, 15),
};

const moment: Moment = {
  id: "story-1042",
  at: at(10, 42),
  count: 12,
  mine: true,
  status: "lost",
  taps: [],
  explanations: [],
};

const STEPS = [
  { when: "10:42", what: "You get lost, so you tap once and keep listening.", then: "Nobody sees your name." },
  { when: "11:15", what: "After class you see it: you + 11 others.", then: "Same minute, same spot." },
  { when: "19:30", what: "One classmate who got it explains it in a minute.", then: "All twelve of you can read it." },
];

export default function Home() {
  return (
    <main>
      <section className="on-board bg-board text-chalk">
        <div className="mx-auto flex min-h-[92dvh] max-w-5xl flex-col justify-between gap-12 px-5 pt-6 pb-10 sm:px-10">
          <p className="text-lg font-bold">Didn&rsquo;t Get It</p>
          <div>
            <h1 className="max-w-[15ch] text-[clamp(2.7rem,11.5vw,6.2rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">
              At 10:42, <span className="marked">twelve people</span> got lost. Nobody asked.
            </h1>
            <p className="mt-7 max-w-[34ch] text-xl leading-snug text-chalk-soft sm:text-2xl">
              Tap when you&rsquo;re lost. A classmate who got it explains it once, for everyone who didn&rsquo;t.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <StartDemo />
              <Link
                href="/new"
                className="flex min-h-14 items-center rounded-lg border-2 border-board-line px-6 text-lg font-bold hover:border-chalk-soft"
              >
                Start a class
              </Link>
              <p className="text-chalk-soft">No account needed.</p>
            </div>
          </div>
          <div className="space-y-10">
            <YourClasses />
            <LectureLine lecture={lecture} moments={[moment]} onBoard />
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-5xl px-5 py-16 sm:px-10 sm:py-24">
          <h2 className="text-[clamp(1.9rem,6vw,3.2rem)] leading-[1.05] font-extrabold tracking-[-0.03em]">
            One lecture, start to finish
          </h2>
          <ol className="mt-10">
            {STEPS.map((s) => (
              <li
                key={s.when}
                className="grid gap-x-8 gap-y-1 border-t border-line py-6 sm:grid-cols-[8rem_1fr_16rem] sm:items-baseline"
              >
                <span className="text-2xl font-extrabold sm:text-3xl">{s.when}</span>
                <span className="text-xl leading-snug font-semibold sm:text-2xl">{s.what}</span>
                <span className="text-lg text-ink-soft">{s.then}</span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-sm text-ink-soft">Example class with made-up numbers.</p>

          <p className="mt-16 max-w-[44ch] text-xl leading-relaxed">
            In a survey of 417 students in large science classes, <strong>47.7%</strong> said they never ask a question,
            all semester.{" "}
            <a
              href="https://doi.org/10.1371/journal.pone.0243731"
              className="font-semibold underline decoration-2 underline-offset-4"
            >
              Read the study
            </a>
          </p>
        </div>
      </section>
    </main>
  );
}
