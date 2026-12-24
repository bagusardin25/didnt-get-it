import { randomInt, randomUUID } from "node:crypto";
import type { Db, Query } from "./db.ts";

/** Taps this close to the first tap of a moment belong to it. */
export const JOIN_SECONDS = 90;
/** An explanation reported by this many people is hidden from everyone. */
export const HIDE_AFTER_REPORTS = 2;

const CODE_LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";
const MAX_TAPS_PER_DAY = 100;
/** A whole campus can share one address, so this is generous for people and small for scripts. */
export const MAX_CLASSES_PER_HOUR = 10;
export const MAX_CLASSES_PER_DAY = 300;
/** Photos and voices per day on the whole site. The free database is small. */
export const MAX_FILES_PER_DAY = 800;
const HOUR = 3_600_000;

export class Refused extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface MediaInput {
  mime: string;
  base64: string;
}

export interface ExplanationView {
  id: string;
  text: string;
  photo?: string;
  voice?: string;
  voiceSeconds?: number;
  mine: boolean;
}

export interface MomentView {
  id: string;
  day: string;
  at: string;
  count: number;
  mine: boolean;
  status: "lost" | "got-it";
  words?: string;
  photo?: string;
  /** Your own tap ids, so your phone can match what it sent. */
  taps: string[];
  explanations: ExplanationView[];
}

const clean = (text: unknown, max: number) =>
  (typeof text === "string" ? text : "").replace(/\s+/g, " ").trim().slice(0, max);

async function saveMedia(query: Query, input: MediaInput | undefined, kind: "image" | "audio") {
  if (!input) return null;
  if (!input.mime.startsWith(`${kind}/`) || input.mime.includes("svg")) throw new Refused(400, "That file type isn't supported");
  const [{ n }] = await query<{ n: number }>("select count(*)::int as n from media where created_at > now() - interval '1 day'");
  if (n >= MAX_FILES_PER_DAY) throw new Refused(403, "Too many files today. Words still work.");
  const id = randomUUID();
  await query("insert into media (id, mime, base64) values ($1, $2, $3)", [id, input.mime, input.base64]);
  return id;
}

async function limitClasses(db: Db, who: string) {
  await db.tx(async (query) => {
    // One at a time, or a burst of requests would all see the same count.
    await query("select pg_advisory_xact_lock(727275)");
    await query("delete from class_starts where at < now() - interval '1 day'");
    const [{ mine, all }] = await query<{ mine: number; all: number }>(
      `select count(*) filter (where who = $1 and at > now() - interval '1 hour')::int as mine,
              count(*)::int as all from class_starts`,
      [who],
    );
    if (mine >= MAX_CLASSES_PER_HOUR || all >= MAX_CLASSES_PER_DAY) {
      throw new Refused(429, "Too many new classes right now. Try again in an hour.");
    }
    await query("insert into class_starts (who) values ($1)", [who]);
  });
}

