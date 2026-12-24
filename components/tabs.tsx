"use client";

import { Hand, ListChecks, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClass, useNews } from "@/lib/class";

function useTabs() {
  const { base } = useClass();
  const path = usePathname();
  const news = useNews();
  const fresh = (news?.explained ?? 0) + (news?.thanks ?? 0);
  return [
    { href: base, label: "In class", Icon: Hand, on: path === base, fresh: 0 },
    {
      href: `${base}/after`,
      label: "After class",
      Icon: MessagesSquare,
      on: path === `${base}/after` || path.startsWith(`${base}/m/`),
      fresh,
    },
    { href: `${base}/exam`, label: "Exam list", Icon: ListChecks, on: path === `${base}/exam`, fresh: 0 },
  ];
}

/** The three times you use the app. At the thumb on a phone, on top on a laptop. */
export function Tabs({ onBoard, top }: { onBoard?: boolean; top?: boolean }) {
  const tabs = useTabs();
  const quiet = onBoard ? "text-chalk-soft hover:text-chalk" : "text-ink-soft hover:text-ink";

  if (top) {
    return (
      <nav aria-label="Class" className="hidden lg:block">
        <ul className="flex gap-1">
          {tabs.map(({ href, label, Icon, on, fresh }) => (
            <li key={href}>
              <Link
                href={href}
                aria-current={on ? "page" : undefined}
                className={`flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold ${on ? "bg-marker text-ink" : quiet}`}
              >
                <Icon aria-hidden className="size-5" />
                {label}
                {fresh > 0 && <Count n={fresh} onMarker={on} />}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav
      aria-label="Class"
      className={`sticky bottom-0 z-10 border-t lg:hidden ${onBoard ? "border-board-line bg-board" : "border-line bg-paper"}`}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-3 pb-[env(safe-area-inset-bottom)]">
        {tabs.map(({ href, label, Icon, on, fresh }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-semibold ${on ? "" : quiet}`}
            >
              <span className={`relative rounded-full px-4 py-1 ${on ? "bg-marker text-ink" : ""}`}>
                <Icon aria-hidden className="size-5" />
                {fresh > 0 && (
                  <span className="absolute -top-1.5 right-0.5">
                    <Count n={fresh} onMarker={on || !onBoard} />
                  </span>
                )}
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

function Count({ n, onMarker }: { n: number; onMarker: boolean }) {
  return (
    <span
      className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 text-xs leading-none font-bold ${
        onMarker ? "bg-ink text-paper" : "bg-marker text-ink"
      }`}
    >
      {n > 9 ? "9+" : n}
      <span className="sr-only"> new</span>
    </span>
  );
}
