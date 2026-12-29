import { ArrowUpRight, EyeOff, HeartHandshake, UserX, WifiOff } from "lucide-react";
import Link from "next/link";
import { BrandMark } from "@/components/brand";
import { JoinForm } from "@/components/join-form";
import { Scene } from "@/components/scene";
import { StartDemo } from "@/components/start-demo";
import { YourClasses } from "@/components/your-classes";

const STEPS = [
  {
    when: "10:42",
    phase: "In class",
    what: "You get lost, so you tap once and keep listening.",
    then: "Dark screen, one big button. Nobody sees it was you.",
    visual: "tap" as const,
  },
  {
    when: "11:15",
    phase: "After class",
    what: "You see it: you + 11 others stuck at the same minute.",
    then: "Taps within 90 seconds group into one spot automatically.",
    visual: "crowd" as const,
  },
  {
    when: "19:30",
    phase: "One answer",
    what: "A classmate who got it explains it in under a minute.",
    then: "Text, a photo of their notes, or voice. All twelve receive it.",
    visual: "explain" as const,
  },
  {
    when: "19:45",
    phase: "Got it",
    what: "“That helped.” Eleven strokes light up yellow.",
    then: "Whoever explained sees the number. What's left waits on your exam list.",
    visual: "helped" as const,
  },
];

const TRUST = [
  {
    Icon: EyeOff,
    title: "Your lecturer never sees it",
    body: "This isn't a confusion button sent to the professor. It's strictly classmates helping classmates.",
  },
  {
    Icon: UserX,
    title: "No accounts, no names",
    body: "No sign-up, no usernames, no profile. Even if you tap five times in one lecture, nobody can link them to you.",
  },
  {
    Icon: WifiOff,
    title: "Built for bad lecture hall signal",
    body: "Taps save on your phone first and send on their own when signal returns, keeping the exact minute you tapped.",
  },
  {
    Icon: HeartHandshake,
    title: "No points, no leaderboards",
    body: "Classmates explain because they see how many people they actually helped — without turning learning into a contest.",
  },
];

const START = [
  "Any student starts the class. It takes a name, nothing else.",
  "Drop the link in the class chat, or put the QR slide up before the lecture.",
  "Everyone taps in every lecture, all semester. Whoever got it explains.",
];

function StepVisual({ kind }: { kind: (typeof STEPS)[number]["visual"] }) {
  if (kind === "tap") {
    return (
      <div aria-hidden className="flex items-center justify-between rounded-xl bg-board px-4 py-3 text-chalk">
        <span className="text-lg font-extrabold tracking-tight">I&rsquo;m lost</span>
        <span className="rounded-md bg-marker px-2 py-0.5 text-xs font-bold text-ink">Saved 10:42</span>
      </div>
    );
  }
  if (kind === "crowd") {
    return (
      <div aria-hidden className="flex items-center justify-between gap-3 rounded-xl bg-desk px-4 py-3">
        <span className="flex items-end gap-1">
          {Array.from({ length: 12 }, (_, i) => (
            <i key={i} className="h-5 w-1.5 -skew-x-6 rounded-[1px] bg-ink-soft/45" />
          ))}
        </span>
        <span className="text-sm font-bold text-ink">You + 11 others</span>
      </div>
    );
  }
  if (kind === "explain") {
    return (
      <div aria-hidden className="rounded-xl bg-desk px-4 py-3 text-sm leading-snug text-ink">
        <span className="block font-semibold">&ldquo;Ten loaves, $10 = $1 each. Double the money, same loaves…&rdquo;</span>
        <span className="mt-1 block text-xs text-ink-soft">From a classmate · text, photo, or voice</span>
      </div>
    );
  }
  return (
    <div aria-hidden className="flex items-center justify-between gap-3 rounded-xl bg-desk px-4 py-3">
      <span className="flex items-end gap-1">
        {Array.from({ length: 12 }, (_, i) => (
          <i
            key={i}
            className={`h-5 w-1.5 -skew-x-6 rounded-[1px] ${
              i < 11 ? "bg-marker ring-1 ring-ink/60" : "bg-ink-soft/35"
            }`}
          />
        ))}
      </span>
      <span className="text-sm font-bold text-ink">11 of 12 get it</span>
    </div>
  );
}

