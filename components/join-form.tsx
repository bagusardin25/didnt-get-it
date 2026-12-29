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
      <label htmlFor={id} className="font-bold">
        Got a class code?
      </label>
      <p id={`${id}-hint`} className="mt-0.5 text-chalk-soft">
        7 letters and numbers. The whole link works too.
      </p>
      <div className="mt-2 flex gap-2">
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
          placeholder="k7m2pxa"
          aria-describedby={`${id}-hint ${id}-problem`}
          className="min-h-12 min-w-0 flex-1 rounded-lg border-2 border-chalk-soft bg-board px-3 text-lg tracking-wide placeholder:text-chalk-soft/70"
        />
        <button type="submit" className="min-h-12 rounded-lg border-2 border-chalk-soft px-5 font-bold hover:border-chalk">
          Join
        </button>
      </div>
      <p id={`${id}-problem`} role="alert" className="mt-1 font-semibold text-marker empty:hidden">
        {problem}
      </p>
    </form>
  );
}
