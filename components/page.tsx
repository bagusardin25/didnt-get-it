"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Tabs } from "./tabs";

type Props = { children: React.ReactNode; back?: { href: string; label: string } };

export function Page({ children, back }: Props) {
  return (
    <div className="flex min-h-dvh flex-col bg-paper">
      <div className="mx-auto w-full max-w-xl flex-1 px-5 pt-4 pb-12">
        {back && (
          <nav aria-label="Back" className="-ml-2 mb-3">
            <Link
              href={back.href}
              className="flex min-h-11 w-fit items-center gap-2 rounded px-2 font-semibold underline-offset-4 hover:underline"
            >
              <ArrowLeft aria-hidden className="size-5" />
              {back.label}
            </Link>
          </nav>
        )}
        <main>{children}</main>
      </div>
      <Tabs />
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
        <div className="h-32 rounded-xl bg-desk" />
        <div className="h-32 rounded-xl bg-desk" />
      </div>
    </Page>
  );
}

export function LoadError({ problem, onRetry }: { problem: "missing" | "offline"; onRetry: () => void }) {
  const missing = problem === "missing";
  return (
    <main className="mx-auto min-h-dvh max-w-xl bg-paper px-5 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight">
        {missing ? <>This class link doesn&rsquo;t work.</> : <>This class didn&rsquo;t load.</>}
      </h1>
      <p className="mt-3 text-lg text-ink-soft">
        {missing
          ? "Check it with whoever sent it. One wrong letter is enough."
          : "Your marks are safe on this phone. Check your connection."}
      </p>
      {missing ? (
        <Link href="/" className="mt-6 inline-flex min-h-12 items-center rounded-lg bg-ink px-5 font-bold text-paper">
          Start page
        </Link>
      ) : (
        <button type="button" onClick={onRetry} className="mt-6 min-h-12 rounded-lg bg-ink px-5 font-bold text-paper">
          Load again
        </button>
      )}
    </main>
  );
}
