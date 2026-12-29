"use client";

import { newId } from "./id";
import { Listeners } from "./listeners";
import { Outbox, type QueuedTap } from "./outbox";
import { splitLectures } from "./sessions";
import { clock } from "./format";
import type { ClassApi, ClockMinutes, DayView, Lecture, Moment, News, NewExplanation, Status } from "./types";

const POLL_MS = 4000;
const JOIN_MINUTES = 1.5;
const KEY = "didnt-get-it";

/** Fired when something stops being news, so the badge goes away at once. */
export const NEWS_SEEN = "news-seen";

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type WireMoment = Omit<Moment, "at" | "when" | "photos" | "explanations" | "pending" | "board"> & {
  day: string;
  at: string;
  /** Missing in lists that a phone saved before there could be several. */
  photos?: string[];
  explanations: Moment["explanations"];
};
type WireDay = { course: SavedClass; people?: number; day?: string; moments: WireMoment[] };
type WireAfter = WireDay & { days: { day: string; count: number }[]; waiting: WireMoment[]; helped: number };
type WireExam = { course: SavedClass; moments: WireMoment[]; done: WireMoment[]; hardest: WireMoment[] };

export interface SavedClass {
  code: string;
  name: string;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") as T | null) ?? fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Only a cache. The server still has everything.
  }
}

function device(): string {
  const key = `${KEY}:phone`;
  let id = localStorage.getItem(key);
  if (!id) {
    id = newId();
    localStorage.setItem(key, id);
  }
  return id;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  const response = await fetch(`/api${path}`, {
    method,
    headers: { "x-device": device(), ...(body ? { "content-type": "application/json" } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(15_000),
  });
  const data = (await response.json().catch(() => ({}))) as T & { error?: string };
  if (!response.ok) throw new HttpError(response.status, data.error ?? "Something went wrong");
  return data;
}

/** Reads from the server, or shows what this phone saw last when there is no signal. */
async function remembered<T>(path: string): Promise<T> {
  const key = `${KEY}:seen:${path}`;
  try {
    const fresh = await call<T>("GET", path);
    writeJson(key, fresh);
    return fresh;
  } catch (error) {
    if (error instanceof HttpError && error.status < 500) throw error;
    const seen = readJson<T | null>(key, null);
    if (seen) return seen;
    throw error;
  }
}

/* ---------- Classes saved on this phone ---------- */

const CLASSES = `${KEY}:classes`;
const classListeners = new Set<() => void>();
let classesText = "";
let classesValue: SavedClass[] = [];
const NO_CLASSES: SavedClass[] = [];

export const savedClasses = {
  get(): SavedClass[] {
    const text = localStorage.getItem(CLASSES) ?? "[]";
    if (text !== classesText) {
      classesText = text;
      classesValue = readJson(CLASSES, NO_CLASSES);
    }
    return classesValue;
  },
  getOnServer: () => NO_CLASSES,
  remember(course: SavedClass) {
    const list = savedClasses.get();
    if (list[0]?.code === course.code && list[0].name === course.name) return;
    writeJson(CLASSES, [course, ...list.filter((c) => c.code !== course.code)].slice(0, 12));
    classListeners.forEach((l) => l());
  },
  forget(code: string) {
    writeJson(CLASSES, savedClasses.get().filter((c) => c.code !== code));
    classListeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    classListeners.add(listener);
    return () => classListeners.delete(listener);
  },
};

/** What changed in all my classes, for the start page. */
export async function newsFor(codes: string[]): Promise<Map<string, News>> {
  if (!codes.length) return new Map();
  const { classes } = await remembered<{ classes: (News & { code: string })[] }>(`/news?classes=${codes.join(",")}`);
  return new Map(classes.map((c) => [c.code, c]));
}

/* ---------- Notifications ---------- */

export const pushServer = {
  key: async () => (await call<{ key: string }>("GET", "/push")).key,
  save: (subscription: PushSubscriptionJSON) => call("POST", "/push", subscription),
  remove: () => call("DELETE", "/push"),
};

export async function createClass(name: string): Promise<SavedClass> {
  const course = await call<SavedClass>("POST", "/classes", { name });
  savedClasses.remember(course);
  return course;
}

/* ---------- Time ---------- */

const two = (n: number) => String(n).padStart(2, "0");
const dayOf = (d: Date) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const minutesOf = (d: Date): ClockMinutes => d.getHours() * 60 + d.getMinutes() + d.getSeconds() / 60;

export const nowMinutes = () => minutesOf(new Date());

function dateAt(minutes: ClockMinutes): Date {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return new Date(d.getTime() + minutes * 60_000);
}

const prettyDay = (day: string) =>
  day === dayOf(new Date())
    ? "Today"
    : new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });

function lectureFor(name: string, day: string, moments: Moment[]): Lecture {
  const today = day === dayOf(new Date());
  const times = moments.map((m) => m.at);
  if (today) times.push(nowMinutes());
  const first = times.length ? Math.min(...times) : 9 * 60;
  const last = times.length ? Math.max(...times) : first;
  const start = Math.floor(first / 30) * 30;
  const pretty = prettyDay(day);
  return {
    title: name,
    label: pretty,
    heading: pretty,
    start,
    end: Math.max(start + 60, Math.ceil((last + 1) / 15) * 15),
  };
}

