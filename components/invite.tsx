"use client";

import { Check, Copy, Download } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { renderSVG } from "uqr";
import { useClass, useClassName, useQuery } from "@/lib/class";
import { useCopy } from "@/lib/copy";
import { downloadQrSlide } from "@/lib/qr-slide";
import { LoadError, Loading, Page } from "./page";
import { Share } from "./share";

const never = () => () => {};

export function Invite() {
  const { base, code } = useClass();
  const name = useClassName();
  const origin = useSyncExternalStore(never, () => window.location.origin, () => "");
  const { data, problem, reload } = useQuery((api) => api.today());
  const [copied, copy] = useCopy();
  const [slideState, setSlideState] = useState<"idle" | "done" | "error">("idle");

  if (problem && !data) return <LoadError problem={problem} onRetry={reload} />;
  if (!data || !origin) return <Loading />;

  const link = `${origin}${base}`;
  const others = data.people - 1;
  const qrSvg = renderSVG(link, { border: 1, blackColor: "#16211c", whiteColor: "#ffffff" });

  async function saveSlide() {
    setSlideState("idle");
    try {
      await downloadQrSlide({ name: name || "Your class", code: code ?? "class", link, qrSvg });
      setSlideState("done");
      setTimeout(() => setSlideState("idle"), 2500);
    } catch {
      setSlideState("error");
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
              className="flex min-h-14 items-center justify-center rounded-xl border border-line bg-paper px-5 text-lg font-bold transition-colors hover:border-ink/50 hover:bg-desk/50"
            >
              Go to class
            </Link>
          </div>
        </div>

        <div className="mt-9 rounded-2xl border border-line/85 bg-desk/75 p-5 shadow-[0_2px_12px_-4px_rgba(22,33,28,0.06)] sm:p-6 lg:mt-0">
          <p className="text-center font-bold">Or show this before the lecture starts</p>
          <div
            role="img"
            aria-label={`QR code for ${link}`}
            className="mx-auto mt-4 w-full max-w-80 rounded-xl bg-paper p-3 shadow-xs lg:max-w-md [&>svg]:h-auto [&>svg]:w-full"
            // The SVG is drawn here from our own link.
            dangerouslySetInnerHTML={{ __html: qrSvg }}
          />
          <p className="mt-4 text-center text-ink-soft">
            Class code <strong className="ml-1 text-xl tracking-[0.12em] text-ink select-all">{code}</strong>
          </p>
          <div className="mt-3 flex flex-col items-center gap-2">
            <button
              type="button"
              onClick={() => void copy(link)}
              className="flex min-h-11 max-w-full items-center justify-center gap-2 rounded-lg px-3 font-semibold underline-offset-4 hover:underline"
            >
              {copied ? <Check aria-hidden className="size-5 shrink-0" /> : <Copy aria-hidden className="size-5 shrink-0" />}
              <span className="min-w-0 break-all">{copied ? "Copied" : link.replace(/^https?:\/\//, "")}</span>
            </button>
            <button
              type="button"
              onClick={() => void saveSlide()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line bg-paper px-4 text-sm font-bold text-ink transition-colors hover:border-ink/50 hover:bg-paper"
            >
              {slideState === "done" ? <Check aria-hidden className="size-4" /> : <Download aria-hidden className="size-4" />}
              {slideState === "done" ? "Slide downloaded" : "Download QR slide"}
            </button>
            {slideState === "error" && (
              <p role="alert" className="text-sm font-semibold text-alert">
                Couldn&rsquo;t save the slide image. You can still screenshot this QR code.
              </p>
            )}
          </div>
        </div>
      </div>
      <p className="mt-6 text-ink-soft">Anyone with this link can join. Nobody sees names, including yours.</p>
    </Page>
  );
}
