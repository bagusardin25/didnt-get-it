"use client";

import { Hand, ListChecks, MessagesSquare } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useClass } from "@/lib/class";

/** The three times you use the app, always in the same place. */
export function Tabs({ onBoard }: { onBoard?: boolean }) {
  const { base } = useClass();
  const path = usePathname();
  const tabs = [
    { href: base, label: "In class", Icon: Hand, on: path === base },
    {
      href: `${base}/after`,
      label: "After class",
      Icon: MessagesSquare,
      on: path === `${base}/after` || path.startsWith(`${base}/m/`),
    },
    { href: `${base}/exam`, label: "Exam list", Icon: ListChecks, on: path === `${base}/exam` },
  ];

  return (
    <nav
      aria-label="Class"
      className={`sticky bottom-0 z-10 mt-auto border-t ${onBoard ? "border-board-line bg-board" : "border-line bg-paper"}`}
    >
      <ul className="mx-auto grid max-w-xl grid-cols-3 pb-[env(safe-area-inset-bottom)]">
        {tabs.map(({ href, label, Icon, on }) => (
          <li key={href}>
            <Link
              href={href}
              aria-current={on ? "page" : undefined}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 text-sm font-semibold ${
                on ? "" : onBoard ? "text-chalk-soft hover:text-chalk" : "text-ink-soft hover:text-ink"
              }`}
            >
              <span className={`rounded-full px-4 py-1 ${on ? "bg-marker text-ink" : ""}`}>
                <Icon aria-hidden className="size-5" />
              </span>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