/** One view per lecture. The time joins the label only when a day has several. */
function lecturesOf(name: string, day: string, moments: Moment[]): DayView[] {
  const parts = splitLectures(moments);
  return parts.map((part) => {
    const lecture = lectureFor(name, day, part);
    const label = parts.length > 1 ? `${lecture.label}, from ${clock(part[0].at)}` : lecture.label;
    return { lecture: { ...lecture, label, heading: label }, moments: part };
  });
}

const media = (id: string) => `/api/media/${id}`;

const fromWire = (m: WireMoment): Moment => ({
  id: m.id,
  at: minutesOf(new Date(m.at)),
  when: prettyDay(m.day),
  count: m.count,
  got: m.got,
  mine: m.mine,
  status: m.status,
  questions: m.questions ?? [],
  open: m.open ?? m.explanations.length === 0,
  fresh: m.fresh,
  photos: (m.photos ?? []).map(media),
  myPhoto: m.myPhoto && media(m.myPhoto),
  taps: m.taps,
  explanations: m.explanations.map((e) => ({
    ...e,
    photo: e.photo && media(e.photo),
    voice: e.voice && media(e.voice),
  })),
});

/** Shows taps that haven't been sent yet as if they had. */
export function withPending(moments: Moment[], pending: { id: string; at: ClockMinutes; photo?: string }[]): Moment[] {
  const result = moments.map((m) => ({ ...m }));
  for (const tap of pending) {
    if (result.some((m) => m.taps.includes(tap.id))) continue;
    const near = result
      .filter((m) => Math.abs(m.at - tap.at) <= JOIN_MINUTES)
      .sort((a, b) => Math.abs(a.at - tap.at) - Math.abs(b.at - tap.at))[0];
    if (near) {
      if (!near.mine) near.count += 1;
      near.mine = true;
      near.status = "lost";
      near.taps = [...near.taps, tap.id];
      if (tap.photo) {
        near.photos = [tap.photo, ...near.photos];
        near.myPhoto = tap.photo;
      }
      near.pending = true;
    } else {
      result.push({
        id: `tap-${tap.id}`,
        at: tap.at,
        count: 1,
        got: 0,
        mine: true,
        status: "lost",
        questions: [],
        open: true,
        photos: tap.photo ? [tap.photo] : [],
        myPhoto: tap.photo,
        taps: [tap.id],
        pending: true,
        explanations: [],
      });
    }
  }
  return result.sort((a, b) => a.at - b.at);
}

/* ---------- One class ---------- */

