"use client";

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
      className="min-h-14 rounded-lg bg-marker px-7 text-lg font-bold text-ink hover:brightness-95"
    >
      Try the demo class
    </button>
  );
}
