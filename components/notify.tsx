"use client";

import { Bell, BellRing } from "lucide-react";
import { useEffect, useState } from "react";
import { useClass } from "@/lib/class";
import { notifyState, turnOff, turnOn, type NotifyState } from "@/lib/push";

/** Offers one quiet notification, at the moment someone would want it. Never asks on its own. */
export function Notify({ why }: { why: string }) {
  const { demo } = useClass();
  const [state, setState] = useState<NotifyState>("unsupported");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!demo) void notifyState().then(setState, () => {});
  }, [demo]);

  if (demo || state === "unsupported") return null;

  async function change(run: () => Promise<NotifyState>) {
    setBusy(true);
    setFailed(false);
    try {
      setState(await run());
    } catch {
      setFailed(true);
    }
    setBusy(false);
  }

  if (state === "blocked") {
    return <p className="mt-3 text-ink-soft">Notifications are blocked for this site in your browser settings.</p>;
  }
  if (state === "on") {
    return (
      <p className="mt-3 flex min-h-11 flex-wrap items-center gap-x-2 text-ink-soft">
        <BellRing aria-hidden className="size-5 text-ink" />
        You&rsquo;ll get a silent notification.
        <button
          type="button"
          disabled={busy}
          onClick={() => change(turnOff)}
          className="min-h-11 rounded px-1 font-semibold text-ink underline underline-offset-4"
        >
          Turn off
        </button>
      </p>
    );
  }
  return (
    <div className="mt-3">
      <button
        type="button"
        disabled={busy}
        onClick={() => change(turnOn)}
        className="flex min-h-14 w-full items-center justify-center gap-2 rounded-lg border-2 border-line px-5 text-lg font-bold hover:border-ink disabled:opacity-60"
      >
        <Bell aria-hidden className="size-5" />
        {busy ? "Turning on…" : why}
      </button>
      {failed && (
        <p role="alert" className="mt-2 font-semibold text-alert">
          Notifications didn&rsquo;t turn on. You&rsquo;ll still see it here.
        </p>
      )}
    </div>
  );
}
