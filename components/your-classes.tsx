"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { savedClasses } from "@/lib/live";

/** Coming back every week should take one tap. */
export function YourClasses() {
  const classes = useSyncExternalStore(savedClasses.subscribe, savedClasses.get, savedClasses.getOnServer);
  if (classes.length === 0) return null;
  return (
    <nav aria-label="Your classes" className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-chalk-soft">Your classes</span>
      {classes.slice(0, 4).map((c) => (
        <Link
          key={c.code}
          href={`/c/${c.code}`}
          className="flex min-h-11 max-w-60 items-center rounded-lg bg-board-raised px-4 font-semibold hover:bg-board-line"
        >
          <span className="truncate">{c.name}</span>
        </Link>
      ))}
    </nav>
  );
}
