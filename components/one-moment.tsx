"use client";

/* eslint-disable @next/next/no-img-element */
import { Check } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useClass, useQuery } from "@/lib/class";
import { clock, crowd } from "@/lib/format";
import type { Explanation, Status } from "@/lib/types";
import { Board } from "./board";
import { Coach } from "./coach";
import { Composer } from "./composer";
import { LoadError, Loading, Page } from "./page";
import { WordsForm } from "./words-form";

function ExplanationItem({ item }: { item: Explanation }) {
  const { api } = useClass();
  return (
    <li className="rounded-xl bg-desk p-5">
      {item.text && <p className="text-xl leading-relaxed">{item.text}</p>}
      {item.photo && <img src={item.photo} alt="Photo with this explanation" className="mt-3 max-h-96 rounded-md" />}
      {item.voice && <audio controls src={item.voice} className="mt-3 w-full" />}
      <div className="mt-2 flex min-h-11 items-center justify-between gap-3 text-sm text-ink-soft">
        <span>{item.mine ? "From you" : item.simulated ? "From a classmate (simulated)" : "From a classmate"}</span>
        {!item.mine && !item.simulated && (
          <button
            type="button"
            onClick={() => void api.report(item.id).catch(() => {})}
            className="-mr-2 min-h-11 rounded px-2 underline underline-offset-4 hover:text-ink"
          >
            Report and hide
          </button>
        )}
      </div>
    </li>
  );
}

export function OneMoment({ id }: { id: string }) {
  const { api, base } = useClass();
  const back = { href: `${base}/after`, label: "After class" };
  const { data: moment, problem, reload } = useQuery((a) => a.getMoment(id), id);
  const [writing, setWriting] = useState(false);
  const [sent, setSent] = useState(false);
  const [failed, setFailed] = useState(false);

  if (problem && moment === undefined) return <LoadError problem={problem} onRetry={reload} />;
  if (moment === undefined) return <Loading />;
  if (moment === null) {
    return (
      <Page back={back}>
        <h1 className="text-3xl font-extrabold tracking-tight">This one isn&rsquo;t here anymore.</h1>
        <p className="mt-3 text-lg text-ink-soft">Whoever marked it may have undone the tap.</p>
      </Page>
    );
  }

  const explained = moment.explanations.length > 0;
  const got = moment.status === "got-it";
  const waiting = moment.mine ? moment.count - 1 : moment.count;
  const canExplain = !sent && waiting > 0 && (!moment.mine || got);

  const choose = async (status: Status) => {
    try {
      await api.setStatus(moment.id, status);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  };

  const board = (moment.photo || moment.board) && (
    <div className="mt-8">
      <Board moment={moment} />
    </div>
  );

  return (
    <Page back={back}>
      <Coach step={3}>
        {!moment.mine
          ? "You understood this one. Explain it, and everyone who was lost here gets it."
          : got
            ? "Nice. It's off your exam list. Open Exam list to see what's left."
            : "Read what a classmate wrote, then tell the app if you got it."}
      </Coach>
      <p className="text-ink-soft">
        {clock(moment.at)}, {crowd(moment.count, moment.mine)}
      </p>
      <h1 className="mt-2 text-[clamp(1.75rem,7.4vw,2.6rem)] leading-[1.12] font-extrabold tracking-[-0.025em]">
        {moment.words ? (
          <span className={moment.mine && !got ? "marked" : ""}>{moment.words}</span>
        ) : (
          `What happened at ${clock(moment.at)}?`
        )}
      </h1>

      {moment.mine && !moment.words && <WordsForm momentId={moment.id} />}

      {/* Once there is an explanation, it matters more than the board. */}
      {!explained && board}

      {explained && (
        <section className="mt-8">
          <h2 className="text-xl font-bold">
            {moment.explanations.length === 1 ? "The explanation" : `${moment.explanations.length} explanations`}
          </h2>
          <ul className="mt-3 space-y-4">
            {moment.explanations.map((e) => (
              <ExplanationItem key={e.id} item={e} />
            ))}
          </ul>
        </section>
      )}

      {!explained && moment.mine && (
        <p className="mt-8 text-lg">
          <strong>No explanation yet.</strong> When a classmate writes one, it shows up right here.
        </p>
      )}

      {moment.mine && (
        <fieldset className="mt-9">
          <legend className="text-xl font-bold">Do you get it now?</legend>
          <div className="mt-3 grid grid-cols-2 gap-3">
            {(["got-it", "lost"] as const).map((status) => {
              const on = moment.status === status;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={on}
                  onClick={() => choose(status)}
                  className={`flex min-h-14 items-center justify-center gap-2 rounded-lg border-2 text-lg font-bold ${
                    on
                      ? status === "lost"
                        ? "border-ink bg-marker"
                        : "border-ink bg-ink text-paper"
                      : "border-line hover:border-ink"
                  }`}
                >
                  {on && status === "got-it" && <Check aria-hidden className="size-5" strokeWidth={3} />}
                  {status === "got-it" ? "Got it" : "Not yet"}
                </button>
              );
            })}
          </div>
          <p role="status" className="mt-3 text-ink-soft">
            {failed ? "Not saved. Check your connection." : got ? "Off your exam list." : "It stays on your exam list."}{" "}
            <Link href={`${base}/exam`} className="font-semibold text-ink underline underline-offset-4">
              See what&rsquo;s left
            </Link>
          </p>
        </fieldset>
      )}

      {explained && board}

      {sent && (
        <p role="status" className="rise mt-9 rounded-xl bg-desk p-5 text-lg">
          <strong>Sent.</strong>{" "}
          {waiting === 1 ? "The person who was" : `All ${waiting} people who were`} lost here can read it now.
        </p>
      )}

      {canExplain && (
        <section className="mt-9">
          {writing ? (
            <Composer
              momentId={moment.id}
              waiting={waiting}
              onCancel={() => setWriting(false)}
              onSent={() => {
                setSent(true);
                setWriting(false);
              }}
            />
          ) : (
            <>
              <button
                type="button"
                onClick={() => setWriting(true)}
                className={`min-h-14 w-full rounded-lg px-5 text-lg font-bold ${
                  moment.mine ? "border-2 border-line hover:border-ink" : "bg-marker hover:brightness-95"
                }`}
              >
                {explained ? "Add your own explanation" : "I can explain this"}
              </button>
              <p className="mt-3 text-ink-soft">
                {explained
                  ? "Another way to say it can help someone who still doesn't get it."
                  : `${waiting === 1 ? "1 person is" : `${waiting} people are`} waiting for this. A minute is enough.`}
              </p>
            </>
          )}
        </section>
      )}
    </Page>
  );
}
