"use client";

/* eslint-disable @next/next/no-img-element */
import { ChevronLeft, ChevronRight, Maximize2, X, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";

/** A photo, or the lines of a drawn example board. */
export type Picture = { alt: string } & ({ src: string } | { lines: string[] });

const ZOOM = 2.5;
const button = "flex min-h-12 items-center justify-center gap-2 rounded-lg px-4 font-bold hover:bg-board-raised";

function Viewer({ pictures, start, onClose }: { pictures: Picture[]; start: number; onClose: () => void }) {
  const [at, setAt] = useState(start);
  /** Width in pixels while zoomed in. */
  const [zoom, setZoom] = useState<number | null>(null);
  const box = useRef<HTMLDialogElement>(null);
  const area = useRef<HTMLDivElement>(null);
  const image = useRef<HTMLImageElement>(null);

  useEffect(() => {
    if (!box.current?.open) box.current?.showModal();
  }, []);

  const picture = pictures[Math.min(at, pictures.length - 1)];
  const many = pictures.length > 1;

  function go(step: number) {
    setZoom(null);
    setAt((at + step + pictures.length) % pictures.length);
  }

  /** Zooms in on the spot that was tapped, or on the middle. */
  function toggle(tap?: { clientX: number; clientY: number }) {
    if (zoom) {
      setZoom(null);
      return;
    }
    if (!image.current || !area.current) return;
    const { left, top, width, height } = image.current.getBoundingClientRect();
    const x = tap ? (tap.clientX - left) / width : 0.5;
    const y = tap ? (tap.clientY - top) / height : 0.5;
    flushSync(() => setZoom(width * ZOOM));
    area.current.scrollTo(
      x * width * ZOOM - area.current.clientWidth / 2,
      y * height * ZOOM - area.current.clientHeight / 2,
    );
  }

  return (
    <dialog
      ref={box}
      aria-label={picture.alt}
      onClose={onClose}
      className="on-board fixed inset-0 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-board text-chalk open:flex"
    >
      <div className="flex items-center justify-between gap-3 px-3 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2">
        <p className="min-w-0 truncate px-2 text-chalk-soft">{many ? `${at + 1} of ${pictures.length}` : picture.alt}</p>
        <button type="button" onClick={() => box.current?.close()} className={`${button} shrink-0`}>
          <X aria-hidden className="size-5" />
          Close
        </button>
      </div>

      <div ref={area} className="flex min-h-0 flex-1 overflow-auto overscroll-contain">
        {"src" in picture ? (
          <img
            key={picture.src}
            ref={image}
            src={picture.src}
            alt={picture.alt}
            onClick={toggle}
            style={zoom ? { width: zoom } : undefined}
            className={`m-auto ${zoom ? "max-w-none cursor-zoom-out" : "max-h-full max-w-full cursor-zoom-in"}`}
          />
        ) : (
          <p className="m-auto px-5 font-hand text-[clamp(1.6rem,8vw,3.5rem)] leading-[1.75]">
            {picture.lines.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </p>
        )}
      </div>

      <div className="flex min-h-14 items-center justify-center gap-2 px-3 pt-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        {many && (
          <button type="button" onClick={() => go(-1)} className={button}>
            <ChevronLeft aria-hidden className="size-5" />
            Back
          </button>
        )}
        {"src" in picture && (
          <button type="button" onClick={() => toggle()} className={button}>
            {zoom ? <ZoomOut aria-hidden className="size-5" /> : <ZoomIn aria-hidden className="size-5" />}
            {zoom ? "Zoom out" : "Zoom in"}
          </button>
        )}
        {many && (
          <button type="button" onClick={() => go(1)} className={button}>
            Next
            <ChevronRight aria-hidden className="size-5" />
          </button>
        )}
      </div>
    </dialog>
  );
}

type Props = {
  pictures: Picture[];
  /** Which one opens first. */
  at?: number;
  className?: string;
  children: React.ReactNode;
};

/** Something on the page that opens full screen, because writing on a board is tiny on a phone. */
export function Enlarge({ pictures, at = 0, className = "", children }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`Enlarge: ${pictures[at].alt}`}
        className={`relative block cursor-zoom-in overflow-hidden text-left ${className}`}
      >
        {children}
        <span aria-hidden className="absolute right-1.5 bottom-1.5 grid size-8 place-items-center rounded-full bg-ink/80 text-paper">
          <Maximize2 className="size-4" />
        </span>
      </button>
      {open && <Viewer pictures={pictures} start={at} onClose={() => setOpen(false)} />}
    </>
  );
}
