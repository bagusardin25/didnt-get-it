"use client";

import { Camera, Check, EyeOff, LoaderCircle, Undo2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useClass, useClock, useQuery } from "@/lib/class";
import { clock, firstQuestion } from "@/lib/format";
import { shrinkPhoto } from "@/lib/photo";
import type { Moment, TapResult } from "@/lib/types";
import { BoardThumb } from "./board";
import { BrowserNote } from "./browser-note";
import { Coach } from "./coach";
import { useKeepPages } from "./offline";
import { LoadError, Page } from "./page";
import { Tally } from "./tally";
import { WordsForm } from "./words-form";

/** Tapping again this soon is the same moment, so the first tap stands. */
const SAME_MOMENT_MINUTES = 1.5;

type PhotoState = { step: "sending"; preview: string } | { step: "saved" } | { step: "failed"; why: string };

function crowdLine(moment: Moment, fresh: boolean) {
  if (moment.pending) return fresh ? "Saving…" : "No signal. Safe on this phone, sends by itself.";
  const others = moment.count - 1;
  if (others === 0) return "Only you so far";
  const photo = !moment.myPhoto && moment.photos.length > 0 ? ". Someone already took a photo." : "";
  return `${others} other ${others === 1 ? "person" : "people"} got lost here too${photo}`;
}

function SavedCard({
  moment,
  fresh,
  newest,
  asks,
  onUndo,
}: {
  moment: Moment;
  /** Tapped seconds ago. */
  fresh: boolean;
  newest: boolean;
  /** Room for a few words, on the last tap only. */
  asks: boolean;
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

  const said = firstQuestion(moment);
  const sending = photo?.step === "sending";
  const picture = sending ? photo.preview : moment.myPhoto;

  return (
    <li
      className={`rounded-2xl border bg-board-raised p-4 transition-colors ${
        newest
          ? "rise border-marker/70 shadow-[0_0_0_1px_rgba(255,224,61,0.2),0_12px_28px_-14px_rgba(0,0,0,0.5)]"
          : "border-board-line/80"
      }`}
    >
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
            <BoardThumb moment={{ photos: [picture], at: moment.at }} />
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
          {said && (
            <p className="leading-snug font-semibold break-words">{said.mine ? said.text : `A classmate: “${said.text}”`}</p>
          )}
          <p className="mt-0.5 leading-snug text-chalk-soft">{crowdLine(moment, fresh)}</p>
          <p role="status" className="leading-snug font-semibold text-marker">
            {sending && "Sending your photo…"}
            {photo?.step === "saved" && "Photo saved. Classmates can see it."}
            {photo?.step === "failed" && photo.why}
          </p>
        </div>
      </div>
      {newest && moment.count > 1 && (
        <div className="mt-3">
          <Tally key={moment.id} count={moment.count} got={0} onBoard arrive label={`${moment.count} people, one stroke each`} />
        </div>
      )}
      {asks && !moment.pending && !said?.mine && (
        <WordsForm
          momentId={moment.id}
          onBoard
          label={`${said ? "Something else lost you?" : "What lost you?"} The slide number is enough.`}
        />
      )}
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
  "Tap the moment you stop following. Then keep listening.",
  "After class, see how many others got lost at the same point.",
  "Whoever got it explains it once, and all of you can read it.",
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

  const people = data?.people ?? 0;

  return (
    <Page onBoard wide>
      {newest ? (
        <Coach step={1} onBoard action={{ href: `${base}/after`, label: "Skip to the end of class" }}>
          {newest.count > 1
            ? `Saved. ${newest.count - 1} others tapped in the same minute. Now you'd keep listening.`
            : "Saved with the time. Now you'd keep listening."}
        </Coach>
      ) : (
        <Coach step={1} onBoard>
          You&rsquo;re in a lecture about inflation and just stopped following. Tap the button.
        </Coach>
      )}

      <h1 className="sr-only">In class</h1>
      <div className="lg:grid lg:grid-cols-[1.15fr_1fr] lg:items-start lg:gap-12">
        <div>
          <button
            type="button"
            onClick={tap}
            className={`relative flex w-full touch-manipulation flex-col items-center justify-center overflow-hidden rounded-3xl border border-board-line bg-gradient-to-b from-[#25362e] to-board-raised px-5 shadow-[0_18px_40px_-16px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.08)] transition-all duration-150 select-none hover:border-chalk-soft/80 active:translate-y-[2px] active:scale-[0.988] ${
              // What just got saved has to be on screen too.
              mine.length ? "min-h-[24dvh] lg:min-h-[40dvh]" : "min-h-[36dvh] lg:min-h-[52dvh]"
            }`}
          >
            {says && <span key={says.key} className="swipe absolute inset-0 bg-marker/25 mix-blend-screen" />}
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
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 text-chalk-soft">
            <p className="flex items-center gap-2">
              <EyeOff aria-hidden className="size-4 shrink-0" />
              Nobody sees it was you.
            </p>
            <p className="font-semibold text-chalk">{now !== undefined && clock(now)}</p>
          </div>
          {failure && (
            <p role="alert" className="mt-4 text-lg font-semibold">
              {failure}
            </p>
          )}
        </div>

        <div className="mt-7 lg:mt-0">
          {mine.length > 0 ? (
            <section>
              <h2 className="text-lg font-bold">Saved today</h2>
              <ul className="mt-3 space-y-3">
                {mine.map((m) => (
                  <SavedCard
                    key={m.id}
                    moment={m}
                    newest={m === newest}
                    fresh={fresh && m === newest}
                    asks={m === (newest ?? mine[0])}
                    onUndo={undo}
                  />
                ))}
              </ul>
              <Link
                href={`${base}/after`}
                className="mt-5 flex min-h-14 items-center justify-center rounded-xl border border-board-line bg-board-raised/60 px-5 text-center text-lg font-bold transition-colors hover:border-chalk-soft hover:bg-board-raised"
              >
                Class is over, show me the list
              </Link>
            </section>
          ) : (
            data && (
              <section>
                <h2 className="text-lg font-bold">
                  {people > 1 ? `You and ${people - 1} ${people === 2 ? "classmate" : "classmates"}` : "How it works"}
                </h2>
                <ol className="mt-3 space-y-3">
                  {NEXT.map((text, i) => (
                    <li key={text} className="flex gap-3 text-lg leading-snug text-chalk-soft">
                      <span className="font-bold text-chalk">{i + 1}</span>
                      {text}
                    </li>
                  ))}
                </ol>
              </section>
            )
          )}

          {!demo && data && <BrowserNote />}
          {demo && <p className="mt-6 text-sm text-chalk-soft">Demo class. Your classmates here are simulated.</p>}
          {!demo && people === 1 && (
            <section className="mt-7 border-t border-board-line pt-5">
              <h2 className="text-lg font-bold">You&rsquo;re the first one here</h2>
              <p className="mt-1 leading-snug text-chalk-soft">
                Your marks are saved either way. Explanations need classmates, so put the link where your class already talks.
              </p>
              <Link
                href={`${base}/invite`}
                className="mt-4 flex min-h-14 items-center justify-center rounded-lg bg-marker px-5 text-lg font-bold text-ink hover:brightness-95"
              >
                Invite your class
              </Link>
            </section>
          )}
        </div>
      </div>
    </Page>
  );
}
