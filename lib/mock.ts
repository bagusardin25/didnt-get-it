import { newId } from "./id";
import { Listeners } from "./listeners";
import type { ClassApi, ClockMinutes, DayView, Explanation, Lecture, Moment, Question } from "./types";

/** Taps within this many minutes of a moment join it. */
const JOIN_WINDOW = 1.5;
const STORAGE_KEY = "didnt-get-it:demo:v6";

const at = (h: number, m: number): ClockMinutes => h * 60 + m;

/** The demo class is always two minutes into the hard part. */
export const DEMO_NOW = at(10, 42) + 0.05;
export const DEMO_NAME = "Economics 101";
const PEOPLE = 48;

type DemoDay = "today" | "week-7";
type DemoMoment = Omit<Moment, "open"> & { day: DemoDay };

const LECTURES: Record<DemoDay, Lecture> = {
  today: {
    title: "Inflation",
    label: "Economics 101, week 9",
    heading: "Week 9: Inflation",
    start: at(10, 0),
    end: at(11, 15),
  },
  "week-7": {
    title: "Supply and demand",
    label: "Economics 101, week 7",
    heading: "Week 7: Supply and demand",
    start: at(10, 0),
    end: at(11, 15),
  },
};
const DAYS: Record<DemoDay, string> = { today: "Today", "week-7": "Week 7" };

const simulated = (id: string, helped: number, text: string): Explanation => ({
  id,
  text,
  mine: false,
  helped,
  helpedMe: false,
  simulated: true,
});
const asked = (id: string, text: string): Question => ({ id, text, mine: false });

const SEED: DemoMoment[] = [
  {
    id: "m-1012",
    day: "today",
    at: at(10, 12),
    count: 5,
    got: 4,
    mine: false,
    status: "lost",
    taps: [],
    questions: [asked("q-1", "Why did everything get expensive at the same time?")],
    board: "fuel",
    photos: [],
    explanations: [
      simulated(
        "e-1",
        4,
        "Almost everything travels by truck. When fuel gets expensive, every shop pays more for delivery, so they all raise prices around the same time.",
      ),
    ],
  },
  {
    id: "m-1042",
    day: "today",
    at: at(10, 42),
    count: 11,
    got: 8,
    mine: false,
    status: "lost",
    taps: [],
    questions: [
      asked("q-2", "Why can't a poor country just print more money?"),
      asked("q-3", "Where does new money even come from?"),
    ],
    board: "island",
    photos: [],
    explanations: [
      simulated(
        "e-2",
        8,
        "Picture an island with 10 loaves of bread and $10. Each loaf costs $1. Print $10 more and there are still only 10 loaves, so now each one costs $2. Nobody got richer.",
      ),
    ],
  },
  {
    id: "m-1103",
    day: "today",
    at: at(11, 3),
    count: 7,
    got: 0,
    mine: false,
    status: "lost",
    taps: [],
    questions: [asked("q-4", "Isn't a deficit the same thing as debt?")],
    board: "debt",
    photos: [],
    explanations: [],
  },
  {
    id: "m-w7",
    day: "week-7",
    at: at(10, 27),
    count: 8,
    got: 6,
    mine: true,
    status: "lost",
    taps: ["seed-w7"],
    questions: [asked("q-5", "Why does a shortage push the price up?")],
    board: "shortage",
    photos: [],
    explanations: [
      simulated(
        "e-3",
        6,
        "Ten people want it but only five can have it. Whoever offers more gets it, so the price climbs until only five people still want it.",
      ),
    ],
  },
  {
    id: "m-w7b",
    day: "week-7",
    at: at(10, 58),
    count: 4,
    got: 0,
    mine: false,
    status: "lost",
    taps: [],
    questions: [asked("q-6", "Why does a price floor below the market price do nothing?")],
    board: "floor",
    photos: [],
    explanations: [],
  },
];

type State = {
  moments: DemoMoment[];
  /** Moments of classmates that I joined, so leaving them doesn't delete them. */
  joined: string[];
  /** Thanks I have already seen, per moment. */
  thanksSeen: Record<string, number>;
};

const seed = (): State => ({ moments: structuredClone(SEED), joined: [], thanksSeen: {} });

let state: State | null = null;
const listeners = new Listeners();

function read(): State {
  if (state) return state;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    state = saved ? (JSON.parse(saved) as State) : seed();
  } catch {
    state = seed();
  }
  return state;
}

function write(next: State) {
  state = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Storage is full or blocked. The demo still works until the page closes.
  }
  return listeners.tell();
}

