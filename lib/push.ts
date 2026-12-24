"use client";

import { pushServer } from "./live";

const SAVED = "didnt-get-it:push";

export type NotifyState = "unsupported" | "off" | "on" | "blocked";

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
  if (Notification.permission !== "granted") return "off";
  return (await current()) && localStorage.getItem(SAVED) ? "on" : "off";
}

/** Has to run from a tap, or the browser won't ask. */
export async function turnOn(): Promise<NotifyState> {
  const answer = await Notification.requestPermission();
  if (answer !== "granted") return answer === "denied" ? "blocked" : "off";
  const { pushManager } = await navigator.serviceWorker.ready;
  const subscription =
    (await pushManager.getSubscription()) ??
    (await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(await pushServer.key()) }));
  await pushServer.save(subscription.toJSON());
  localStorage.setItem(SAVED, subscription.endpoint);
  return "on";
}

export async function turnOff(): Promise<NotifyState> {
  await pushServer.remove();
  localStorage.removeItem(SAVED);
  await (await current())?.unsubscribe();
  return "off";
}

/** Browsers sometimes change the address notifications go to. */
export async function keepPushFresh() {
  if (!usable() || !localStorage.getItem(SAVED) || Notification.permission !== "granted") return;
  const subscription = await current();
  if (!subscription || subscription.endpoint === localStorage.getItem(SAVED)) return;
  await pushServer.save(subscription.toJSON());
  localStorage.setItem(SAVED, subscription.endpoint);
}
