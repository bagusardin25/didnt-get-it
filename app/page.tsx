import Link from "next/link";
import { JoinForm } from "@/components/join-form";
import { Scene } from "@/components/scene";
import { StartDemo } from "@/components/start-demo";
import { YourClasses } from "@/components/your-classes";

const STEPS = [
  { when: "10:42", what: "You get lost, so you tap once and keep listening.", then: "Nobody sees it was you." },
  { when: "11:15", what: "After class you see it: you + 11 others.", then: "Same minute, same spot." },
  { when: "19:30", what: "One classmate who got it takes a minute to explain it.", then: "All twelve of you can read it." },
  { when: "19:45", what: "“That helped.” Eleven people get it now.", then: "Whoever explained it sees the number." },
];

const START = [
  "Any student starts the class. It takes a name, nothing else.",
  "Post the link in the class chat, or show the QR code before the lecture.",
  "Everyone taps in every lecture, all semester. Whoever got it explains.",
];

export default function Home() {
  return (
    <main>
      <section className="on-board bg-board text-chalk">
        <div className="mx-auto max-w-6xl px-5 pt-6 pb-14 sm:px-10 lg:pb-20">
          <p className="text-lg font-bold">Didn&rsquo;t Get It</p>

          <div className="returning mt-8">
            <YourClasses />
            <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-5">
              <Link
                href="/new"
                className="flex min-h-14 items-center rounded-lg border-2 border-board-line px-6 text-lg font-bold hover:border-chalk-soft"
              >
                Start another class
              </Link>
              <JoinForm />
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-12 lg:mt-16 lg:grid-cols-[1.25fr_1fr] lg:items-center">
            <div>
              <h1 className="max-w-[15ch] text-[clamp(2.7rem,11.5vw,5rem)] leading-[0.98] font-extrabold tracking-[-0.045em]">
                At 10:42, <span className="marked">twelve people</span> got lost. Nobody asked.
              </h1>
              <p className="mt-7 max-w-[34ch] text-xl leading-snug text-chalk-soft sm:text-2xl">
                Tap when you&rsquo;re lost. A classmate who got it explains it once, for everyone who didn&rsquo;t.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3">
                <StartDemo />
                <Link
                  href="/new"
                  className="flex min-h-14 items-center rounded-lg border-2 border-board-line px-6 text-lg font-bold hover:border-chalk-soft"
                >
                  Start a class
                </Link>
              </div>
              <p className="mt-4 text-chalk-soft">No account, no names. The demo takes a minute.</p>
              <div className="newcomer mt-8">
                <JoinForm />
              </div>
            </div>
            <Scene />
          </div>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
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

          <div className="mt-20 grid gap-12 lg:grid-cols-2 lg:gap-16">
            <div>
              <h2 className="text-[clamp(1.7rem,5vw,2.4rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
                Start it for your class
              </h2>
              <ol className="mt-6 space-y-4">
                {START.map((text, i) => (
                  <li key={text} className="flex gap-4 text-xl leading-snug">
                    <span className="font-extrabold">{i + 1}</span>
                    {text}
                  </li>
                ))}
              </ol>
              <Link
                href="/new"
                className="mt-8 inline-flex min-h-14 items-center rounded-lg bg-marker px-7 text-lg font-bold hover:brightness-95"
              >
                Start a class
              </Link>
            </div>
            <div className="border-l-[7px] border-marker pl-6 lg:self-center">
              <p className="max-w-[36ch] text-2xl leading-snug">
                In a survey of 417 students in large science classes, <strong>47.7%</strong> said they never ask a question,
                all semester.
              </p>
              <a
                href="https://doi.org/10.1371/journal.pone.0243731"
                className="mt-3 inline-flex min-h-11 items-center font-semibold underline decoration-2 underline-offset-4"
              >
                Read the study
              </a>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
