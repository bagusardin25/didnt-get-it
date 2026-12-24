"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClass, HttpError } from "@/lib/live";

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
    <div className="min-h-dvh bg-paper sm:bg-desk sm:py-8">
      <main className="mx-auto w-full max-w-xl bg-paper px-5 pt-3 pb-16 sm:rounded-2xl sm:px-9 sm:pt-6">
        <Link
          href="/"
          className="-ml-2 flex min-h-11 w-fit items-center gap-2 rounded px-2 font-semibold underline-offset-4 hover:underline"
        >
          <ArrowLeft aria-hidden className="size-5" />
          Start page
        </Link>
        <h1 className="mt-7 text-[clamp(2rem,8.6vw,3rem)] leading-[1.04] font-extrabold tracking-[-0.03em]">
          Start a class
        </h1>
        <p className="mt-3 text-lg text-ink-soft">
          Any student can do this. You set it up once, then everyone taps in every lecture.
        </p>
        <form onSubmit={create} className="mt-8">
          <label htmlFor="name" className="text-lg font-bold">
            Class name
          </label>
          <input
            id="name"
            value={name}
            maxLength={60}
            autoComplete="off"
            onChange={(e) => {
              setName(e.target.value);
              setProblem("");
            }}
            placeholder="Economics 101"
            className="mt-2 block min-h-14 w-full rounded-lg border border-ink-soft px-4 text-xl placeholder:text-ink-soft"
          />
          <p role="alert" className="mt-2 min-h-6 font-semibold text-alert">
            {problem}
          </p>
          <button
            type="submit"
            disabled={busy}
            className="mt-2 min-h-14 w-full rounded-lg bg-marker px-5 text-lg font-bold hover:brightness-95 disabled:opacity-60"
          >
            {busy ? "Starting…" : "Get the QR code"}
          </button>
        </form>
      </main>
    </div>
  );
}
