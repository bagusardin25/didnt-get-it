"use client";

import { useState } from "react";

const KEY = "didnt-get-it:browser-note";

function dismissed(): boolean {
  try {
    return localStorage.getItem(KEY) !== null;
  } catch {
    return false;
  }
}

/** Without accounts, a list lives in one browser. Links from a chat often open in a different one. */
export function BrowserNote() {
  const [hidden, setHidden] = useState(dismissed);
  if (hidden) return null;

  function hide() {
    setHidden(true);
    try {
      localStorage.setItem(KEY, "1");
    } catch {
      // It shows up again next time.
    }
  }

  return (
    <aside className="mt-7 flex items-start justify-between gap-3 border-t border-board-line pt-4">
      <p className="leading-snug text-chalk-soft">
        <strong className="block text-chalk">Your exam list stays in this browser.</strong>
        Opened this link inside WhatsApp or another app? Switch to Chrome or Safari first, so your list is still there
        before the exam.
      </p>
      <button type="button" onClick={hide} className="min-h-11 shrink-0 rounded px-2 font-semibold text-chalk-soft hover:text-chalk">
        OK
      </button>
    </aside>
  );
}
