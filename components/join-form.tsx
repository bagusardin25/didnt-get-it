"use client";

import { useRouter } from "next/navigation";
import { useId, useState } from "react";

/** For whoever sees the code on a screen but can't scan it. Takes the code or the whole link. */
export function JoinForm() {
  const router = useRouter();
  const id = useId();
  const [value, setValue] = useState("");
  const [problem, setProblem] = useState("");

  function join(e: React.FormEvent) {
    e.preventDefault();
    const code = value.trim().toLowerCase().split(/[?#]/)[0].split("/c/").pop()?.split("/")[0] ?? "";
    if (!/^[a-z0-9]{7}$/.test(code)) {
      setProblem("A class code has 7 letters and numbers.");
      return;
    }
    router.push(`/c/${code}`);
  }

  return (
    <form onSubmit={join} className="w-full max-w-sm">
      <label htmlFor={id} className="font-bold text-chalk">
        Got a class code?
      </label>
      <p id={`${id}-hint`} className="mt-0.5 text-sm text-chalk-soft">
        7 letters and numbers, or paste the whole link.
      </p>
      <div className="mt-2.5 flex gap-2">
        <input
          id={id}
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setProblem("");
          }}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="go"
          placeholder="e.g. k7m2pxa"
          aria-describedby={`${id}-hint ${id}-problem`}
          className="min-h-12 min-w-0 flex-1 rounded-xl border border-board-line bg-board-raised/80 px-3.5 text-lg tracking-wide text-chalk transition-colors placeholder:text-chalk-soft/60 focus:border-marker focus:outline-none"
        />
        <button
          type="submit"
          className="min-h-12 rounded-xl border border-chalk-soft/60 bg-board-raised/60 px-5 font-bold text-chalk transition-colors hover:border-chalk hover:bg-board-raised"
        >
          Join
        </button>
      </div>
      <p id={`${id}-problem`} role="alert" className="mt-1.5 text-sm font-semibold text-marker empty:hidden">
        {problem}
      </p>
    </form>
  );
}
