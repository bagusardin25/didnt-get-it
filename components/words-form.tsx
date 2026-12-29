"use client";

import { useId, useState } from "react";
import { useClass } from "@/lib/class";

type Props = {
  momentId: string;
  label?: string;
  hint?: string;
  /** What I wrote before, to change it. */
  before?: string;
  /** About what an explanation left out. */
  followUp?: boolean;
  onBoard?: boolean;
  onDone?: () => void;
  /** Only for a form that someone opened, so it can be closed again. */
  onCancel?: () => void;
};

/** Nobody can explain "10:42". A few words tell classmates what to explain. */
export function WordsForm({
  momentId,
  label = "What lost you?",
  hint = "A few words, so a classmate knows what to explain. The slide number helps too.",
  before = "",
  followUp,
  onBoard,
  onDone,
  onCancel,
}: Props) {
  const { api } = useClass();
  const id = useId();
  const [words, setWords] = useState(before);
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
      await api.ask(momentId, words, followUp);
      onDone?.();
    } catch {
      setProblem("Not saved. Your words are still here, try again.");
    }
    setSaving(false);
  }

  return (
    <form onSubmit={save} className={onBoard ? "mt-3" : "rise rounded-xl bg-desk p-4"}>
      <label htmlFor={id} className={onBoard ? "leading-snug text-chalk-soft" : "text-lg font-bold"}>
        {label}
      </label>
      {!onBoard && hint && <p className="mt-0.5 text-ink-soft">{hint}</p>}
      <div className={`flex flex-wrap gap-2 ${onBoard ? "mt-1.5" : "mt-3"}`}>
        <input
          id={id}
          value={words}
          maxLength={90}
          enterKeyHint="done"
          autoComplete="off"
          autoFocus={Boolean(onCancel)}
          onChange={(e) => {
            setWords(e.target.value);
            setProblem("");
          }}
          placeholder={onBoard ? "Slide 14, last formula" : followUp ? "But why can't…" : "Why not just print more money?"}
          className={`min-h-12 min-w-0 flex-[1_1_12rem] rounded-lg border px-3 text-lg ${
            onBoard
              ? "border-chalk-soft bg-board placeholder:text-chalk-soft"
              : "border-ink-soft bg-paper placeholder:text-ink-soft"
          }`}
        />
        <button
          type="submit"
          disabled={saving}
          className={`min-h-12 rounded-lg px-5 font-bold disabled:opacity-60 ${
            onBoard ? "border-2 border-chalk-soft hover:border-chalk" : "bg-ink text-paper"
          }`}
        >
          {saving ? "Saving…" : "Save"}
        </button>
        {onCancel && (
          <button type="button" onClick={onCancel} className="min-h-12 rounded-lg px-4 font-semibold hover:bg-paper">
            Not now
          </button>
        )}
      </div>
      <p role="alert" className={`mt-1 font-semibold empty:hidden ${onBoard ? "text-marker" : "text-alert"}`}>
        {problem}
      </p>
    </form>
  );
}
