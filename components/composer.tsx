"use client";

import { Camera, Mic, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useClass } from "@/lib/class";
import { people } from "@/lib/format";
import { shrinkPhoto } from "@/lib/photo";
import { VoicePlayer } from "./voice-player";

const MAX_SECONDS = 60;
const MAX_TEXT = 600;
/** The first words are the hard part. */
const STARTERS = ["Think of it like ", "For example, ", "What made it click: "];
const DEMO_ANSWER =
  "A deficit is one year: you spent 110 and earned 100, so you're 10 short. Debt is all those shortfalls added up. This year's deficit makes the debt bigger.";
const draftKey = (momentId: string) => `didnt-get-it:draft:${momentId}`;

const toDataUrl = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

function useRecorder(onDone: (voice: string, seconds: number) => void, onProblem: (text: string) => void) {
  const [seconds, setSeconds] = useState<number | null>(null);
  const recorder = useRef<MediaRecorder | null>(null);

  useEffect(() => {
    if (seconds === null) return;
    const timer = setTimeout(() => {
      if (seconds + 1 >= MAX_SECONDS) recorder.current?.stop();
      else setSeconds(seconds + 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [seconds]);

  useEffect(
    () => () => {
      recorder.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function start() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const next = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      const began = performance.now();
      next.ondataavailable = (e) => chunks.push(e.data);
      next.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        setSeconds(null);
        const length = Math.max(1, Math.round((performance.now() - began) / 1000));
        onDone(await toDataUrl(new Blob(chunks, { type: next.mimeType })), length);
      };
      recorder.current = next;
      next.start();
      setSeconds(0);
    } catch {
      onProblem("The microphone is off for this site. Allow it, or write instead.");
    }
  }

  return { seconds, start, stop: () => recorder.current?.stop() };
}

type Props = { momentId: string; waiting: number; onSent: () => void; onCancel?: () => void };

export function Composer({ momentId, waiting, onSent, onCancel }: Props) {
  const { api, demo } = useClass();
  const [text, setText] = useState(() => localStorage.getItem(draftKey(momentId)) ?? "");
  const box = useRef<HTMLTextAreaElement>(null);
  const [photo, setPhoto] = useState<string>();
  const [voice, setVoice] = useState<{ url: string; seconds: number }>();
  const [sending, setSending] = useState(false);
  const [problem, setProblem] = useState("");
  const fileInput = useRef<HTMLInputElement>(null);
  const recorder = useRecorder((url, seconds) => setVoice({ url, seconds }), setProblem);

  const recording = recorder.seconds !== null;
  const left = MAX_TEXT - text.length;

  useEffect(() => box.current?.focus(), []);

  /** Kept on this phone, so leaving the page doesn't lose it. */
  function write(next: string) {
    setText(next);
    setProblem("");
    try {
      if (next) localStorage.setItem(draftKey(momentId), next);
      else localStorage.removeItem(draftKey(momentId));
    } catch {
      // Only a draft.
    }
  }

  function start(words: string) {
    write(words.slice(0, MAX_TEXT));
    box.current?.focus();
  }

  async function send(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim() && !photo && !voice) {
      setProblem("Write a line, add a photo, or record your voice first.");
      return;
    }
    setSending(true);
    setProblem("");
    try {
      await api.explain(momentId, { text: text.trim(), photo, voice: voice?.url, voiceSeconds: voice?.seconds });
      write("");
      onSent();
    } catch {
      setProblem("It wasn't sent. Your explanation is still here, try again.");
      setSending(false);
    }
  }

  async function pickPhoto(file: File | undefined) {
    if (!file) return;
    try {
      setPhoto(await shrinkPhoto(file));
      setProblem("");
    } catch {
      setProblem("That photo couldn't be opened. Try another one.");
    }
  }

  const tool = "flex min-h-11 items-center gap-2 rounded px-2 font-semibold hover:bg-paper";

  return (
    <form onSubmit={send} className="rise rounded-2xl border border-line/85 bg-desk/80 p-5 shadow-[0_2px_10px_-4px_rgba(22,33,28,0.06)]">
      <label htmlFor="explanation" className="font-bold">
        Explain it like you would to a friend
      </label>
      <textarea
        id="explanation"
        ref={box}
        value={text}
        maxLength={MAX_TEXT}
        onChange={(e) => write(e.target.value)}
        rows={5}
        aria-describedby="explanation-hint"
        className="mt-2 block w-full resize-y rounded-xl border border-line bg-paper p-3.5 text-lg leading-snug transition-colors focus:border-ink focus:outline-none"
      />
      {!text && (
        <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Ways to start">
          {(demo ? ["Use a sample answer"] : STARTERS).map((words) => (
            <button
              key={words}
              type="button"
              onClick={() => start(demo ? DEMO_ANSWER : words)}
              className="min-h-11 rounded-full border border-line bg-paper px-4 text-sm font-semibold transition-colors hover:border-ink/50 hover:bg-paper"
            >
              {demo ? words : `${words.trim()}…`}
            </button>
          ))}
        </div>
      )}
      {left < 80 && <p className="mt-1 text-sm text-ink-soft">{left} characters left</p>}

      {photo && (
        <div className="relative mt-3 w-fit">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photo} alt="Your photo" className="max-h-44 rounded-md" />
          <button
            type="button"
            onClick={() => setPhoto(undefined)}
            aria-label="Remove photo"
            className="absolute top-1 right-1 grid size-11 place-items-center rounded-full bg-ink text-paper"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      )}
      {voice && (
        <div className="mt-3 flex items-center gap-2">
          <VoicePlayer src={voice.url} durationHint={voice.seconds} className="min-w-0 flex-1" />
          <button
            type="button"
            onClick={() => setVoice(undefined)}
            aria-label="Remove recording"
            className="grid size-11 shrink-0 place-items-center rounded-full transition-colors hover:bg-paper"
          >
            <X aria-hidden className="size-5" />
          </button>
        </div>
      )}

      <div className="mt-2 -ml-2 flex flex-wrap gap-x-1">
        <button type="button" onClick={() => fileInput.current?.click()} className={tool}>
          <Camera aria-hidden className="size-5" />
          Photo
        </button>
        <button type="button" onClick={recording ? recorder.stop : recorder.start} className={tool}>
          {recording ? (
            <Square aria-hidden className="size-5 fill-alert text-alert" />
          ) : (
            <Mic aria-hidden className="size-5" />
          )}
          {recording ? `Stop, ${MAX_SECONDS - (recorder.seconds ?? 0)} s left` : "Voice, up to a minute"}
        </button>
      </div>
      <input
        ref={fileInput}
        type="file"
        accept="image/*"
        className="hidden"
        aria-hidden
        tabIndex={-1}
        onChange={(e) => {
          void pickPhoto(e.target.files?.[0]);
          e.target.value = "";
        }}
      />

      <p role="alert" className="font-semibold text-alert">
        {problem}
      </p>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button
          type="submit"
          disabled={sending || recording}
          className="min-h-12 rounded-lg bg-ink px-5 font-bold text-paper disabled:opacity-60"
        >
          {sending ? "Sending…" : waiting > 0 ? `Send to ${people(waiting)}` : "Send"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="min-h-12 rounded-lg px-4 font-semibold hover:bg-paper">
            Not now
          </button>
        )}
      </div>
      <p id="explanation-hint" className="mt-3 text-sm text-ink-soft">
        Your name isn&rsquo;t shown. Not completely sure? Say so, it still helps.
      </p>
    </form>
  );
}
