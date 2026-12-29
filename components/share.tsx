"use client";

import { Check, Copy, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { useClass } from "@/lib/class";
import { useCopy } from "@/lib/copy";

type Props = {
  /** What the message says. The link goes on its own line. */
  text: string;
  /** Path on this site. */
  path: string;
  label: string;
  strong?: boolean;
};

/** Puts a link where the class already talks. Phones open their share sheet, laptops get a message to copy. */
export function Share({ text, path, label, strong }: Props) {
  const { demo } = useClass();
  const [open, setOpen] = useState(false);
  const [copied, copy] = useCopy();

  const message = () => `${demo ? "Demo: " : ""}${text}\n${window.location.origin}${path}`;

  async function share() {
    const phone = window.matchMedia("(pointer: coarse)").matches && typeof navigator.share === "function";
    if (!phone) {
      setOpen(!open);
      return;
    }
    try {
      await navigator.share({ text: message() });
    } catch (error) {
      // Closing the share sheet is a choice, not a failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setOpen(true);
    }
  }

  const button = "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-xl px-4 font-bold whitespace-nowrap transition-colors";
  return (
    <div>
      <button
        type="button"
        onClick={share}
        aria-expanded={open}
        className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-xl px-5 text-lg font-bold transition-all ${
          strong
            ? "bg-marker text-ink shadow-[0_6px_18px_-8px_rgba(22,33,28,0.2)] hover:brightness-95"
            : "border border-line bg-paper hover:border-ink/50 hover:bg-desk/50"
        }`}
      >
        <Send aria-hidden className="size-5" />
        {label}
      </button>
      {open && (
        <div className="rise mt-3 rounded-2xl border border-line/80 bg-desk/80 p-4">
          <p className="leading-snug break-words whitespace-pre-line select-all">{message()}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {/* The message is on screen, so it can also be copied by hand. */}
            <button type="button" onClick={() => void copy(message())} className={`${button} bg-ink text-paper hover:bg-board-raised`}>
              {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
              {copied ? "Copied" : "Copy message"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message())}`}
              target="_blank"
              rel="noreferrer"
              className={`${button} border border-line bg-paper hover:border-ink/50`}
            >
              <MessageCircle aria-hidden className="size-5" />
              WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
