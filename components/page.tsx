"use client";

import { ArrowLeft, LayoutGrid, UserPlus } from "lucide-react";
import Link from "next/link";
import { useClass, useClassName } from "@/lib/class";
import { Tabs } from "./tabs";

type Props = {
  children: React.ReactNode;
  back?: { href: string; label: string };
  /** Dark, for use during a lecture. */
  onBoard?: boolean;
  /** Uses the whole width on a laptop. */
  wide?: boolean;
};

function Bar({ back, onBoard }: Pick<Props, "back" | "onBoard">) {
  const { base, demo } = useClass();
  const name = useClassName();
  const quiet = onBoard ? "hover:bg-board-raised" : "hover:bg-desk";

  return (
    <header
      className={`border-b lg:sticky lg:top-0 lg:z-10 lg:backdrop-blur-md ${
        onBoard ? "border-board-line/80 bg-board/95" : "border-line/80 bg-paper/95"
      }`}
    >
      <div className="mx-auto flex min-h-14 max-w-xl items-center justify-between gap-3 px-3 lg:min-h-16 lg:max-w-5xl lg:px-5">
        <div className="flex min-w-0 flex-1 items-center">
          {back && (
            <Link
              href={back.href}
              className={`flex min-h-11 items-center gap-2 rounded-lg px-2 font-semibold whitespace-nowrap lg:hidden ${quiet}`}
            >
              <ArrowLeft aria-hidden className="size-5 shrink-0" />
              {back.label}
            </Link>
          )}
          <Link
            href="/"
            aria-label={name ? `${name}. See all your classes` : "Your classes"}
            className={`min-h-11 min-w-0 items-center gap-2.5 rounded-lg px-2 font-bold ${quiet} ${back ? "hidden lg:flex" : "flex"}`}
          >
            <LayoutGrid aria-hidden className={`size-5 shrink-0 ${onBoard ? "text-chalk-soft" : "text-ink-soft"}`} />
            <span className="truncate">{name}</span>
            {demo && (
              <span className={`hidden shrink-0 rounded px-1.5 py-0.5 text-xs sm:inline ${onBoard ? "bg-board-raised" : "bg-desk"}`}>Demo</span>
            )}
          </Link>
        </div>
        <Tabs top onBoard={onBoard} />
        <div className="flex shrink-0 justify-end lg:flex-1">
          <Link
            href={demo ? "/new" : `${base}/invite`}
            className={`flex min-h-11 items-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition-colors ${
              onBoard
                ? "border-board-line bg-board-raised/60 hover:border-chalk-soft hover:bg-board-raised"
                : "border-line bg-paper hover:border-ink/50 hover:bg-desk/60"
            }`}
          >
            <UserPlus aria-hidden className="size-4" />
            {demo ? "Start yours" : "Invite"}
          </Link>
        </div>
      </div>
    </header>
  );
}

export function Page({ children, back, onBoard, wide }: Props) {
  return (
    <div className={`flex min-h-dvh flex-col ${onBoard ? "on-board bg-board text-chalk" : "bg-paper"}`}>
      <Bar back={back} onBoard={onBoard} />
      <main className={`mx-auto w-full max-w-xl flex-1 px-5 pt-5 pb-12 lg:pt-9 lg:pb-20 ${wide ? "lg:max-w-5xl" : "lg:max-w-2xl"}`}>
        {back && (
          <Link
            href={back.href}
            className="-ml-2 mb-4 hidden min-h-11 w-fit items-center gap-2 rounded px-2 font-semibold underline-offset-4 hover:underline lg:flex"
          >
            <ArrowLeft aria-hidden className="size-5" />
            {back.label}
          </Link>
        )}
        {children}
      </main>
      <Tabs onBoard={onBoard} />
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
      <div className="mt-6 flex flex-wrap gap-3">
        {!missing && (
          <button type="button" onClick={onRetry} className="min-h-12 rounded-lg bg-ink px-5 font-bold text-paper">
            Load again
          </button>
        )}
        <Link
          href="/"
          className={`inline-flex min-h-12 items-center rounded-lg px-5 font-bold ${
            missing ? "bg-ink text-paper" : "border-2 border-line hover:border-ink"
          }`}
        >
          Start page
        </Link>
      </div>
    </main>
  );
}