/** `who` stands for the network a request came from. */
export async function createCourse(db: Db, rawName: unknown, who?: string) {
  const name = clean(rawName, 60);
  if (!name) throw new Refused(400, "Give the class a name");
  if (who) await limitClasses(db, who);
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = Array.from({ length: 7 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join("");
    const rows = await db.query("insert into courses (code, name) values ($1, $2) on conflict do nothing returning code", [
      code,
      name,
    ]);
    if (rows.length) return { code, name };
  }
  throw new Refused(503, "Try again");
}

export async function getCourse(db: Db, code: string) {
  const [course] = await db.query<{ code: string; name: string }>("select code, name from courses where code = $1", [code]);
  if (!course) throw new Refused(404, "Class not found");
  return course;
}

export interface TapInput {
  id: string;
  at: string;
  /** Calendar day on the student's phone. */
  day: string;
  photo?: MediaInput;
}

export async function tap(db: Db, code: string, device: string, input: TapInput, now = Date.now()) {
  const when = Date.parse(input.at);
  const dayStart = Date.parse(`${input.day}T00:00:00Z`);
  // Phones can hold a tap for a while without signal, but not send one from the future.
  if (!(when <= now + HOUR / 6 && when > now - 72 * HOUR)) throw new Refused(400, "That time is out of range");
  if (!(when >= dayStart - 14 * HOUR && when < dayStart + 38 * HOUR)) throw new Refused(400, "Day and time don't match");
  await getCourse(db, code);

  return db.tx(async (query) => {
    await query("select pg_advisory_xact_lock(hashtext($1))", [`${code}:${input.day}`]);

    const [sent] = await query<{ moment_id: string; device: string }>("select moment_id, device from taps where id = $1", [
      input.id,
    ]);
    if (sent) {
      if (sent.device !== device) throw new Refused(409, "Tap id already used");
      if (input.photo) {
        await query("update taps set photo = $2 where id = $1", [input.id, await saveMedia(query, input.photo, "image")]);
      }
      return { momentId: sent.moment_id };
    }

    const [{ n }] = await query<{ n: number }>(
      "select count(*)::int as n from taps t join moments m on m.id = t.moment_id where t.device = $1 and m.course = $2 and m.day = $3::date",
      [device, code, input.day],
    );
    if (n >= MAX_TAPS_PER_DAY) throw new Refused(403, "That's a lot of taps for one day");

    const at = new Date(when).toISOString();
    const [near] = await query<{ id: string }>(
      `select id from moments
       where course = $1 and day = $2::date and abs(extract(epoch from (at - $3::timestamptz))) <= ${JOIN_SECONDS}
       order by abs(extract(epoch from (at - $3::timestamptz))), at limit 1`,
      [code, input.day, at],
    );
    const momentId = near?.id ?? randomUUID();
    if (!near) {
      await query("insert into moments (id, course, day, at) values ($1, $2, $3::date, $4::timestamptz)", [
        momentId,
        code,
        input.day,
        at,
      ]);
    }
    await query(
      "insert into members (moment_id, device) values ($1, $2) on conflict (moment_id, device) do update set status = 'lost'",
      [momentId, device],
    );
    // The tap matters more than its photo, so a refused photo doesn't lose the tap.
    const photo = await saveMedia(query, input.photo, "image").catch((error) => {
      if (error instanceof Refused) return null;
      throw error;
    });
    await query("insert into taps (id, moment_id, device, at, photo) values ($1, $2, $3, $4::timestamptz, $5)", [
      input.id,
      momentId,
      device,
      at,
      photo,
    ]);
    return { momentId };
  });
}

/** Takes back every tap this phone made at a moment. */
export async function undo(db: Db, momentId: string, device: string) {
  await db.tx(async (query) => {
    await query("delete from taps where moment_id = $1 and device = $2", [momentId, device]);
    await query("delete from members where moment_id = $1 and device = $2", [momentId, device]);
    await query("update moments set words = null, words_by = null where id = $1 and words_by = $2", [momentId, device]);
    await query(
      `delete from moments where id = $1
       and not exists (select 1 from members where moment_id = $1)
       and not exists (select 1 from explanations where moment_id = $1)`,
      [momentId],
    );
  });
}

type MomentRow = {
  id: string;
  day: string;
  at: Date | string;
  words: string | null;
  count: number;
  status: "lost" | "got-it" | null;
  photo: string | null;
  taps: string[] | null;
};

async function views(db: Db, device: string, where: string, params: unknown[]): Promise<MomentView[]> {
  const rows = await db.query<MomentRow>(
    `select m.id, m.day::text as day, m.at, m.words,
       (select count(*)::int from members x where x.moment_id = m.id) as count,
       (select x.status from members x where x.moment_id = m.id and x.device = $1) as status,
       (select t.photo from taps t where t.moment_id = m.id and t.photo is not null order by t.at limit 1) as photo,
       (select array_agg(t.id) from taps t where t.moment_id = m.id and t.device = $1) as taps
     from moments m where ${where} order by m.day desc, m.at`,
    [device, ...params],
  );
  if (rows.length === 0) return [];
  const explanations = await db.query<{
    id: string;
    moment_id: string;
    body: string;
    photo: string | null;
    voice: string | null;
    voice_seconds: number | null;
    mine: boolean;
  }>(
    `select e.id, e.moment_id, e.body, e.photo, e.voice, e.voice_seconds, e.device = $1 as mine
     from explanations e
     where e.moment_id = any($2::text[])
       and (select count(*) from reports r where r.explanation_id = e.id) < ${HIDE_AFTER_REPORTS}
       and not exists (select 1 from reports r where r.explanation_id = e.id and r.device = $1)
     order by e.created_at`,
    [device, rows.map((r) => r.id)],
  );
  return rows.map((r) => ({
    id: r.id,
    day: r.day,
    at: new Date(r.at).toISOString(),
    count: r.count,
    mine: r.status !== null,
    status: r.status ?? "lost",
    words: r.words ?? undefined,
    photo: r.photo ?? undefined,
    taps: r.taps ?? [],
    explanations: explanations
      .filter((e) => e.moment_id === r.id)
      .map((e) => ({
        id: e.id,
        text: e.body,
        photo: e.photo ?? undefined,
        voice: e.voice ?? undefined,
        voiceSeconds: e.voice_seconds ?? undefined,
        mine: e.mine,
      })),
  }));
}

/** One day of a class. Without a day, the last day anyone tapped. */
export async function listDay(db: Db, code: string, device: string, day?: string) {
  const course = await getCourse(db, code);
  if (!day) {
    const [last] = await db.query<{ day: string | null }>("select max(day)::text as day from moments where course = $1", [code]);
    day = last?.day ?? undefined;
  }
  const moments = day ? await views(db, device, "m.course = $2 and m.day = $3::date", [code, day]) : [];
  return { course, day, moments };
}

export async function getMoment(db: Db, id: string, device: string) {
  const [moment] = await views(db, device, "m.id = $2", [id]);
  if (!moment) throw new Refused(404, "Moment not found");
  return moment;
}

export async function listStillLost(db: Db, code: string, device: string) {
  const course = await getCourse(db, code);
  const moments = await views(
    db,
    device,
    "m.course = $2 and exists (select 1 from members x where x.moment_id = m.id and x.device = $1 and x.status = 'lost')",
    [code],
  );
  return { course, moments };
}

export async function setStatus(db: Db, id: string, device: string, status: unknown) {
  if (status !== "lost" && status !== "got-it") throw new Refused(400, "Unknown status");
  const rows = await db.query("update members set status = $3 where moment_id = $1 and device = $2 returning device", [
    id,
    device,
    status,
  ]);
  if (!rows.length) throw new Refused(403, "You didn't mark this moment");
}

/** The first person who was lost to add words keeps them, and can change them. */
export async function setWords(db: Db, id: string, device: string, raw: unknown) {
  const words = clean(raw, 90);
  if (!words) throw new Refused(400, "Write a few words");
  const rows = await db.query(
    `update moments set words = $3, words_by = $2 where id = $1 and (words is null or words_by = $2)
     and exists (select 1 from members x where x.moment_id = $1 and x.device = $2) returning id`,
    [id, device, words],
  );
  if (!rows.length) throw new Refused(403, "Someone already described this one");
}

export interface ExplainInput {
  id: string;
  text?: unknown;
  photo?: MediaInput;
  voice?: MediaInput;
  voiceSeconds?: unknown;
}

export async function explain(db: Db, momentId: string, device: string, input: ExplainInput) {
  const text = (typeof input.text === "string" ? input.text : "").trim().slice(0, 400);
  if (!text && !input.photo && !input.voice) throw new Refused(400, "The explanation is empty");
  await getMoment(db, momentId, device);
  await db.tx(async (query) => {
    const [sent] = await query("select 1 from explanations where id = $1", [input.id]);
    if (sent) return;
    const [{ n }] = await query<{ n: number }>(
      "select count(*)::int as n from explanations where moment_id = $1 and device = $2",
      [momentId, device],
    );
    if (n >= 5) throw new Refused(429, "You've explained this one enough");
    const photo = await saveMedia(query, input.photo, "image");
    const voice = await saveMedia(query, input.voice, "audio");
    const seconds = voice ? Math.min(60, Math.max(1, Math.round(Number(input.voiceSeconds) || 1))) : null;
    await query(
      "insert into explanations (id, moment_id, device, body, photo, voice, voice_seconds) values ($1, $2, $3, $4, $5, $6, $7)",
      [input.id, momentId, device, text, photo, voice, seconds],
    );
  });
}

export async function report(db: Db, explanationId: string, device: string) {
  const [found] = await db.query("select 1 from explanations where id = $1", [explanationId]);
  if (!found) throw new Refused(404, "Explanation not found");
  await db.query("insert into reports (explanation_id, device) values ($1, $2) on conflict do nothing", [explanationId, device]);
}

export async function getMedia(db: Db, id: string) {
  const [media] = await db.query<{ mime: string; base64: string }>("select mime, base64 from media where id = $1", [id]);
  if (!media) throw new Refused(404, "File not found");
  return media;
}
