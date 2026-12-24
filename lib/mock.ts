import { newId } from "./id";
import type { ClassApi, ClockMinutes, DayView, Explanation, Lecture, Moment } from "./types";

/** Taps within this many minutes of a moment join it. */
const JOIN_WINDOW = 1.5;
const STORAGE_KEY = "didnt-get-it:demo:v4";

const at = (h: number, m: number): ClockMinutes => h * 60 + m;

/** The demo class is always two minutes into the hard part. */
export const DEMO_NOW = at(10, 42) + 0.05;

type DemoDay = "today" | "week-7";
type DemoMoment = Moment & { day: DemoDay };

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

const simulated = (id: string, text: string): Explanation => ({ id, text, mine: false, simulated: true });

const SEED: DemoMoment[] = [
  {
    id: "m-1012",
    day: "today",
    at: at(10, 12),
    count: 5,
    mine: false,
    status: "lost",
    taps: [],
    words: "Why did everything get expensive at the same time?",
    board: "fuel",
    explanations: [
      simulated(
        "e-1",
        "Almost everything travels by truck. When fuel gets expensive, every shop pays more for delivery, so they all raise prices around the same time.",
      ),
    ],
  },
  {
    id: "m-1042",
    day: "today",
    at: at(10, 42),
    count: 11,
    mine: false,
    status: "lost",
    taps: [],
    words: "Why can't a poor country just print more money?",
    board: "island",
    explanations: [
      simulated(
        "e-2",
        "Picture an island with 10 loaves of bread and $10. Each loaf costs $1. Print $10 more and there are still only 10 loaves, so now each one costs $2. Nobody got richer.",
      ),
    ],
  },
  {
    id: "m-1103",
    day: "today",
    at: at(11, 3),
    count: 3,
    mine: false,
    status: "lost",
    taps: [],
    words: "Isn't a deficit the same thing as debt?",
    board: "debt",
    explanations: [],
  },
  {
    id: "m-w7",
    day: "week-7",
    at: at(10, 27),
    count: 8,
    mine: true,
    status: "lost",
    taps: ["seed-w7"],
    words: "Why does a shortage push the price up?",
    board: "shortage",
    explanations: [
      simulated(
        "e-3",
        "Ten people want it but only five can have it. Whoever offers more gets it, so the price climbs until only five people still want it.",
      ),
    ],
  },
];

type State = { moments: DemoMoment[]; joined: string[] };

const seed = (): State => ({ moments: structuredClone(SEED), joined: [] });

let state: State | null = null;
const listeners = new Set<() => void>();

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
  listeners.forEach((l) => l());
}

const patch = (match: (m: DemoMoment) => boolean, change: (m: DemoMoment) => Partial<Moment>) => {
  const s = read();
  write({ ...s, moments: s.moments.map((m) => (match(m) ? { ...m, ...change(m) } : m)) });
};

const wait = (ms = 220) => new Promise((r) => setTimeout(r, ms));

const dayView = (day: DemoDay): DayView => ({
  lecture: LECTURES[day],
  moments: read()
    .moments.filter((m) => m.day === day)
    .sort((a, b) => a.at - b.at),
});

export function resetDemo() {
  write(seed());
}

export const mockApi: ClassApi = {
  async today() {
    await wait();
    return dayView("today");
  },

  async latest() {
    await wait();
    return [dayView("today")];
  },

  async tap(when) {
    const s = read();
    const tapId = newId();
    const near = s.moments
      .filter((m) => m.day === "today" && Math.abs(m.at - when) <= JOIN_WINDOW)
      .sort((a, b) => Math.abs(a.at - when) - Math.abs(b.at - when))[0];
    if (near) {
      write({
        moments: s.moments.map((m) =>
          m === near
            ? { ...m, mine: true, status: "lost", count: m.mine ? m.count : m.count + 1, taps: [...m.taps, tapId] }
            : m,
        ),
        joined: near.mine ? s.joined : [...s.joined, near.id],
      });
    } else {
      const moment: DemoMoment = {
        id: `m-${tapId}`,
        day: "today",
        at: when,
        count: 1,
        mine: true,
        status: "lost",
        taps: [tapId],
        explanations: [],
      };
      write({ ...s, moments: [...s.moments, moment] });
    }
    return { tapId, at: when };
  },

  async addPhoto(moment, photo) {
    await wait(500);
    patch((m) => m.id === moment.id, () => ({ photo }));
  },

  async undo(moment) {
    const s = read();
    write({
      joined: s.joined.filter((id) => id !== moment.id),
      moments: s.joined.includes(moment.id)
        ? s.moments.map((m) => (m.id === moment.id ? { ...m, mine: false, count: m.count - 1, taps: [], photo: undefined } : m))
        : s.moments.filter((m) => m.id !== moment.id || m.count > 1),
    });
  },

  async getMoment(id) {
    await wait(120);
    return read().moments.find((m) => m.id === id) ?? null;
  },

  async setWords(momentId, words) {
    patch((m) => m.id === momentId, () => ({ words }));
  },

  async explain(momentId, input) {
    await wait(450);
    const explanation: Explanation = { id: newId(), ...input, mine: true };
    patch((m) => m.id === momentId, (m) => ({ explanations: [...m.explanations, explanation] }));
  },

  async setStatus(momentId, status) {
    patch((m) => m.id === momentId, () => ({ status }));
  },

  async report(explanationId) {
    patch(
      (m) => m.explanations.some((e) => e.id === explanationId),
      (m) => ({ explanations: m.explanations.filter((e) => e.id !== explanationId) }),
    );
  },

  async stillLost() {
    await wait();
    return (["today", "week-7"] as const)
      .map(dayView)
      .map((d) => ({ ...d, moments: d.moments.filter((m) => m.mine && m.status === "lost") }))
      .filter((d) => d.moments.length > 0);
  },

  subscribe(listener) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