export default function Home() {
  return (
    <main className="bg-paper">
      <section className="on-board bg-board text-chalk">
        <div className="mx-auto max-w-6xl px-5 pt-5 pb-16 sm:px-10 lg:pb-24">
          <header className="flex items-center justify-between gap-4">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2.5 text-lg font-bold tracking-tight">
              <BrandMark onBoard />
              Didn&rsquo;t Get It
            </Link>
            <nav aria-label="Primary" className="flex items-center gap-2 sm:gap-5">
              <a
                href="#how-it-works"
                className="hidden min-h-11 items-center px-2 text-sm font-semibold text-chalk-soft transition-colors hover:text-chalk sm:inline-flex"
              >
                How it works
              </a>
              <a
                href="#privacy"
                className="hidden min-h-11 items-center px-2 text-sm font-semibold text-chalk-soft transition-colors hover:text-chalk sm:inline-flex"
              >
                Why it&rsquo;s safe
              </a>
              <Link
                href="/new"
                className="inline-flex min-h-11 items-center rounded-xl border border-board-line bg-board-raised/70 px-4 text-sm font-bold text-chalk transition-colors hover:border-chalk-soft hover:bg-board-raised"
              >
                Start a class
              </Link>
            </nav>
          </header>

          <div className="returning mt-8 rounded-2xl border border-board-line/80 bg-board-raised/40 p-5 sm:p-6">
            <YourClasses />
            <div className="mt-5 flex flex-wrap items-end gap-x-6 gap-y-5 border-t border-board-line/70 pt-5">
              <Link
                href="/new"
                className="flex min-h-12 items-center rounded-xl border border-board-line bg-board-raised px-5 font-bold transition-colors hover:border-chalk-soft"
              >
                Start another class
              </Link>
              <JoinForm />
            </div>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-12 lg:mt-16 lg:grid-cols-[1.22fr_1fr] lg:items-center">
            <div>
              <p className="inline-flex items-center gap-2 rounded-full border border-board-line bg-board-raised/80 px-3 py-1.5 text-xs font-semibold text-chalk-soft sm:px-3.5 sm:text-sm">
                <span aria-hidden className="inline-block h-3 w-1 shrink-0 -skew-x-6 rounded-[1px] bg-marker" />
                Anonymous peer help for university lectures
              </p>
              <h1 className="mt-5 max-w-[16ch] text-[clamp(2.45rem,9.5vw,4.35rem)] leading-[1.03] font-extrabold tracking-[-0.04em]">
                Lost in class? <span className="marked">Tap once.</span> Someone who got it explains it.
              </h1>
              <p className="mt-6 max-w-[38ch] text-xl leading-snug text-chalk-soft sm:text-2xl">
                No names, no account. One explanation reaches everyone who got stuck at the same minute.
              </p>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <StartDemo />
                <Link
                  href="/new"
                  className="inline-flex min-h-14 items-center rounded-xl border border-board-line bg-board-raised/50 px-6 text-lg font-bold transition-colors hover:border-chalk-soft hover:bg-board-raised"
                >
                  Start a class
                </Link>
              </div>
              <p className="mt-4 text-sm text-chalk-soft">The demo takes a minute. No sign-up needed.</p>
              <div className="newcomer mt-9 border-t border-board-line/70 pt-7">
                <JoinForm />
              </div>
            </div>
            <Scene />
          </div>
        </div>
      </section>

      <section id="how-it-works" className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-bold tracking-wide text-ink-soft uppercase">How it works</p>
            <h2 className="mt-2 text-[clamp(1.9rem,6vw,3.1rem)] leading-[1.06] font-extrabold tracking-[-0.03em]">
              One lecture, start to finish
            </h2>
            <p className="mt-3 text-lg text-ink-soft">
              Four quiet moments — from tapping under the desk to crossing it off your exam list.
            </p>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2">
            {STEPS.map((s) => (
              <li
                key={s.when}
                className="flex flex-col justify-between gap-5 rounded-2xl border border-line/90 bg-paper p-6 shadow-[0_2px_10px_-4px_rgba(22,33,28,0.06)]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-2xl font-extrabold tracking-tight">{s.when}</span>
                    <span className="rounded-full bg-desk px-3 py-1 text-xs font-bold text-ink-soft">{s.phase}</span>
                  </div>
                  <p className="mt-3 text-xl leading-snug font-bold">{s.what}</p>
                  <p className="mt-2 text-base leading-relaxed text-ink-soft">{s.then}</p>
                </div>
                <StepVisual kind={s.visual} />
              </li>
            ))}
          </ol>
          <p className="mt-4 text-sm text-ink-soft">Example class with made-up numbers.</p>
        </div>
      </section>

      <section id="privacy" className="border-y border-line/70 bg-desk/65">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
          <div className="max-w-2xl">
            <p className="text-sm font-bold tracking-wide text-ink-soft uppercase">Why it&rsquo;s safe</p>
            <h2 className="mt-2 text-[clamp(1.85rem,5.5vw,2.9rem)] leading-[1.06] font-extrabold tracking-[-0.03em]">
              Built for students who don&rsquo;t raise their hand
            </h2>
            <p className="mt-3 text-lg text-ink-soft">
              Asking in front of a hundred classmates takes a lot of energy. Everything here is designed to keep that friction at zero.
            </p>
          </div>
          <ul className="mt-10 grid gap-5 sm:grid-cols-2">
            {TRUST.map(({ Icon, title, body }) => (
              <li key={title} className="rounded-2xl border border-line/80 bg-paper p-6 shadow-[0_2px_10px_-4px_rgba(22,33,28,0.05)]">
                <span className="grid size-11 place-items-center rounded-xl bg-desk text-ink">
                  <Icon aria-hidden className="size-5" />
                </span>
                <h3 className="mt-4 text-xl font-bold tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-ink-soft">{body}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="bg-paper">
        <div className="mx-auto max-w-6xl px-5 py-16 sm:px-10 sm:py-24">
          <div className="grid gap-12 lg:grid-cols-2 lg:items-center lg:gap-16">
            <div>
              <h2 className="text-[clamp(1.8rem,5vw,2.6rem)] leading-[1.08] font-extrabold tracking-[-0.03em]">
                Start it for your class
              </h2>
              <ol className="mt-6 space-y-4">
                {START.map((text, i) => (
                  <li key={text} className="flex items-start gap-4 text-xl leading-snug">
                    <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-desk text-base font-extrabold text-ink">
                      {i + 1}
                    </span>
                    <span>{text}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-8 flex flex-wrap items-center gap-3">
                <Link
                  href="/new"
                  className="inline-flex min-h-14 items-center rounded-xl bg-marker px-7 text-lg font-bold text-ink shadow-[0_6px_18px_-6px_rgba(22,33,28,0.2)] transition-all hover:brightness-95 active:scale-[0.985]"
                >
                  Start a class
                </Link>
                <Link
                  href="/class/demo"
                  className="inline-flex min-h-14 items-center rounded-xl border border-line px-6 text-lg font-bold text-ink transition-colors hover:border-ink"
                >
                  Try the demo first
                </Link>
              </div>
            </div>

            <aside className="rounded-2xl border border-line/80 border-l-[6px] border-l-marker bg-desk/75 p-7 sm:p-8">
              <p className="text-2xl leading-snug tracking-[-0.015em] text-ink">
                In a survey of 417 students in large science classes, <strong>47.7%</strong> said they never ask a question,
                all semester.
              </p>
              <a
                href="https://doi.org/10.1371/journal.pone.0243731"
                target="_blank"
                rel="noreferrer"
                className="mt-4 inline-flex min-h-11 items-center gap-1.5 font-semibold text-ink underline decoration-2 underline-offset-4 hover:text-ink-soft"
              >
                Read the PLOS ONE study
                <ArrowUpRight aria-hidden className="size-4" />
              </a>
            </aside>
          </div>
        </div>
      </section>

      <footer className="border-t border-line/80 bg-desk/45">
        <div className="mx-auto flex max-w-6xl flex-col gap-6 px-5 py-10 sm:flex-row sm:items-center sm:justify-between sm:px-10">
          <div>
            <p className="flex items-center gap-2.5 font-bold">
              <BrandMark />
              Didn&rsquo;t Get It
            </p>
            <p className="mt-1.5 text-sm text-ink-soft">
              Anonymous peer explanations for university lectures. No accounts, no names, no tracking.
            </p>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold text-ink-soft">
            <Link href="/class/demo" className="py-1 transition-colors hover:text-ink">
              Demo class
            </Link>
            <Link href="/new" className="py-1 transition-colors hover:text-ink">
              Start a class
            </Link>
            <a
              href="https://github.com/bagusardin25/didnt-get-it"
              target="_blank"
              rel="noreferrer"
              className="py-1 transition-colors hover:text-ink"
            >
              GitHub
            </a>
            <a
              href="https://doi.org/10.1371/journal.pone.0243731"
              target="_blank"
              rel="noreferrer"
              className="py-1 transition-colors hover:text-ink"
            >
              Study
            </a>
          </nav>
        </div>
      </footer>
    </main>
  );
}
