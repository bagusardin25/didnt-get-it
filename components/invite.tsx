"use client";

import { Check, Copy } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { renderSVG } from "uqr";
import { useClass, useClassName, useQuery } from "@/lib/class";
import { LoadError, Loading, Page } from "./page";
import { Share } from "./share";

const never = () => () => {};

export function Invite() {
  const { base, code } = useClass();
  const name = useClassName();
  const origin = useSyncExternalStore(never, () => window.location.origin, () => "");
  const { data, problem, reload } = useQuery((api) => api.today());
  const [copied, setCopied] = useState(false);

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data || !origin) return <Loading />;

  const link = `${origin}${base}`;
  const others = data.people - 1;

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // The link is on screen, so it can still be copied by hand.
    }
  }

  return (
    <Page wide>
      <div className="lg:grid lg:grid-cols-2 lg:items-center lg:gap-14">
        <div>
          <h1 className="max-w-[14ch] text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
            Bring your class in once, use it all semester.
          </h1>
          <p role="status" className="mt-4 text-lg">
            {others < 1 ? (
              <span className="text-ink-soft">Only you so far. This number goes up as people join.</span>
            ) : (
              <>
                <strong key={others} className="marked marked-draw">
                  {others === 1 ? "1 classmate" : `${others} classmates`}
                </strong>{" "}
                joined.
              </>
            )}
          </p>
          <div className="mt-6 space-y-3">
            <Share
              strong
              label="Post it to the class chat"
              path={base}
              text={`${name}: lost in a lecture? Tap once. Whoever got it explains it for everyone who was lost there. No names, no account.`}
            />
            <Link
              href={base}
              className="flex min-h-14 items-center justify-center rounded-lg border-2 border-line px-5 text-lg font-bold hover:border-ink"
            >
              Go to class
            </Link>
          </div>
        </div>

        <div className="mt-9 rounded-2xl bg-desk p-5 lg:mt-0">
          <p className="text-center font-bold">Or show this before the lecture starts</p>
          <div
            role="img"
            aria-label={`QR code for ${link}`}
            className="mx-auto mt-4 w-full max-w-80 rounded-lg bg-paper p-3 lg:max-w-md [&>svg]:h-auto [&>svg]:w-full"
            // The SVG is drawn here from our own link.
            dangerouslySetInnerHTML={{ __html: renderSVG(link, { border: 1, blackColor: "#16211c", whiteColor: "#ffffff" }) }}
          />
          <p className="mt-4 text-center text-ink-soft">
            Class code <strong className="ml-1 text-xl tracking-[0.12em] text-ink select-all">{code}</strong>
          </p>
          <button
            type="button"
            onClick={copy}
            className="mx-auto mt-2 flex min-h-11 max-w-full items-center justify-center gap-2 rounded px-3 font-semibold underline-offset-4 hover:underline"
          >
            {copied ? <Check aria-hidden className="size-5 shrink-0" /> : <Copy aria-hidden className="size-5 shrink-0" />}
            <span className="min-w-0 break-all">{copied ? "Copied" : link.replace(/^https?:\/\//, "")}</span>
          </button>
        </div>
      </div>
      <p className="mt-6 text-ink-soft">Anyone with this link can join. Nobody sees names, including yours.</p>
    </Page>
  );
}
