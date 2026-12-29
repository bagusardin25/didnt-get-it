"use client";

import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { useClass } from "@/lib/class";
import { askBrowser, finishSetUp, notifyState, setUp, turnOff, type NotifyState } from "@/lib/push";

/** Offers one quiet notification, at the moment someone would want it. Never asks on its own. */
export function Notify({ why }: { why: string }) {
  const { demo } = useClass();
  const [state, setState] = useState<NotifyState>("unsupported");
  const [busy, setBusy] = useState<"asking" | "setting-up" | "turning-off" | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!demo) void notifyState().then(setState, () => {});
  }, [demo]);

  // Still going on in the browser, so this changes by itself when it is done.
  useEffect(() => {
    if (state !== "slow") return;
    let here = true;
    finishSetUp().then(
      (next) => here && setState(next),
      () => {
        if (!here) return;
        setState("off");
        setFailed(true);
      },
    );
    return () => {
      here = false;
    };
  }, [state]);

  if (demo || state === "unsupported") return null;

  async function change(run: () => Promise<NotifyState>) {
    setFailed(false);
    try {
      setState(await run());
    } catch {
      setFailed(true);
    }
    setBusy(null);
  }

  const start = () =>
    change(async () => {
      setBusy("asking");
      const answer = await askBrowser();
      if (answer !== "granted") return answer;
      setBusy("setting-up");
      return setUp();
    });

  const stop = () =>
    change(() => {
      setBusy("turning-off");
      return turnOff();
    });

  if (state === "blocked") {
    return <p className="mt-3 text-ink-soft">Notifications are blocked for this site in your browser settings.</p>;
  }
  if (state === "on" || state === "slow") {
    const slow = state === "slow";
    return (
      <div className="mt-3 flex min-h-11 items-center gap-2 text-ink-soft">
        {slow ? (
          <Bell aria-hidden className="size-5 shrink-0" />
        ) : (
          <BellRing aria-hidden className="size-5 shrink-0 text-ink" />
        )}
        <p role="status" className="min-w-0 flex-1">
          {slow
            ? "Your browser is still setting this up. It finishes by itself, so you can go on."
            : "You’ll get a silent notification."}
        </p>
        <button
          type="button"
          disabled={busy !== null}
          onClick={stop}
          className="min-h-11 shrink-0 rounded px-1 font-semibold text-ink underline underline-offset-4"
        >
          {slow ? "Cancel" : "Turn off"}
        </button>
      </div>
    );
  }
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={busy !== null}
        onClick={start}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-xl border border-line bg-paper px-5 text-lg font-bold transition-colors hover:border-ink/50 hover:bg-desk/50 disabled:opacity-60"
      >
        <Bell aria-hidden className="size-5" />
        {busy === "asking" ? "Allow it in your browser…" : busy ? "Turning on…" : why}
      </button>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-alert">
          Notifications didn&rsquo;t turn on. You&rsquo;ll still see it here.
        </p>
      )}
    </div>
  );
}
