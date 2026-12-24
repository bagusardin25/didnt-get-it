"use client";

import { newId } from "./id";
import { Outbox, type QueuedTap } from "./outbox";
import { splitLectures } from "./sessions";
import { clock } from "./format";
import type { ClassApi, ClockMinutes, DayView, Lecture, Moment, NewExplanation, Status } from "./types";

const POLL_MS = 4000;
const JOIN_MINUTES = 1.5;
const KEY = "didnt-get-it";

export class HttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type WireMoment = Omit<Moment, "at" | "photo" | "explanations" | "pending" | "board"> & {
  day: string;
  at: string;
  photo?: string;
  explanations: Moment["explanations"];
};
type WireDay = { course: { code: string; name: string }; day?: string; moments: WireMoment[] };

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
  subscribe(listener: () => void) {
    classListeners.add(listener);
    return () => classListeners.delete(listener);
  },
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

function lectureFor(name: string, day: string, moments: Moment[]): Lecture {
  const today = day === dayOf(new Date());
  const times = moments.map((m) => m.at);
  if (today) times.push(nowMinutes());
  const first = times.length ? Math.min(...times) : 9 * 60;
  const last = times.length ? Math.max(...times) : first;
  const start = Math.floor(first / 30) * 30;
  const pretty = new Date(`${day}T12:00:00`).toLocaleDateString("en", { weekday: "short", day: "numeric", month: "short" });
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

const fromWire = (m: WireMoment): Moment => ({
  id: m.id,
  at: minutesOf(new Date(m.at)),
  count: m.count,
  mine: m.mine,
  status: m.status,
  words: m.words,
  photo: m.photo && `/api/media/${m.photo}`,
  taps: m.taps,
  explanations: m.explanations.map((e) => ({
    ...e,
    photo: e.photo && `/api/media/${e.photo}`,
    voice: e.voice && `/api/media/${e.voice}`,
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
      near.photo ??= tap.photo;
      near.pending = true;
    } else {
      result.push({
        id: `tap-${tap.id}`,
        at: tap.at,
        count: 1,
        mine: true,
        status: "lost",
        photo: tap.photo,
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
  const listeners = new Set<() => void>();
  const changed = () => listeners.forEach((l) => l());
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

  async function loadDay(query: string, cacheKey: string): Promise<WireDay> {
    const key = `${KEY}:seen:${code}:${cacheKey}`;
    try {
      const day = await call<WireDay>("GET", `/classes/${code}/moments${query}`);
      savedClasses.remember(day.course);
      writeJson(key, day);
      return day;
    } catch (error) {
      if (error instanceof HttpError && error.status < 500) throw error;
      const seen = readJson<WireDay | null>(key, null);
      if (seen) return seen;
      const known = savedClasses.get().find((c) => c.code === code);
      if (known) return { course: known, moments: [] };
      throw error;
    }
  }

  /** Lists already carry whole moments, so one can open without signal even the first time. */
  const inLists = (id: string) =>
    [`${KEY}:seen:${code}:today`, `${KEY}:seen:${code}:latest`, `${KEY}:seen:/classes/${code}/exam`]
      .flatMap((key) => readJson<WireDay | null>(key, null)?.moments ?? [])
      .find((m) => m.id === id);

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
    changed();
  };

  return {
    async today() {
      const day = dayOf(new Date());
      return view(await loadDay(`?day=${day}`, "today"), day);
    },
    async latest() {
      const today = dayOf(new Date());
      const data = await loadDay("", "latest");
      const day = pendingFor(today).length ? today : (data.day ?? today);
      const all = view(data, day);
      const lectures = lecturesOf(data.course.name, day, all.moments).reverse();
      return lectures.length ? lectures : [all];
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
      changed();
    },
    async undo(moment) {
      box().remove(moment.taps);
      if (!moment.id.startsWith("tap-")) await call("DELETE", `/moments/${moment.id}`);
      changed();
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
    async setWords(momentId, words) {
      await call("PUT", `/moments/${momentId}/words`, { words });
      changed();
    },
    async explain(momentId, input: NewExplanation) {
      await call("POST", `/moments/${momentId}/explanations`, { id: newId(), ...input });
      changed();
    },
    async setStatus(momentId, status: Status) {
      await call("PUT", `/moments/${momentId}/status`, { status });
      changed();
    },
    async report(explanationId) {
      await call("POST", `/explanations/${explanationId}/report`);
      changed();
    },
    async stillLost() {
      const data = await remembered<WireDay>(`/classes/${code}/exam`);
      savedClasses.remember(data.course);
      const days = [...new Set(data.moments.map((m) => m.day))];
      return days.flatMap((day) =>
        lecturesOf(data.course.name, day, data.moments.filter((m) => m.day === day).map(fromWire)).reverse(),
      );
    },
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) {
        timer = setInterval(pulse, POLL_MS);
        window.addEventListener("online", pulse);
        document.addEventListener("visibilitychange", pulse);
        void box().flush();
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
