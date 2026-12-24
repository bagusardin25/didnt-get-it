"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useClass } from "@/lib/class";

type Props = { children: React.ReactNode; back?: { href: string; label: string }; exam?: boolean };

const navLink = "flex min-h-11 items-center gap-2 rounded px-2 font-semibold hover:underline underline-offset-4";

function ExamLink() {
  const { base } = useClass();
  return (
    <Link href={`${base}/exam`} className={navLink}>
      Before the exam
    </Link>
  );
}

export function Page({ children, back, exam }: Props) {
  return (
    <div className="min-h-dvh bg-paper sm:bg-desk sm:py-8">
      <div className="mx-auto min-h-dvh w-full max-w-xl bg-paper px-5 pt-3 pb-16 sm:min-h-0 sm:rounded-2xl sm:px-9 sm:pt-6 sm:pb-12">
        <nav aria-label="Main" className="-mx-2 mb-7 flex items-center justify-between">
          {back ? (
            <Link href={back.href} className={navLink}>
              <ArrowLeft aria-hidden className="size-5" />
              {back.label}
            </Link>
          ) : (
            <span />
          )}
          {exam && <ExamLink />}
        </nav>
        <main>{children}</main>
      </div>
    </div>
  );
}

export function Loading() {
  return (
    <Page>
      <p role="status" className="sr-only">
        Loading
      </p>
      <div aria-hidden className="animate-pulse space-y-4 motion-reduce:animate-none">
        <div className="h-5 w-2/5 rounded bg-desk" />
        <div className="h-24 w-4/5 rounded bg-desk" />
        <div className="h-20 rounded bg-desk" />
        <div className="h-16 rounded bg-desk" />
        <div className="h-16 rounded bg-desk" />
      </div>
    </Page>
  );
}

export function LoadError({ problem, onRetry }: { problem: "missing" | "offline"; onRetry: () => void }) {
  if (problem === "missing") {
    return (
      <Page back={{ href: "/", label: "Start page" }}>
        <h1 className="text-3xl font-extrabold tracking-tight">This class link doesn&rsquo;t work.</h1>
        <p className="mt-3 text-lg text-ink-soft">Check it with whoever sent it. One wrong letter is enough.</p>
      </Page>
    );
  }
  return (
    <Page back={{ href: "/", label: "Start page" }}>
      <h1 className="text-3xl font-extrabold tracking-tight">This class didn&rsquo;t load.</h1>
      <p className="mt-3 text-lg text-ink-soft">Your marks are safe on this phone. Check your connection.</p>
      <button type="button" onClick={onRetry} className="mt-6 min-h-12 rounded-lg bg-ink px-5 font-bold text-paper">
        Load again
      </button>
    </Page>
  );
}
