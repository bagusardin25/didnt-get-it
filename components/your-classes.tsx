"use client";

import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { people } from "@/lib/format";
import { newsFor, savedClasses } from "@/lib/live";
import type { News } from "@/lib/types";

function line(news: News | undefined): { text: string; fresh: boolean } {
  if (!news) return { text: "", fresh: false };
  if (news.explained) {
    return { text: news.explained === 1 ? "Someone explained what you missed" : `${news.explained} new explanations for you`, fresh: true };
  }
  if (news.thanks) return { text: `${people(news.thanks)} got it because of you`, fresh: true };
  if (news.waiting) return { text: `${news.waiting === 1 ? "1 spot" : `${news.waiting} spots`} you could explain`, fresh: false };
  return { text: "Nothing new", fresh: false };
}

/** Coming back every week should take one tap, and show whether there is a reason to. */
export function YourClasses() {
  const classes = useSyncExternalStore(savedClasses.subscribe, savedClasses.get, savedClasses.getOnServer);
  const [news, setNews] = useState<Map<string, News>>();
  const [editing, setEditing] = useState(false);
  const codes = classes.map((c) => c.code).join(",");

  useEffect(() => {
    let current = true;
    const load = () => {
      if (!codes || document.visibilityState !== "visible") return;
      newsFor(codes.split(",")).then(
        (next) => current && setNews(next),
        () => {},
      );
    };
    load();
    document.addEventListener("visibilitychange", load);
    return () => {
      current = false;
      document.removeEventListener("visibilitychange", load);
    };
  }, [codes]);

  // The script in the layout only runs on a full page load.
  useEffect(() => {
    document.documentElement.toggleAttribute("data-returning", classes.length > 0);
  }, [classes.length]);

  if (classes.length === 0) return null;
  return (
    <nav aria-label="Your classes" className="w-full max-w-xl">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold">Your classes</h2>
        <button
          type="button"
          onClick={() => setEditing(!editing)}
          className="min-h-11 rounded px-2 font-semibold text-chalk-soft hover:text-chalk"
        >
          {editing ? "Done" : "Edit"}
        </button>
      </div>
      <ul className="mt-2 space-y-2">
        {classes.map((c) => {
          const now = news?.get(c.code);
          const { text, fresh } = line(now);
          return (
            <li key={c.code} className="flex items-stretch gap-2">
              <Link
                href={fresh || now?.waiting ? `/c/${c.code}/after` : `/c/${c.code}`}
                className={`flex min-h-[4.5rem] min-w-0 flex-1 items-center gap-3 rounded-xl border bg-board-raised px-4 py-3 transition-colors ${
                  fresh ? "border-marker/90 shadow-[0_0_0_1px_rgba(255,224,61,0.2)]" : "border-board-line hover:border-chalk-soft"
                }`}
              >
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-lg font-bold">{c.name}</span>
                  <span className={`block min-h-6 ${fresh ? "font-semibold text-marker" : "text-chalk-soft"}`}>{text}</span>
                </span>
                <ArrowRight aria-hidden className="size-5 shrink-0 text-chalk-soft" />
              </Link>
              {editing && (
                <button
                  type="button"
                  onClick={() => savedClasses.forget(c.code)}
                  aria-label={`Remove ${c.name} from this list`}
                  className="grid w-12 place-items-center rounded-xl border border-board-line transition-colors hover:border-chalk-soft hover:bg-board-raised"
                >
                  <X aria-hidden className="size-5" />
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
