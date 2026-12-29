"use client";

import { ArrowRight } from "lucide-react";
import { useRouter } from "next/navigation";
import { resetDemo } from "@/lib/mock";

/** Every visitor starts the demo class fresh. */
export function StartDemo() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => {
        resetDemo();
        router.push("/class/demo");
      }}
      className="inline-flex min-h-14 items-center justify-center gap-2 rounded-xl bg-marker px-7 text-lg font-bold text-ink shadow-[0_8px_24px_-8px_rgba(255,224,61,0.5)] transition-all duration-150 hover:brightness-95 active:scale-[0.985]"
    >
      Try the demo class
      <ArrowRight aria-hidden className="size-5" />
    </button>
  );
}
