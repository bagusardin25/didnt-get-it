"use client";

import { useEffect } from "react";
import { keepPushFresh } from "@/lib/push";

const usable = () => process.env.NODE_ENV === "production" && "serviceWorker" in navigator;

/** Turns on opening pages without signal, and notifications for phones that asked for them. */
export function Offline() {
  useEffect(() => {
    if (usable()) void navigator.serviceWorker.register("/sw.js").then(keepPushFresh).catch(() => {});
  }, []);
  return null;
}

/** Saves these pages on the phone, for the next time there is no signal. */
export function useKeepPages(paths: string[]) {
  const key = paths.join(" ");
  useEffect(() => {
    if (!key || !usable()) return;
    void navigator.serviceWorker.ready.then((ready) => ready.active?.postMessage({ keep: key.split(" ") }));
  }, [key]);
}
