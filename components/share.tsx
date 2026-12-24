"use client";

import { Check, Copy, MessageCircle, Send } from "lucide-react";
import { useState } from "react";
import { useClass } from "@/lib/class";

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
  const [copied, setCopied] = useState(false);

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

  async function copy() {
    try {
      await navigator.clipboard.writeText(message());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The message is on screen, so it can still be copied by hand.
    }
  }

  const button = "flex min-h-12 flex-1 items-center justify-center gap-2 rounded-lg px-4 font-bold whitespace-nowrap";
  return (
    <div>
      <button
        type="button"
        onClick={share}
        aria-expanded={open}
        className={`flex min-h-14 w-full items-center justify-center gap-2 rounded-lg px-5 text-lg font-bold ${
          strong ? "bg-marker hover:brightness-95" : "border-2 border-line hover:border-ink"
        }`}
      >
        <Send aria-hidden className="size-5" />
        {label}
      </button>
      {open && (
        <div className="rise mt-3 rounded-xl bg-desk p-4">
          <p className="leading-snug break-words whitespace-pre-line select-all">{message()}</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <button type="button" onClick={copy} className={`${button} bg-ink text-paper`}>
              {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
              {copied ? "Copied" : "Copy message"}
            </button>
            <a
              href={`https://wa.me/?text=${encodeURIComponent(message())}`}
              target="_blank"
              rel="noreferrer"
              className={`${button} border-2 border-line bg-paper hover:border-ink`}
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
