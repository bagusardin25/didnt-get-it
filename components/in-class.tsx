"use client";

import { Camera, Check, LoaderCircle, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useClass, useClock, useQuery } from "@/lib/class";
import { clock } from "@/lib/format";
import { shrinkPhoto } from "@/lib/photo";
import type { Moment, TapResult } from "@/lib/types";
import { BoardThumb } from "./board";
import { Coach } from "./coach";
import { useKeepPages } from "./offline";
import { LoadError } from "./page";
import { Tabs } from "./tabs";

/** Tapping again this soon is the same moment, so the first tap stands. */
const SAME_MOMENT_MINUTES = 1.5;

type PhotoState = { step: "sending"; preview: string } | { step: "saved" } | { step: "failed"; why: string };

function crowdLine(moment: Moment, fresh: boolean) {
  if (moment.pending) return fresh ? "Saving…" : "No signal. Safe on this phone, sends by itself.";
  const others = moment.count - 1;
  if (others === 0) return "Only you so far";
  return `${others} other ${others === 1 ? "person" : "people"} got lost here too`;
}

function SavedCard({
  moment,
  fresh,
  newest,
  onUndo,
}: {
  moment: Moment;
  /** Tapped seconds ago. */
  fresh: boolean;
  newest: boolean;
  onUndo: () => void;
}) {
  const { api } = useClass();
  const [photo, setPhoto] = useState<PhotoState | null>(null);
  const input = useRef<HTMLInputElement>(null);

  async function add(file: File | undefined) {
    if (!file) return;
    let small: string;
    try {
      small = await shrinkPhoto(file);
    } catch {
      setPhoto({ step: "failed", why: "That photo couldn't be opened. Try another one." });
      return;
    }
    setPhoto({ step: "sending", preview: small });
    try {
      await api.addPhoto(moment, small);
      setPhoto({ step: "saved" });
    } catch {
      setPhoto({ step: "failed", why: "The photo wasn't sent. Try again." });
    }
  }

  const sending = photo?.step === "sending";
  const picture = sending ? photo.preview : moment.photo;

  return (
    <li className={`rounded-xl bg-board-raised p-3 ${newest ? "rise ring-2 ring-marker" : ""}`}>
      <div className="flex gap-4">
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={sending}
          aria-label={picture ? `Change the photo for ${clock(moment.at)}` : `Add a photo for ${clock(moment.at)}`}
          className={`relative grid size-20 shrink-0 place-items-center overflow-hidden rounded-lg text-sm font-semibold ${
            picture ? "bg-board" : "border-2 border-dashed border-chalk-soft hover:border-marker hover:text-marker"
          }`}
        >
          {picture ? (
            <BoardThumb moment={{ photo: picture }} />
          ) : (
            <span className="flex flex-col items-center gap-1">
              <Camera aria-hidden className="size-6" />
              Photo
            </span>
          )}
          {sending && (
            <span className="absolute inset-0 grid place-items-center bg-board/60">
              <LoaderCircle aria-hidden className="size-8 animate-spin text-marker" />
            </span>
          )}
          {photo?.step === "saved" && (
            <span className="absolute right-1 bottom-1 grid size-6 place-items-center rounded-full bg-marker text-ink">
              <Check aria-hidden className="size-4" strokeWidth={3} />
            </span>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <p className="text-xl font-bold">{clock(moment.at)}</p>
            {newest && (
              <button
                type="button"
                onClick={onUndo}
                className="-mt-2 -mr-1 flex min-h-11 items-center gap-1.5 rounded px-2 text-chalk-soft hover:text-chalk"
              >
                <Undo2 aria-hidden className="size-4" />
                Undo
              </button>
            )}
          </div>
          {moment.words && <p className="leading-snug font-semibold">{moment.words}</p>}
          <p className="mt-0.5 leading-snug text-chalk-soft">{crowdLine(moment, fresh)}</p>
          <p role="status" className="leading-snug font-semibold text-marker">
            {sending && "Sending your photo…"}
            {photo?.step === "saved" && "Photo saved. Classmates can see it."}
            {photo?.step === "failed" && photo.why}
          </p>
        </div>
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          void add(e.target.files?.[0]);
          e.target.value = "";
        }}
      />
    </li>
  );
}

const NEXT = [
  "Your tap is saved with the time. Keep listening.",
  "After class, see who else got lost at the same point.",
  "A classmate who got it explains it once, for all of you.",
];

