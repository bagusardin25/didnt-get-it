"use client";

import { Pause, Play } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { durationText } from "@/lib/format";

const SPEEDS = [1, 1.5, 2] as const;

type Props = {
  src: string;
  /** Recorded length in seconds, used when a browser doesn't report duration for WebM audio. */
  durationHint?: number;
  className?: string;
};

/** A clean voice player that matches the app and lets students listen faster. */
export function VoicePlayer({ src, durationHint, className = "" }: Props) {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(durationHint ?? 0);
  const [speedIndex, setSpeedIndex] = useState(0);
  const [failed, setFailed] = useState(false);

  const speed = SPEEDS[speedIndex];
  const total = duration > 0 ? duration : (durationHint ?? 0);
  const progress = total > 0 ? Math.min(100, (current / total) * 100) : 0;

  useEffect(() => {
    const el = audioRef.current;
    return () => el?.pause();
  }, []);

  async function toggle() {
    const el = audioRef.current;
    if (!el) return;
    setFailed(false);
    if (playing) {
      el.pause();
      setPlaying(false);
      return;
    }
    try {
      el.playbackRate = speed;
      await el.play();
      setPlaying(true);
    } catch {
      setFailed(true);
      setPlaying(false);
    }
  }

  function cycleSpeed() {
    const next = (speedIndex + 1) % SPEEDS.length;
    setSpeedIndex(next);
    if (audioRef.current) audioRef.current.playbackRate = SPEEDS[next];
  }

  function seek(nextSeconds: number) {
    setCurrent(nextSeconds);
    if (audioRef.current) audioRef.current.currentTime = nextSeconds;
  }

  return (
    <div className={`rounded-xl border border-line/90 bg-paper p-2.5 shadow-[0_1px_3px_rgba(22,33,28,0.05)] ${className}`}>
      <audio
        ref={audioRef}
        src={src}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onDurationChange={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrent(e.currentTarget.currentTime)}
        onEnded={() => {
          setPlaying(false);
          setCurrent(0);
        }}
        onPause={() => setPlaying(false)}
        onPlay={() => setPlaying(true)}
      />

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => void toggle()}
          aria-label={playing ? "Pause voice explanation" : "Play voice explanation"}
          className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-paper transition-transform hover:bg-board-raised active:scale-95"
        >
          {playing ? <Pause aria-hidden className="size-4 fill-current" /> : <Play aria-hidden className="ml-0.5 size-4 fill-current" />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="relative flex h-6 items-center">
            <div aria-hidden className="h-2 w-full overflow-hidden rounded-full bg-desk ring-1 ring-line/80">
              <div className="h-full rounded-full bg-marker transition-[width] duration-75" style={{ width: `${progress}%` }} />
            </div>
            <input
              type="range"
              min={0}
              max={total || 1}
              step={0.1}
              value={Math.min(current, total || 1)}
              disabled={total <= 0}
              aria-label="Playback position"
              onChange={(e) => seek(Number(e.target.value))}
              className="absolute inset-0 h-full w-full cursor-pointer opacity-0 disabled:cursor-default"
            />
          </div>
          <div className="flex items-center justify-between text-xs font-semibold text-ink-soft tabular-nums">
            <span>{durationText(current)}</span>
            <span>{total > 0 ? durationText(total) : "--:--"}</span>
          </div>
        </div>

        <button
          type="button"
          onClick={cycleSpeed}
          aria-label={`Playback speed ${speed}x. Click to change`}
          className="min-h-10 min-w-12 shrink-0 rounded-lg border border-line bg-desk px-2.5 text-xs font-bold text-ink tabular-nums transition-colors hover:border-ink/40"
        >
          {speed}x
        </button>
      </div>
      {failed && (
        <p role="alert" className="mt-2 px-1 text-sm font-semibold text-alert">
          This audio couldn&rsquo;t be played here.
        </p>
      )}
    </div>
  );
}
