"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClass, HttpError } from "@/lib/live";
import { BrandMark } from "./brand";

export function NewClass() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    if (!name.trim()) {
      setProblem("Give the class a name first.");
      return;
    }
    setBusy(true);
    try {
      const { code } = await createClass(name);
      router.push(`/c/${code}/invite`);
    } catch (error) {
      setProblem(
        error instanceof HttpError ? error.message : "The class wasn't created. Check your connection and try again.",
      );
      setBusy(false);
    }
  }

  return (
    <div className="min-h-dvh bg-paper sm:bg-desk sm:py-10">
      <main className="mx-auto w-full max-w-xl bg-paper px-5 pt-4 pb-16 sm:rounded-2xl sm:border sm:border-line/85 sm:px-9 sm:pt-7 sm:shadow-[0_14px_40px_-20px_rgba(22,33,28,0.14)]">
        <div className="flex items-center justify-between gap-3">
          <Link
            href="/"
            className="-ml-2 flex min-h-11 w-fit items-center gap-2 rounded-lg px-2 font-semibold text-ink-soft transition-colors hover:bg-desk hover:text-ink"
          >
            <ArrowLeft aria-hidden className="size-5" />
            Start page
          </Link>
          <span className="inline-flex items-center gap-2 text-sm font-bold text-ink">
            <BrandMark />
            Didn&rsquo;t Get It
          </span>
        </div>

        <h1 className="mt-7 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
          Start a class
        </h1>
        <p className="mt-3 text-lg leading-relaxed text-ink-soft">
          Any student can do this. Set it up once, then everyone taps in every lecture all semester.
        </p>

        <form onSubmit={create} className="mt-8">
          <label htmlFor="name" className="text-lg font-bold">
            Class name
          </label>
          <p id="name-hint" className="mt-0.5 text-sm text-ink-soft">
            Include the day or section if your course has more than one lecture.
          </p>
          <input
            id="name"
            value={name}
            maxLength={60}
            autoComplete="off"
            aria-describedby="name-hint name-problem"
            onChange={(e) => {
              setName(e.target.value);
              setProblem("");
            }}
            placeholder="Economics 101 — Mon 10am"
            className="mt-2.5 block min-h-14 w-full rounded-xl border border-line bg-paper px-4 text-xl transition-colors placeholder:text-ink-soft/65 focus:border-ink focus:outline-none"
          />
          <p id="name-problem" role="alert" className="mt-2 min-h-6 font-semibold text-alert">
            {problem}
          </p>
          <button
            type="submit"
            disabled={busy}
            className="mt-2 min-h-14 w-full rounded-xl bg-marker px-5 text-lg font-bold text-ink shadow-[0_6px_18px_-8px_rgba(22,33,28,0.22)] transition-all hover:brightness-95 active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? "Starting…" : "Get the QR code"}
          </button>
          <p className="mt-3.5 text-center text-sm text-ink-soft">
            You&rsquo;ll get a QR slide and link for your class chat. Takes 5 seconds, no account needed.
          </p>
        </form>
      </main>
    </div>
  );
}