const patch = (match: (m: DemoMoment) => boolean, change: (m: DemoMoment) => Partial<Moment>) => {
  const s = read();
  return write({ ...s, moments: s.moments.map((m) => (match(m) ? { ...m, ...change(m) } : m)) });
};

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const thanksFor = (m: DemoMoment) => m.explanations.reduce((n, e) => n + (e.mine ? e.helped : 0), 0);
const isFresh = (m: DemoMoment) =>
  Boolean(m.fresh && m.mine && m.status === "lost") || thanksFor(m) > (read().thanksSeen[m.id] ?? 0);
/** In the demo only you ask again, so a follow-up stays open until you get it. */
const isOpen = (m: DemoMoment) => m.explanations.length === 0 || m.questions.some((q) => q.followUp);
const shown = (m: DemoMoment): Moment => ({ ...m, when: DAYS[m.day], open: isOpen(m), fresh: isFresh(m) });
const isWaiting = (m: DemoMoment) => !m.mine && isOpen(m);

const dayView = (day: DemoDay): DayView => ({
  lecture: LECTURES[day],
  moments: read()
    .moments.filter((m) => m.day === day)
    .sort((a, b) => a.at - b.at)
    .map(shown),
});

/** Changes when the demo restarts, so classmates from before it stop reacting. */
let run = 0;

export function resetDemo() {
  run++;
  write(seed());
}

/** Simulated classmates read a new explanation, and all but one or two get it. */
function react(momentId: string, explanationId: string) {
  const began = run;
  const moment = read().moments.find((m) => m.id === momentId);
  if (!moment) return;
  const waiting = moment.count - moment.got - (moment.mine && moment.status === "lost" ? 1 : 0);
  if (waiting < 1) return;
  const convinced = Math.max(1, waiting - (waiting > 5 ? 2 : waiting > 2 ? 1 : 0));
  for (let i = 0; i < convinced; i++) {
    setTimeout(
      () => {
        if (began !== run) return;
        patch(
          (m) => m.id === momentId && m.explanations.some((e) => e.id === explanationId),
          (m) => ({
            got: Math.min(m.count, m.got + 1),
            explanations: m.explanations.map((e) => (e.id === explanationId ? { ...e, helped: e.helped + 1 } : e)),
          }),
        );
      },
      2200 + i * 850,
    );
  }
}

/** Marks me as lost at a moment classmates already made. */
const include = (s: State, moment: DemoMoment, taps: string[]): State => ({
  ...s,
  joined: moment.mine ? s.joined : [...s.joined, moment.id],
  moments: s.moments.map((m) =>
    m === moment
      ? {
          ...m,
          mine: true,
          status: "lost",
          fresh: m.explanations.length > 0,
          count: m.mine ? m.count : m.count + 1,
          got: m.mine && m.status === "got-it" ? m.got - 1 : m.got,
          taps: [...m.taps, ...taps],
        }
      : m,
  ),
});