export function InClass() {
  const { api, base, demo } = useClass();
  const [now, readNow] = useClock();
  const { data, problem, reload } = useQuery((a) => a.today());
  const [last, setLast] = useState<TapResult | null>(null);
  const [says, setSays] = useState<{ text: string; key: number } | null>(null);
  const [fresh, setFresh] = useState(false);
  const [failure, setFailure] = useState("");

  useKeepPages(data ? ["/", base, `${base}/after`, `${base}/exam`] : []);

  const mine = (data?.moments ?? []).filter((m) => m.mine).reverse();
  const newest = last && mine.find((m) => m.taps.includes(last.tapId));

  useEffect(() => {
    if (!says) return;
    const timer = setTimeout(() => {
      setSays(null);
      setFresh(false);
    }, 2600);
    return () => clearTimeout(timer);
  }, [says]);

  if (problem === "missing") return <LoadError problem={problem} onRetry={reload} />;

  const say = (text: string) => setSays((before) => ({ text, key: (before?.key ?? 0) + 1 }));

  async function tap() {
    const at = readNow();
    setFailure("");
    navigator.vibrate?.(18);
    if (last && newest && Math.abs(at - last.at) <= SAME_MOMENT_MINUTES) {
      say(`${clock(last.at)} is already saved`);
      return;
    }
    try {
      setLast(await api.tap(at));
      setFresh(true);
      say(`Saved ${clock(at)}`);
    } catch {
      setFailure("This phone couldn't save the tap. Free up some storage and try again.");
    }
  }

  async function undo() {
    if (!newest) return;
    try {
      await api.undo(newest);
      setLast(null);
    } catch {
      setFailure("Undo needs a connection. Your mark is still there.");
    }
  }

  return (
    <div className="on-board flex min-h-dvh flex-col bg-board text-chalk">
      <main className="mx-auto w-full max-w-xl flex-1 px-5 pt-4 pb-8">
        <Coach step={1}>
          {newest
            ? "It's saved. You can add a photo. When class ends, open After class."
            : "You're in a lecture and just stopped following. Tap the button."}
        </Coach>

        <header className="flex items-baseline justify-between gap-4">
          <h1 className="min-w-0 truncate text-xl font-bold">{data?.lecture.title ?? "Your class"}</h1>
          <p className="shrink-0 text-chalk-soft">{now === undefined ? "" : clock(now)}</p>
        </header>

        <button
          type="button"
          onClick={tap}
          className="relative mt-3 flex min-h-[34dvh] w-full touch-manipulation flex-col items-center justify-center overflow-hidden rounded-2xl bg-board-raised px-4 transition-transform duration-100 select-none active:scale-[0.985]"
        >
          {says && <span key={says.key} className="swipe absolute inset-0 bg-marker mix-blend-screen" />}
          <span className="relative text-[clamp(3.2rem,17vw,5.5rem)] leading-none font-extrabold tracking-[-0.045em]">
            I&rsquo;m lost
          </span>
          <span className="relative mt-4 flex min-h-8 items-center gap-2 text-lg">
            {says ? (
              <span className="flex items-center gap-2 font-bold text-marker">
                <Check aria-hidden className="size-5" strokeWidth={3} />
                {says.text}
              </span>
            ) : (
              <span className="text-chalk-soft">Tap when you stop following</span>
            )}
          </span>
        </button>
        <p role="status" className="sr-only">
          {says?.text}
        </p>
        {failure && (
          <p role="alert" className="mt-4 text-lg font-semibold">
            {failure}
          </p>
        )}

        {mine.length > 0 ? (
          <section className="mt-6">
            <h2 className="text-lg font-bold">Saved today</h2>
            <ul className="mt-3 space-y-3">
              {mine.map((m) => (
                <SavedCard key={m.id} moment={m} newest={m === newest} fresh={fresh && m === newest} onUndo={undo} />
              ))}
            </ul>
            <Link
              href={`${base}/after`}
              className="mt-5 flex min-h-14 items-center justify-center rounded-lg border-2 border-board-line px-5 text-lg font-bold hover:border-chalk-soft"
            >
              Class is over, show me the list
            </Link>
          </section>
        ) : (
          data && (
            <ol className="mt-6 space-y-3">
              {NEXT.map((text, i) => (
                <li key={text} className="flex gap-3 text-lg leading-snug text-chalk-soft">
                  <span className="font-bold text-chalk">{i + 1}</span>
                  {text}
                </li>
              ))}
            </ol>
          )
        )}

        {demo ? (
          <p className="mt-6 text-sm text-chalk-soft">Demo class. Your classmates here are simulated.</p>
        ) : (
          <Link
            href={`${base}/invite`}
            className="mt-4 -ml-2 flex min-h-11 w-fit items-center rounded px-2 font-semibold underline decoration-board-line decoration-2 underline-offset-4 hover:decoration-marker"
          >
            Invite classmates
          </Link>
        )}
      </main>
      <Tabs onBoard />
    </div>
  );
}
