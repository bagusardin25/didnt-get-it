"use client";

/* eslint-disable @next/next/no-img-element */
import { Check, Flag, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { useClass, useClassName, useQuery } from "@/lib/class";
import { clock, crowd, firstQuestion, people, stillLost } from "@/lib/format";
import type { Explanation, Moment, Question, Status } from "@/lib/types";
import { Board } from "./board";
import { Coach } from "./coach";
import { Composer } from "./composer";
import { HelpNext } from "./help-next";
import { Notify } from "./notify";
import { LoadError, Loading, Page } from "./page";
import { Share } from "./share";
import { Tally } from "./tally";
import { Enlarge } from "./viewer";
import { VoicePlayer } from "./voice-player";
import { WordsForm } from "./words-form";

const small = "flex min-h-11 items-center gap-1.5 rounded-lg px-2 text-sm font-semibold text-ink-soft transition-colors hover:bg-paper/70 hover:text-ink";
const plain = "min-h-14 w-full rounded-xl border border-line bg-paper px-5 text-lg font-bold transition-colors hover:border-ink/50 hover:bg-desk/50";
const strong = "min-h-14 w-full rounded-xl bg-marker px-5 text-lg font-bold text-ink shadow-[0_6px_18px_-8px_rgba(22,33,28,0.22)] transition-all hover:brightness-95 active:scale-[0.99]";

type SureProps = {
  children: React.ReactNode;
  /** For a button that only shows an icon. */
  name?: string;
  yes: string;
  onYes: () => Promise<void>;
};

/** Asks once more, because a thumb easily hits the wrong button and neither of these can be taken back. */
function Sure({ children, name, yes, onYes }: SureProps) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <button type="button" aria-label={name} title={name && "Report"} onClick={() => setAsking(true)} className={`${small} shrink-0`}>
        {children}
      </button>
    );
  }
  return (
    <span className="rise flex flex-wrap items-center justify-end">
      <button type="button" onClick={() => void onYes().catch(() => setAsking(false))} className={`${small} text-alert!`}>
        {yes}
      </button>
      <button type="button" autoFocus onClick={() => setAsking(false)} className={small}>
        Keep it
      </button>
    </span>
  );
}

function ExplanationItem({ item, onGot }: { item: Explanation; onGot?: () => void }) {
  const { api } = useClass();
  return (
    <li className="rounded-2xl border border-line/80 bg-desk/75 p-5 shadow-[0_2px_8px_-4px_rgba(22,33,28,0.05)]">
      {item.text && <p className="text-xl leading-relaxed break-words whitespace-pre-line">{item.text}</p>}
      {item.photo && (
        <Enlarge pictures={[{ src: item.photo, alt: "Photo with this explanation" }]} className="mt-3 w-fit rounded-lg">
          <img src={item.photo} alt="Photo with this explanation" className="max-h-96" />
        </Enlarge>
      )}
      {item.voice && <VoicePlayer src={item.voice} durationHint={item.voiceSeconds} className="mt-3" />}
      <div className="mt-3 flex min-h-11 items-center justify-between gap-x-3 text-ink-soft">
        <p>
          <span className="block">{item.mine ? "From you" : item.simulated ? "From a classmate (simulated)" : "From a classmate"}</span>
          {item.helped > 0 && <strong className="block font-bold text-ink">Helped {people(item.helped)}</strong>}
        </p>
        {item.mine ? (
          <Sure yes="Delete for everyone" onYes={() => api.removeExplanation(item.id)}>
            <Trash2 aria-hidden className="size-4" />
            Delete
          </Sure>
        ) : (
          !item.simulated && (
            <Sure yes="Report and hide" onYes={() => api.report(item.id)}>
              <Flag aria-hidden className="size-4" />
              Report
            </Sure>
          )
        )}
      </div>
      {onGot && (
        <button type="button" onClick={onGot} className={`${strong} mt-3`}>
          That helped, I get it
        </button>
      )}
      {item.helpedMe && (
        <p className="mt-2 flex items-center gap-2 font-bold">
          <Check aria-hidden className="size-5" strokeWidth={3} />
          This one helped you
        </p>
      )}
    </li>
  );
}