function createLiveApi(code: string): ClassApi {
  const listeners = new Listeners();
  const changed = () => listeners.tell();
  let timer: ReturnType<typeof setInterval> | undefined;
  let outbox: Outbox | undefined;

  const box = () =>
    (outbox ??= new Outbox({
      key: `${KEY}:unsent:${code}`,
      store: localStorage,
      changed,
      takeBack: async (momentId) => {
        await call("DELETE", `/moments/${momentId}`);
      },
      async send(tap: QueuedTap) {
        try {
          const { momentId } = await call<{ momentId: string }>("POST", `/classes/${code}/taps`, tap);
          return { ok: true, momentId };
        } catch (error) {
          const refused = error instanceof HttpError && error.status < 500 && error.status !== 408 && error.status !== 429;
          return { ok: false, retry: !refused };
        }
      },
    }));

  const pendingFor = (day: string) =>
    box()
      .all()
      .filter((t) => t.day === day)
      .map((t) => ({ id: t.id, at: minutesOf(new Date(t.at)), photo: t.photo }));

  const cached = (name: string) => `${KEY}:seen:${code}:${name}`;

  /** Reads from the server, or shows what this phone saw last when there is no signal. */
  async function load<T extends { course: SavedClass }>(path: string, name: string, empty: Omit<T, "course">): Promise<T> {
    try {
      const fresh = await call<T>("GET", `/classes/${code}${path}`);
      savedClasses.remember(fresh.course);
      writeJson(cached(name), fresh);
      return fresh;
    } catch (error) {
      if (error instanceof HttpError && error.status < 500) throw error;
      const seen = readJson<T | null>(cached(name), null);
      if (seen) return seen;
      const known = savedClasses.get().find((c) => c.code === code);
      if (known) return { ...empty, course: known } as T;
      throw error;
    }
  }

  /** Lists already carry whole moments, so one can open without signal even the first time. */
  const inLists = (id: string) =>
    ["today", "after", "exam"]
      .map((name) => readJson<Partial<WireAfter & WireExam> | null>(cached(name), null))
      .flatMap((list) => [list?.moments, list?.waiting, list?.done, list?.hardest].flatMap((part) => part ?? []))
      .find((m) => m.id === id);

  /** Counted once per phone. Without signal it tries again next time. */
  const entered = `${KEY}:entered:${code}`;
  async function enter() {
    if (localStorage.getItem(entered)) return;
    await call("POST", `/classes/${code}/enter`);
    writeJson(entered, 1);
    void changed();
  }

  const view = (data: WireDay, day: string): DayView => {
    const moments = withPending(
      data.moments.filter((m) => m.day === day).map(fromWire),
      pendingFor(day),
    );
    return { lecture: lectureFor(data.course.name, day, moments), moments };
  };

  const pulse = () => {
    if (document.visibilityState !== "visible") return;
    void box().flush();
    void enter().catch(() => {});
    void changed();
  };

  return {
    async today() {
      const day = dayOf(new Date());
      const data = await load<WireDay>(`/moments?day=${day}`, "today", { moments: [] });
      return { ...view(data, day), people: data.people ?? 1 };
    },
    async after(wanted) {
      const today = dayOf(new Date());
      const empty = { moments: [], days: [], waiting: [], helped: 0 };
      // Only the last day is kept for later, or opening an old one would replace it.
      const data = await load<WireAfter>(`/after${wanted ? `?day=${wanted}` : ""}`, wanted ? "after-old" : "after", empty);
      if (wanted && data.day !== wanted) throw new Error("That day isn't on this phone");
      const day = wanted ?? (pendingFor(today).length ? today : (data.day ?? today));
      const all = view(data, day);
      const lectures = lecturesOf(data.course.name, day, all.moments).reverse();
      const days = data.days.map((d) => ({ ...d, label: prettyDay(d.day) }));
      if (!days.some((d) => d.day === day)) days.unshift({ day, label: prettyDay(day), count: all.moments.length });
      return {
        day,
        lectures: lectures.length ? lectures : [all],
        days,
        waiting: data.waiting.map(fromWire),
        helped: data.helped,
        people: data.people ?? 1,
      };
    },
    async exam() {
      const data = await load<WireExam>("/exam", "exam", { moments: [], done: [], hardest: [] });
      const days = [...new Set(data.moments.map((m) => m.day))];
      return {
        lost: days.flatMap((day) =>
          lecturesOf(data.course.name, day, data.moments.filter((m) => m.day === day).map(fromWire)).reverse(),
        ),
        done: data.done.map(fromWire),
        hardest: data.hardest.map(fromWire),
      };
    },
    async news() {
      return (await newsFor([code])).get(code) ?? { explained: 0, thanks: 0, waiting: 0 };
    },
    async tap(at) {
      const when = dateAt(at);
      const tap: QueuedTap = { id: newId(), code, at: when.toISOString(), day: dayOf(when) };
      box().add(tap);
      void box().flush().then(changed);
      return { tapId: tap.id, at };
    },
    async addPhoto(moment, photo) {
      const tapId = moment.taps.at(-1);
      if (!tapId) throw new Error("That tap is gone");
      if (box().setPhoto(tapId, photo)) {
        void box().flush().then(changed);
        return;
      }
      const when = dateAt(moment.at);
      await call("POST", `/classes/${code}/taps`, { id: tapId, at: when.toISOString(), day: dayOf(when), photo });
      await changed();
    },
    async join(momentId) {
      await call("POST", `/moments/${momentId}/join`);
      await changed();
    },
    async undo(moment) {
      box().remove(moment.taps);
      if (!moment.id.startsWith("tap-")) await call("DELETE", `/moments/${moment.id}`);
      await changed();
    },
    async getMoment(id) {
      try {
        return fromWire(await remembered<WireMoment>(`/moments/${id}`));
      } catch (error) {
        if (error instanceof HttpError && error.status === 404) return null;
        const listed = inLists(id);
        if (listed) return fromWire(listed);
        throw error;
      }
    },
    async ask(momentId, words, followUp) {
      await call("PUT", `/moments/${momentId}/words`, { words, followUp });
      await changed();
    },
    async explain(momentId, input: NewExplanation) {
      await call("POST", `/moments/${momentId}/explanations`, { id: newId(), ...input });
      await changed();
    },
    async removeExplanation(explanationId) {
      await call("DELETE", `/explanations/${explanationId}`);
      await changed();
    },
    async setStatus(momentId, status: Status, helpedBy) {
      await call("PUT", `/moments/${momentId}/status`, { status, helpedBy });
      await changed();
    },
    async seen(momentId) {
      await call("POST", `/moments/${momentId}/seen`);
      window.dispatchEvent(new Event(NEWS_SEEN));
    },
    async reportQuestion(questionId) {
      await call("POST", `/questions/${questionId}/report`);
      await changed();
    },
    async report(explanationId) {
      await call("POST", `/explanations/${explanationId}/report`);
      await changed();
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        timer = setInterval(pulse, POLL_MS);
        window.addEventListener("online", pulse);
        document.addEventListener("visibilitychange", pulse);
        void box().flush();
        void enter().catch(() => {});
      }
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0) {
          clearInterval(timer);
          window.removeEventListener("online", pulse);
          document.removeEventListener("visibilitychange", pulse);
        }
      };
    },
  };
}

const apis = new Map<string, ClassApi>();

export function liveApi(code: string): ClassApi {
  let found = apis.get(code);
  if (!found) apis.set(code, (found = createLiveApi(code)));
  return found;
}
