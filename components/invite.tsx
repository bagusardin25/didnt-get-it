"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { renderSVG } from "uqr";
import { useClass, useQuery } from "@/lib/class";
import { LoadError, Loading, Page } from "./page";

const never = () => () => {};

export function Invite() {
  const { base } = useClass();
  const origin = useSyncExternalStore(never, () => window.location.origin, () => "");
  const { data, problem, reload } = useQuery((api) => api.today());
  const [copied, setCopied] = useState(false);

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data || !origin) return <Loading />;

  const link = `${origin}${base}`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      // The link is on screen, so it can still be copied by hand.
    }
  }

  return (
    <Page back={{ href: base, label: "Back to class" }}>
      <p className="text-ink-soft">{data.lecture.title}</p>
      <h1 className="mt-2 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
        Scan it once, use it all semester.
      </h1>
      <div
        role="img"
        aria-label={`QR code for ${link}`}
        className="mx-auto mt-8 w-full max-w-80 [&>svg]:h-auto [&>svg]:w-full"
        // The SVG is drawn here from our own link.
        dangerouslySetInnerHTML={{ __html: renderSVG(link, { border: 1, blackColor: "#16211c", whiteColor: "#ffffff" }) }}
      />
      <p className="mt-6 rounded-lg bg-desk p-4 text-center text-lg font-semibold break-all select-all">{link}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href={base}
          className="flex min-h-14 flex-1 items-center justify-center rounded-lg bg-marker px-5 text-lg font-bold hover:brightness-95"
        >
          Go to class
        </Link>
        <button
          type="button"
          onClick={copy}
          className="flex min-h-14 flex-1 items-center justify-center gap-2 rounded-lg border-2 border-line px-5 text-lg font-bold hover:border-ink"
        >
          {copied ? <Check aria-hidden className="size-5" /> : <Copy aria-hidden className="size-5" />}
          {copied ? "Copied" : "Copy link"}
        </button>
      </div>
      <p className="mt-6 text-ink-soft">Anyone with this link can join. Nobody sees names, including yours.</p>
    </Page>
  );
}
