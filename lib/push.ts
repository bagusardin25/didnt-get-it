"use client";

import { pushServer } from "./live";

/** The address the server knows, or WAITING while the browser is still making one. */
const SAVED = "didnt-get-it:push";
const WAITING = "waiting";
/** A browser that never used notifications can take half a minute. Nobody should watch a button that long. */
const PATIENCE_MS = 8000;

/** "slow": asked for, and the browser is still setting it up. */
export type NotifyState = "unsupported" | "off" | "slow" | "on" | "blocked";

const usable = () =>
  process.env.NODE_ENV === "production" &&
  "serviceWorker" in navigator &&
  "PushManager" in window &&
  "Notification" in window;

function bytes(base64url: string): Uint8Array<ArrayBuffer> {
  const text = atob(base64url.replace(/-/g, "+").replace(/_/g, "/"));
  const out = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) out[i] = text.charCodeAt(i);
  return out;
}

const current = async () => (await navigator.serviceWorker.ready).pushManager.getSubscription();

export async function notifyState(): Promise<NotifyState> {
  if (!usable()) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const saved = localStorage.getItem(SAVED);
  if (Notification.permission !== "granted" || !saved) return "off";
  if (saved === WAITING) return "slow";
  return (await current()) ? "on" : "off";
}

/** Has to run from a tap, or the browser won't ask. */
export async function askBrowser(): Promise<"granted" | "blocked" | "off"> {
  const answer = await Notification.requestPermission();
  if (answer === "granted") return answer;
  return answer === "denied" ? "blocked" : "off";
}

let finishing: Promise<NotifyState> | undefined;

/** Gets an address from the browser and gives it to the server. Asking twice waits for the same answer. */
export function finishSetUp(): Promise<NotifyState> {
  finishing ??= (async (): Promise<NotifyState> => {
    const { pushManager } = await navigator.serviceWorker.ready;
    const subscription =
      (await pushManager.getSubscription()) ??
      (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(await pushServer.key()) }));
    await pushServer.save(subscription.toJSON());
    if (!localStorage.getItem(SAVED)) {
      // Cancelled while the browser was busy.
      await pushServer.remove();
      await subscription.unsubscribe();
      return "off";
    }
    localStorage.setItem(SAVED, subscription.endpoint);
    return "on";
  })()
    .catch((error: unknown) => {
      if (localStorage.getItem(SAVED) === WAITING) localStorage.removeItem(SAVED);
      throw error;
    })
    .finally(() => {
      finishing = undefined;
    });
  return finishing;
}

/** Answers within a few seconds. After "slow" it goes on by itself, also on the next page. */
export function setUp(): Promise<NotifyState> {
  localStorage.setItem(SAVED, WAITING);
  const slow = new Promise<NotifyState>((resolve) => setTimeout(resolve, PATIENCE_MS, "slow"));
  return Promise.race([finishSetUp(), slow]);
}

export async function turnOff(): Promise<NotifyState> {
  if (localStorage.getItem(SAVED) !== WAITING) {
    await pushServer.remove();
    await (await current())?.unsubscribe();
  }
  localStorage.removeItem(SAVED);
  return "off";
}

/** Finishes a slow set-up, and tells the server when the browser changes the address. */
export async function keepPushFresh() {
  if (!usable() || Notification.permission !== "granted") return;
  const saved = localStorage.getItem(SAVED);
  if (!saved) return;
  if (saved === WAITING || (await current())?.endpoint !== saved) await finishSetUp();
}