function ReportQuestion({ question }: { question: Question }) {
  const { api } = useClass();
  return (
    <Sure name={`Report "${question.text}"`} yes="Report and hide" onYes={() => api.reportQuestion(question.id)}>
      <Flag aria-hidden className="size-4" />
    </Sure>
  );
}

/** More questions from the same minute, or what an explanation left out. */
function Questions({ title, questions, onEdit }: { title: string; questions: Question[]; onEdit?: () => void }) {
  const { demo } = useClass();
  if (!questions.length) return null;
  return (
    <section className="mt-6">
      <h2 className="font-bold">{title}</h2>
      <ul>
        {questions.map((q) => (
          <li key={q.id} className="flex min-h-12 flex-wrap items-center justify-end gap-x-3 border-b border-line last:border-0">
            <span className="min-w-0 flex-[1_1_12rem] py-1.5 text-lg leading-snug break-words">{q.text}</span>
            {q.mine ? (
              <button type="button" onClick={onEdit} className={`${small} shrink-0`}>
                <Pencil aria-hidden className="size-4" />
                Edit
              </button>
            ) : (
              !demo && <ReportQuestion question={q} />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

function tallyLine(moment: Moment, explained: boolean): string {
  if (moment.got === moment.count) return moment.count === 1 ? "You get it now." : `All ${moment.count} get it now.`;
  if (moment.got > 0) return `${moment.got} of ${moment.count} get it now.`;
  if (explained) return "Explained. Nobody has said “I get it” yet.";
  return moment.count === 1 ? "Nobody has explained it yet." : "One stroke per person. Nobody has explained it yet.";
}

export function OneMoment({ id }: { id: string }) {
  const { api, base, demo } = useClass();
  const className = useClassName();
  const back = { href: `${base}/after`, label: "After class" };
  const { data: moment, problem, reload } = useQuery((a) => a.getMoment(id), id);
  const [writing, setWriting] = useState(false);
  const [asking, setAsking] = useState<"first" | "follow-up" | null>(null);
  const [sent, setSent] = useState(0);
  const [failed, setFailed] = useState("");
  const result = useRef<HTMLParagraphElement>(null);

  const fresh = moment?.fresh ?? false;
  useEffect(() => {
    if (fresh && document.visibilityState === "visible") void api.seen(id).catch(() => {});
  }, [api, id, fresh, moment]);

  useEffect(() => {
    if (sent) result.current?.focus();
  }, [sent]);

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

  const first = firstQuestion(moment);
  const title = first?.text;
  const rest = moment.questions.filter((q) => !q.followUp && q !== first);
  const followUps = moment.questions.filter((q) => q.followUp);
  const myFollowUp = followUps.find((q) => q.mine)?.text;
  const explained = moment.explanations.length > 0;
  const mine = moment.explanations.filter((e) => e.mine);
  const helped = mine.reduce((n, e) => n + e.helped, 0);
  const got = moment.mine && moment.status === "got-it";
  const lost = moment.mine && !got;
  const waiting = stillLost(moment);
  const path = `${base}/m/${moment.id}`;

  const attempt = async (run: () => Promise<void>, why: string) => {
    try {
      await run();
      setFailed("");
    } catch {
      setFailed(why);
    }
  };
  const choose = (status: Status, helpedBy?: string) =>
    attempt(() => api.setStatus(moment.id, status, helpedBy), "Not saved. Check your connection and try again.");

  const also = <Questions title="Also asked here" questions={rest} />;
  const quoted = title ? `: “${title}”` : ` at ${clock(moment.at)}`;

  return (
    <Page back={back}>
      <OnePath moment={moment} base={base} />

      <div className="flex min-h-11 flex-wrap items-center justify-end gap-x-3">
        <p className="min-w-0 flex-[1_1_12rem] text-ink-soft">
          {moment.when && !demo ? `${moment.when}, ` : ""}
          {clock(moment.at)}, {crowd(moment.count, moment.mine)}
        </p>
        {first?.mine && asking !== "first" && (
          <button type="button" onClick={() => setAsking("first")} className={`${small} -mr-2 shrink-0`}>
            <Pencil aria-hidden className="size-4" />
            Edit
          </button>
        )}
        {first && !first.mine && !demo && <ReportQuestion question={first} />}
      </div>
      <h1 className="text-[clamp(1.75rem,7.4vw,2.6rem)] leading-[1.12] font-extrabold tracking-[-0.025em] break-words">
        {title ? <span className={lost && !explained ? "marked" : ""}>{title}</span> : `What happened at ${clock(moment.at)}?`}
      </h1>

      <div className="mt-5">
        <Tally count={moment.count} got={moment.got} />
        {mine.length === 0 ? (
          <p role="status" className="mt-2 font-semibold">
            {tallyLine(moment, explained)}
          </p>
        ) : (
          <>
            <p ref={result} tabIndex={-1} role="status" className="mt-3 text-xl leading-snug font-bold outline-none!">
              {helped > 0 ? (
                <>
                  <span className="marked">{people(helped)}</span> got it because of you.
                </>
              ) : waiting > 0 ? (
                `Sent to ${people(waiting)} who got lost here.`
              ) : (
                "Sent. It's here for anyone who needs it."
              )}
            </p>
            <p className="mt-1 text-ink-soft">
              {demo
                ? "Simulated classmates are reading it now."
                : helped > 0
                  ? "They tapped “That helped”. Nobody knows it was you."
                  : "A stroke turns yellow each time it helps someone."}
            </p>
            <Notify why="Tell me when it helps" />
          </>
        )}
      </div>

      {!explained && also}

      {moment.mine && (asking === "first" || !title) && (
        // Once I start writing, a classmate's question that comes in must not close the form.
        <div className="mt-6" onFocus={() => setAsking("first")}>
          <WordsForm
            momentId={moment.id}
            before={first?.mine ? first.text : undefined}
            onDone={() => setAsking(null)}
            onCancel={title ? () => setAsking(null) : undefined}
          />
        </div>
      )}

      {lost && !explained && first && !first.mine && asking !== "first" && (
        <div className="mt-6">
          <button type="button" onClick={() => setAsking("first")} className={plain}>
            Add what lost you
          </button>
          <p className="mt-2 text-ink-soft">Was it something else? Whoever explains sees every question from this minute.</p>
        </div>
      )}

      {/* People read the explanation with the board next to it. */}
      <Board moment={moment} small={explained} />

      {explained && (
        <section className="mt-6">
          <h2 className="text-xl font-bold">
            {moment.explanations.length === 1 ? "The explanation" : `${moment.explanations.length} explanations`}
          </h2>
          <ul className="mt-3 space-y-4">
            {moment.explanations.map((e) => (
              <ExplanationItem key={e.id} item={e} onGot={lost && !e.mine ? () => choose("got-it", e.id) : undefined} />
            ))}
          </ul>
        </section>
      )}

      {explained && (
        <>
          <Questions title="Still unclear" questions={followUps} onEdit={() => setAsking("follow-up")} />
          {also}
        </>
      )}

      {failed && (
        <p role="alert" className="mt-4 font-semibold text-alert">
          {failed}
        </p>
      )}

      {lost && !explained && (
        <section className="mt-8 space-y-3">
          <Share
            strong={!!title}
            label="Ask in the class chat"
            path={path}
            text={`${moment.count === 1 ? "Someone" : people(moment.count)} in ${className} got lost here${quoted}\nIf you get it, can you explain it? It takes a minute, no names.`}
          />
          <Notify why="Tell me when it's explained" />
          <button type="button" onClick={() => choose("got-it")} className={plain}>
            I get it now
          </button>
          <p className="text-ink-soft">
            Until then it stays on your{" "}
            <Link href={`${base}/exam`} className="font-semibold text-ink underline underline-offset-4">
              exam list
            </Link>
            .
          </p>
        </section>
      )}

      {lost && explained && (
        <section className="mt-8">
          <h2 className="text-lg font-bold">Still lost?</h2>
          <p className="mt-1 text-ink-soft">
            It stays on your{" "}
            <Link href={`${base}/exam`} className="font-semibold text-ink underline underline-offset-4">
              exam list
            </Link>
            . {myFollowUp ? "Your question is back on the list of spots to explain." : "Say what's missing and someone can explain the rest."}
          </p>
          <div className="mt-3">
            {asking === "follow-up" ? (
              <WordsForm
                momentId={moment.id}
                followUp
                before={myFollowUp}
                label="What is still unclear?"
                hint="It goes back on the list of spots to explain."
                onDone={() => setAsking(null)}
                onCancel={() => setAsking(null)}
              />
            ) : (
              !myFollowUp && (
                <button type="button" onClick={() => setAsking("follow-up")} className={plain}>
                  Say what&rsquo;s still unclear
                </button>
              )
            )}
          </div>
        </section>
      )}

      {got && (
        <section className="mt-8">
          <p role="status" className="flex flex-wrap items-center gap-x-2 text-lg">
            <Check aria-hidden className="size-6" strokeWidth={3} />
            <strong>You get it.</strong> It&rsquo;s off your exam list.
            <button
              type="button"
              onClick={() => choose("lost")}
              className="min-h-11 rounded px-1 font-semibold underline underline-offset-4"
            >
              Put it back
            </button>
          </p>
        </section>
      )}

      {!moment.mine && !mine.length && !writing && (
        <section className="mt-8 space-y-3">
          <button type="button" onClick={() => setWriting(true)} className={moment.open ? strong : plain}>
            {!explained ? "I can explain this" : moment.open ? "I can explain the rest" : "Explain it another way"}
          </button>
          <button
            type="button"
            onClick={() => attempt(() => api.join(moment.id), "Not saved. Check your connection and try again.")}
            className={plain}
          >
            I didn&rsquo;t get this either
          </button>
          <p className="text-ink-soft">
            {!moment.open
              ? "Say you didn't get it either and it goes on your exam list."
              : `${waiting === 1 ? "1 person is" : `${waiting} people are`} waiting. One minute is enough, and nobody sees names.`}
          </p>
        </section>
      )}

      {writing && (
        <div className="mt-8">
          <Composer
            momentId={moment.id}
            waiting={waiting}
            onCancel={() => setWriting(false)}
            onSent={() => {
              setSent((n) => n + 1);
              setWriting(false);
            }}
          />
        </div>
      )}

      {(got || mine.length > 0) && !writing && <HelpNext except={moment.id} thanks={got} />}

      {(got || mine.length > 0) && !writing && waiting > 0 && (
        <button type="button" onClick={() => setWriting(true)} className={`${plain} mt-4`}>
          {mine.length ? "Explain it another way" : "Explain it in your own words"}
        </button>
      )}

      {explained && !lost && (
        <div className="mt-8">
          <Share
            label="Post this to the class chat"
            path={path}
            text={`Lost in ${className}${quoted}\nA classmate explained it:`}
          />
        </div>
      )}
    </Page>
  );
}

/** The demo guide on this page. */
function OnePath({ moment, base }: { moment: Moment; base: string }) {
  if (moment.explanations.some((e) => e.mine)) {
    return (
      <Coach step={4} action={{ href: `${base}/exam`, label: "Last step: the exam list" }}>
        Watch the strokes. Each yellow one is a classmate who gets it now, because of you.
      </Coach>
    );
  }
  if (!moment.mine) {
    return moment.explanations.length ? (
      <Coach step={4}>This one is explained already. Pick one that is still waiting.</Coach>
    ) : (
      <Coach step={4}>You know this one. Explain it once, and everyone who was lost here gets it.</Coach>
    );
  }
  if (moment.status === "got-it") return <Coach step={4}>Someone helped you. Now help someone back, just below.</Coach>;
  return <Coach step={3}>Read it. If it helped, say so. Whoever wrote it sees that it worked.</Coach>;
}
