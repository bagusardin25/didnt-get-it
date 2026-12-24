"use client";

import { useState } from "react";
import { useClass } from "@/lib/class";

/** Nobody can explain "10:42". A few words tell classmates what to explain. */
export function WordsForm({ momentId }: { momentId: string }) {
  const { api } = useClass();
  const [words, setWords] = useState("");
  const [problem, setProblem] = useState("");
  const [saving, setSaving] = useState(false);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!words.trim()) {
      setProblem("Write a few words first.");
      return;
    }
    setSaving(true);
    try {
      await api.setWords(momentId, words);
    } catch (error) {
      setProblem(error instanceof Error && error.message ? error.message : "Not saved. Try again.");
      setSaving(false);
    }
  }

  return (
    <form onSubmit={save} className="mt-6 rounded-xl bg-desk p-4">
      <label htmlFor="words" className="font-bold">
        What lost you?
      </label>
      <p className="mt-1 text-ink-soft">A few words, so a classmate knows what to explain.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <input
          id="words"
          value={words}
          maxLength={90}
          onChange={(e) => {
            setWords(e.target.value);
            setProblem("");
          }}
          placeholder="Why not just print more money?"
          className="min-h-12 min-w-0 flex-[1_1_14rem] rounded-lg border border-ink-soft bg-paper px-3 text-lg placeholder:text-ink-soft"
        />
        <button
          type="submit"
          disabled={saving}
          className="min-h-12 rounded-lg bg-ink px-5 font-bold text-paper disabled:opacity-60"
        >
          Save
        </button>
      </div>
      <p role="alert" className="mt-1 font-semibold text-alert">
        {problem}
      </p>
    </form>
  );
}
