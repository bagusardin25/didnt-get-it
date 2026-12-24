"use client";

import { Camera, Check, Undo2, WifiOff } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useClass, useClock, useQuery } from "@/lib/class";
import { clock } from "@/lib/format";
import { shrinkPhoto } from "@/lib/photo";
import type { TapResult } from "@/lib/types";
import { LectureLine } from "./lecture-line";
import { LoadError } from "./page";

/** Tapping again this soon is the same moment, so the first tap stands. */
const SAME_MOMENT_MINUTES = 1.5;

export function InClass() {
  const { api, base, demo } = useClass();
  const [now, readNow] = useClock();
  const { data, problem, reload } = useQuery((a) => a.today());
  const [last, setLast] = useState<TapResult | null>(null);
  const [settled, setSettled] = useState(false);
  const [presses, setPresses] = useState(0);
  const [failure, setFailure] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);

  const moments = data?.moments ?? [];
  const mine = moments.filter((m) => m.mine);
  const marked = last && moments.find((m) => m.taps.includes(last.tapId));
  const others = marked ? marked.count - 1 : 0;

  // Give the tap a moment to land before talking about other people or signal.
  useEffect(() => {
    if (!last) return;
    const timer = setTimeout(() => setSettled(true), 1300);
    return () => clearTimeout(timer);
  }, [last]);

  if (problem === "missing") return <LoadError problem={problem} onRetry={reload} />;

  async function tap() {
    const at = readNow();
    setPresses((n) => n + 1);
    setFailure("");
    navigator.vibrate?.(18);
    if (last && marked && Math.abs(at - last.at) <= SAME_MOMENT_MINUTES) return;
    setSettled(false);
    try {
      setLast(await api.tap(at));
    } catch {
      setFailure("This phone couldn't save the tap. Free up some storage and try again.");
    }
  }

  async function undo() {
    if (!marked) return;
    try {
      await api.undo(marked);
      setLast(null);
    } catch {
      setFailure("Undo needs a connection. Your mark is still there.");
    }
  }

  async function addPhoto(file: File | undefined) {
    if (!file || !last) return;
    let photo: string;
    try {
      photo = await shrinkPhoto(file);
    } catch {
      setFailure("That photo couldn't be opened. Try another one.");
      return;
    }
    try {
      await api.addPhoto(last.tapId, photo);
      setFailure("");
    } catch {
      setFailure("The photo wasn't sent. Check your connection and add it again.");
    }
  }

  let detail = "Nobody sees your name.";
  if (settled && marked?.pending) detail = "No signal. It's safe on this phone and will send by itself.";
  else if (settled && others > 0) {
    detail = `${others} other ${others === 1 ? "person" : "people"} got lost here too. Nobody sees names.`;
  }

  return (
    <main className="on-board flex min-h-dvh flex-col bg-board text-chalk">
      <div className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))]">
        <header className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h1 className="truncate text-xl font-bold">{data?.lecture.title ?? "Your class"}</h1>
            <p className="text-chalk-soft">{data?.lecture.label ?? "One second…"}</p>
          </div>
          <Link
            href={`${base}/after`}
            className="-mr-2 flex min-h-11 shrink-0 items-center rounded px-2 font-semibold underline decoration-board-line decoration-2 underline-offset-4 hover:decoration-marker"
          >
            Class is over
          </Link>
        </header>

        <div className="mt-6">
          {data ? (
            <LectureLine lecture={data.lecture} moments={mine} now={now} onBoard onlyMine justLanded={marked?.id} />
          ) : (
            <div className="h-[92px]" />
          )}
        </div>

        <button
          type="button"
          onClick={tap}
          className="relative mt-6 flex min-h-[38dvh] flex-1 touch-manipulation flex-col items-center justify-center overflow-hidden rounded-2xl bg-board-raised transition-transform duration-100 select-none active:scale-[0.985]"
        >
          {presses > 0 && <span key={presses} className="swipe absolute inset-0 bg-marker mix-blend-screen" />}
          <span className="relative text-[clamp(3.2rem,17vw,5.5rem)] leading-none font-extrabold tracking-[-0.045em]">
            I&rsquo;m lost
          </span>
          <span className="relative mt-4 min-h-7 text-lg text-chalk-soft">{now !== undefined && clock(now)}</span>
        </button>

        <div role="status" className="mt-5 min-h-[7.25rem]">
          {failure ? (
            <p className="rise text-lg font-semibold">{failure}</p>
          ) : last ? (
            <div key={last.tapId} className="rise">
              <p className="flex items-center gap-2 text-lg font-semibold">
                <Check aria-hidden className="size-5 text-marker" strokeWidth={3} />
                Saved at {clock(last.at)}
              </p>
              <p className="mt-1 flex gap-2 text-chalk-soft">
                {settled && marked?.pending && <WifiOff aria-hidden className="mt-0.5 size-5 shrink-0" />}
                {detail}
              </p>
              <div className="mt-2 -ml-2 flex flex-wrap gap-x-2">
                <button
                  type="button"
                  onClick={() => fileInput.current?.click()}
                  className="flex min-h-11 items-center gap-2 rounded px-2 font-semibold hover:text-marker"
                >
                  <Camera aria-hidden className="size-5" />
                  {marked?.photo ? "Photo added. Change it" : "Add a photo of the board"}
                </button>
                <button
                  type="button"
                  onClick={undo}
                  className="flex min-h-11 items-center gap-2 rounded px-2 text-chalk-soft hover:text-chalk"
                >
                  <Undo2 aria-hidden className="size-5" />
                  Undo
                </button>
              </div>
              {marked?.photo && <p className="text-sm text-chalk-soft">Classmates can see this photo.</p>}
            </div>
          ) : (
            <p className="text-lg text-chalk-soft">
              Tap when you stop following. Keep listening. You&rsquo;ll sort it out after class.
            </p>
          )}
        </div>
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          aria-hidden
          tabIndex={-1}
          onChange={(e) => {
            void addPhoto(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        {demo ? (
          <p className="mt-3 text-sm text-chalk-soft">Demo class. Your classmates here are simulated.</p>
        ) : (
          <Link
            href={`${base}/invite`}
            className="mt-1 -ml-2 flex min-h-11 w-fit items-center rounded px-2 font-semibold underline decoration-board-line decoration-2 underline-offset-4 hover:decoration-marker"
          >
            Invite classmates
          </Link>
        )}
      </div>
    </main>
  );
}