export const mockApi: ClassApi = {
  async today() {
    await wait();
    return { ...dayView("today"), people: PEOPLE };
  },

  async after(day) {
    await wait();
    const shownDay: DemoDay = day === "week-7" ? "week-7" : "today";
    const { moments } = read();
    return {
      day: shownDay,
      lectures: [dayView(shownDay)],
      days: (["today", "week-7"] as const).map((d) => ({
        day: d,
        label: DAYS[d],
        count: moments.filter((m) => m.day === d).length,
      })),
      waiting: moments.filter(isWaiting).sort((a, b) => b.count - a.count).map(shown),
      helped: moments.reduce((n, m) => n + thanksFor(m), 0),
      people: PEOPLE,
    };
  },

  async exam() {
    await wait();
    const { moments } = read();
    return {
      lost: (["today", "week-7"] as const)
        .map(dayView)
        .map((d) => ({ ...d, moments: d.moments.filter((m) => m.mine && m.status === "lost") }))
        .filter((d) => d.moments.length > 0),
      done: moments.filter((m) => m.mine && m.status === "got-it").map(shown),
      hardest: moments.filter((m) => !m.mine && m.count > 1).sort((a, b) => b.count - a.count).map(shown),
    };
  },

  async news() {
    const { moments, thanksSeen } = read();
    return {
      explained: moments.filter((m) => m.fresh && m.mine && m.status === "lost").length,
      thanks: moments.reduce((n, m) => n + Math.max(0, thanksFor(m) - (thanksSeen[m.id] ?? 0)), 0),
      waiting: moments.filter(isWaiting).length,
    };
  },

  async tap(when) {
    const s = read();
    const tapId = newId();
    const near = s.moments
      .filter((m) => m.day === "today" && Math.abs(m.at - when) <= JOIN_WINDOW)
      .sort((a, b) => Math.abs(a.at - when) - Math.abs(b.at - when))[0];
    if (near) write(include(s, near, [tapId]));
    else {
      const moment: DemoMoment = {
        id: `m-${tapId}`,
        day: "today",
        at: when,
        count: 1,
        got: 0,
        mine: true,
        status: "lost",
        taps: [tapId],
        questions: [],
        photos: [],
        explanations: [],
      };
      write({ ...s, moments: [...s.moments, moment] });
    }
    return { tapId, at: when };
  },

  async addPhoto(moment, photo) {
    await wait(500);
    await patch(
      (m) => m.id === moment.id,
      (m) => ({ photos: [photo, ...m.photos.filter((p) => p !== m.myPhoto)], myPhoto: photo }),
    );
  },

  async join(momentId) {
    const s = read();
    const moment = s.moments.find((m) => m.id === momentId);
    if (moment && !moment.mine) await write(include(s, moment, []));
  },

  async undo(moment) {
    const s = read();
    await write({
      ...s,
      joined: s.joined.filter((id) => id !== moment.id),
      moments: s.joined.includes(moment.id)
        ? s.moments.map((m) =>
            m.id === moment.id
              ? {
                  ...m,
                  mine: false,
                  count: m.count - 1,
                  got: m.status === "got-it" ? m.got - 1 : m.got,
                  status: "lost",
                  taps: [],
                  photos: m.photos.filter((p) => p !== m.myPhoto),
                  myPhoto: undefined,
                  questions: m.questions.filter((q) => !q.mine),
                  explanations: m.explanations.map((e) =>
                    e.helpedMe ? { ...e, helpedMe: false, helped: e.helped - 1 } : e,
                  ),
                }
              : m,
          )
        : s.moments.filter((m) => m.id !== moment.id || m.count > 1),
    });
  },

  async getMoment(id) {
    await wait(120);
    const moment = read().moments.find((m) => m.id === id);
    return moment ? shown(moment) : null;
  },

  async ask(momentId, words, followUp = false) {
    const same = (q: Question) => q.mine && Boolean(q.followUp) === followUp;
    await patch(
      (m) => m.id === momentId,
      (m) => ({
        questions: m.questions.some(same)
          ? m.questions.map((q) => (same(q) ? { ...q, text: words.trim() } : q))
          : [...m.questions, { id: newId(), text: words.trim(), mine: true, followUp }],
      }),
    );
  },

  async explain(momentId, input) {
    await wait(450);
    const explanation: Explanation = { id: newId(), ...input, mine: true, helped: 0, helpedMe: false };
    await patch((m) => m.id === momentId, (m) => ({ explanations: [...m.explanations, explanation] }));
    react(momentId, explanation.id);
  },

  async removeExplanation(explanationId) {
    await patch(
      (m) => m.explanations.some((e) => e.id === explanationId),
      (m) => ({ explanations: m.explanations.filter((e) => e.id !== explanationId) }),
    );
  },

  async setStatus(momentId, status, helpedBy) {
    await patch(
      (m) => m.id === momentId,
      (m) => ({
        status,
        questions: status === "got-it" ? m.questions.filter((q) => !(q.mine && q.followUp)) : m.questions,
        got: m.got + Number(status === "got-it") - Number(m.status === "got-it"),
        explanations: m.explanations.map((e) => {
          const did = status === "got-it" && e.id === helpedBy;
          return { ...e, helpedMe: did, helped: e.helped + Number(did) - Number(e.helpedMe) };
        }),
      }),
    );
  },

  async seen(momentId) {
    const s = read();
    const moment = s.moments.find((m) => m.id === momentId);
    if (!moment) return;
    await write({
      ...s,
      thanksSeen: { ...s.thanksSeen, [momentId]: thanksFor(moment) },
      moments: s.moments.map((m) => (m === moment ? { ...m, fresh: false } : m)),
    });
  },

  async report(explanationId) {
    await patch(
      (m) => m.explanations.some((e) => e.id === explanationId),
      (m) => ({ explanations: m.explanations.filter((e) => e.id !== explanationId) }),
    );
  },

  async reportQuestion(questionId) {
    await patch(
      (m) => m.questions.some((q) => q.id === questionId),
      (m) => ({ questions: m.questions.filter((q) => q.id !== questionId) }),
    );
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
