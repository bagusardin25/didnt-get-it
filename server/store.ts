import { randomInt, randomUUID } from "node:crypto";
import type { Db, Query } from "./db.ts";

/** Taps this close to the first tap of a moment belong to it. */
export const JOIN_SECONDS = 90;
/** Words reported by this many people are hidden from everyone. */
export const HIDE_AFTER_REPORTS = 2;

const CODE_LETTERS = "23456789abcdefghjkmnpqrstuvwxyz";
const MAX_TAPS_PER_DAY = 100;
const MAX_EXPLANATION = 600;
/** Enough to find a sharp one, without sending a whole lecture hall's photos. */
const MAX_PHOTOS = 8;
/** Spots that still need an explanation stay on offer this long, counted from the last lecture so holidays don't matter. */
const WAITING_DAYS = 21;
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
  /** How many people got it because of this one. */
  helped: number;
  helpedMe: boolean;
}

export interface QuestionView {
  id: string;
  text: string;
  mine: boolean;
  /** Asked after an explanation, about what is still unclear. */
  followUp: boolean;
}

export interface MomentView {
  id: string;
  day: string;
  at: string;
  count: number;
  /** How many of them get it by now. */
  got: number;
  mine: boolean;
  status: "lost" | "got-it";
  /** What lost people, oldest first. */
  questions: QuestionView[];
  /** Nobody has explained it, or someone asked again since. */
  open: boolean;
  /** Something here changed for me since I last looked. */
  fresh: boolean;
  /** The board, mine first and then the earliest. */
  photos: string[];
  myPhoto?: string;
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
      "insert into members (moment_id, device) values ($1, $2) on conflict (moment_id, device) do update set status = 'lost', helped = null",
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
    await query("insert into phones (course, device) values ($1, $2) on conflict do nothing", [code, device]);
    return { momentId };
  });
}

/** Opening a class is enough to be counted in it. */
export async function enter(db: Db, code: string, device: string) {
  const course = await getCourse(db, code);
  await db.query("insert into phones (course, device) values ($1, $2) on conflict do nothing", [code, device]);
  return { ...course, people: await countPeople(db, code) };
}

async function countPeople(db: Db, code: string) {
  const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from phones where course = $1", [code]);
  return n;
}

/** "I didn't get this either", for people who didn't tap in class. */
export async function join(db: Db, momentId: string, device: string) {
  await db.tx(async (query) => {
    const [moment] = await query<{ course: string; day: string }>(
      "select course, day::text as day from moments where id = $1 for update",
      [momentId],
    );
    if (!moment) throw new Refused(404, "Moment not found");
    const [{ n }] = await query<{ n: number }>(
      "select count(*)::int as n from members x join moments m on m.id = x.moment_id where x.device = $1 and m.course = $2 and m.day = $3::date",
      [device, moment.course, moment.day],
    );
    if (n >= MAX_TAPS_PER_DAY) throw new Refused(403, "That's a lot for one day");
    // Whoever joins from this page has already seen what is on it.
    await query("insert into members (moment_id, device, seen_at) values ($1, $2, now()) on conflict do nothing", [
      momentId,
      device,
    ]);
    await query("insert into phones (course, device) values ($1, $2) on conflict do nothing", [moment.course, device]);
  });
}

/** Takes back every tap this phone made at a moment. */
export async function undo(db: Db, momentId: string, device: string) {
  await db.tx(async (query) => {
    await query("delete from taps where moment_id = $1 and device = $2", [momentId, device]);
    await query("delete from members where moment_id = $1 and device = $2", [momentId, device]);
    await query("delete from questions where moment_id = $1 and device = $2", [momentId, device]);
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
  count: number;
  got: number;
  status: "lost" | "got-it" | null;
  helped: string | null;
  seen_at: Date | string | null;
  photos: string[] | null;
  my_photo: string | null;
  taps: string[] | null;
};

type ExplanationRow = {
  id: string;
  moment_id: string;
  body: string;
  photo: string | null;
  voice: string | null;
  voice_seconds: number | null;
  mine: boolean;
  helped: number;
  thanks_seen: number;
  created_at: Date | string;
};

type QuestionRow = {
  id: string;
  moment_id: string;
  body: string;
  follow_up: boolean;
  mine: boolean;
  created_at: Date | string;
};

const newest = (rows: { created_at: Date | string }[]) => Math.max(0, ...rows.map((r) => new Date(r.created_at).getTime()));

/** Hidden once two people report it, and at once for whoever reports it. `$1` is the phone asking. */
const shown = (alias: string, reports: "reports" | "question_reports", key: string) => `(
  (select count(*) from ${reports} r where r.${key} = ${alias}.id) < ${HIDE_AFTER_REPORTS}
  and not exists (select 1 from ${reports} r where r.${key} = ${alias}.id and r.device = $1))`;
const EXPLANATION_SHOWN = shown("e", "reports", "explanation_id");
const QUESTION_SHOWN = shown("q", "question_reports", "question_id");
const HAS_PEOPLE = "exists (select 1 from members x where x.moment_id = m.id)";
const MINE = "exists (select 1 from members x where x.moment_id = m.id and x.device = $1)";
const RECENT = `m.day > (select max(l.day) from moments l where l.course = m.course) - ${WAITING_DAYS}`;
const EXPLAINED = `exists (select 1 from explanations e where e.moment_id = m.id and ${EXPLANATION_SHOWN})`;
const OPEN = `(not ${EXPLAINED} or exists (
  select 1 from questions q where q.moment_id = m.id and q.follow_up and ${QUESTION_SHOWN}
    and q.created_at > (select max(e.created_at) from explanations e where e.moment_id = m.id)))`;
/** Nobody can explain a time of day, so there has to be a question or a photo. */
const EXPLAINABLE = `(exists (select 1 from questions q where q.moment_id = m.id and ${QUESTION_SHOWN})
  or exists (select 1 from taps t where t.moment_id = m.id and t.photo is not null))`;

async function views(db: Db, device: string, where: string, params: unknown[]): Promise<MomentView[]> {
  const rows = await db.query<MomentRow>(
    `select m.id, m.day::text as day, m.at, me.status, me.helped, me.seen_at,
       (select count(*)::int from members x where x.moment_id = m.id) as count,
       (select count(*)::int from members x where x.moment_id = m.id and x.status = 'got-it') as got,
       (select (array_agg(t.photo order by t.device = $1 desc, case when t.device = $1 then t.at end desc, t.at))[1:${MAX_PHOTOS}]
         from taps t where t.moment_id = m.id and t.photo is not null) as photos,
       (select t.photo from taps t where t.moment_id = m.id and t.device = $1 and t.photo is not null order by t.at desc limit 1) as my_photo,
       (select array_agg(t.id order by t.at) from taps t where t.moment_id = m.id and t.device = $1) as taps
     from moments m left join members me on me.moment_id = m.id and me.device = $1
     where ${HAS_PEOPLE} and (${where}) order by m.day desc, m.at`,
    [device, ...params],
  );
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const [questions, explanations] = await Promise.all([
    db.query<QuestionRow>(
      `select q.id, q.moment_id, q.body, q.follow_up, q.created_at, q.device = $1 as mine from questions q
       where q.moment_id = any($2::text[]) and ${QUESTION_SHOWN} order by q.created_at, q.id`,
      [device, ids],
    ),
    db.query<ExplanationRow>(
      `select e.id, e.moment_id, e.body, e.photo, e.voice, e.voice_seconds, e.device = $1 as mine, e.thanks_seen, e.created_at,
         (select count(*)::int from members x where x.helped = e.id) as helped
       from explanations e where e.moment_id = any($2::text[]) and ${EXPLANATION_SHOWN}
       order by helped desc, e.created_at`,
      [device, ids],
    ),
  ]);
  return rows.map((r) => {
    const here = explanations.filter((e) => e.moment_id === r.id);
    const asked = questions.filter((q) => q.moment_id === r.id);
    const lastLook = r.seen_at ? new Date(r.seen_at).getTime() : 0;
    const news = here.some((e) =>
      e.mine ? e.helped > e.thanks_seen : r.status === "lost" && new Date(e.created_at).getTime() > lastLook,
    );
    return {
      id: r.id,
      day: r.day,
      at: new Date(r.at).toISOString(),
      count: r.count,
      got: r.got,
      mine: r.status !== null,
      status: r.status ?? "lost",
      questions: asked.map((q) => ({ id: q.id, text: q.body, mine: q.mine, followUp: q.follow_up })),
      open: !here.length || newest(asked.filter((q) => q.follow_up)) > newest(here),
      fresh: news,
      photos: r.photos ?? [],
      myPhoto: r.my_photo ?? undefined,
      taps: r.taps ?? [],
      explanations: here.map((e) => ({
        id: e.id,
        text: e.body,
        photo: e.photo ?? undefined,
        voice: e.voice ?? undefined,
        voiceSeconds: e.voice_seconds ?? undefined,
        mine: e.mine,
        helped: e.helped,
        helpedMe: r.helped === e.id,
      })),
    };
  });
}

/** Like `views`, but in the order of `pick`, a query for moment ids. */
async function picked(db: Db, device: string, pick: string, params: unknown[]): Promise<MomentView[]> {
  const ids = (await db.query<{ id: string }>(pick, [device, ...params])).map((r) => r.id);
  if (!ids.length) return [];
  const found = await views(db, device, "m.id = any($2::text[])", [ids]);
  return ids.flatMap((id) => found.filter((m) => m.id === id));
}

/** One day of a class. Without a day, the last day anyone tapped. */
export async function listDay(db: Db, code: string, device: string, day?: string) {
  const course = await getCourse(db, code);
  if (!day) {
    const [last] = await db.query<{ day: string | null }>(
      `select max(m.day)::text as day from moments m where m.course = $1 and ${HAS_PEOPLE}`,
      [code],
    );
    day = last?.day ?? undefined;
  }
  const [moments, people] = await Promise.all([
    day ? views(db, device, "m.course = $2 and m.day = $3::date", [code, day]) : [],
    countPeople(db, code),
  ]);
  return { course, people, day, moments };
}

/** A day, every other day there is, what still needs an explanation, and how much I helped. */
export async function afterClass(db: Db, code: string, device: string, day?: string) {
  const [view, days, waiting, [{ helped }]] = await Promise.all([
    listDay(db, code, device, day),
    db.query<{ day: string; count: number }>(
      `select m.day::text as day, count(*)::int as count from moments m
       where m.course = $1 and ${HAS_PEOPLE} group by m.day order by m.day desc limit 60`,
      [code],
    ),
    picked(
      db,
      device,
      `select m.id from moments m where m.course = $2 and ${RECENT}
         and ${HAS_PEOPLE} and not ${MINE} and ${OPEN} and ${EXPLAINABLE}
       order by (select count(*) from members x where x.moment_id = m.id) desc, m.at desc limit 6`,
      [code],
    ),
    db.query<{ helped: number }>(
      `select count(*)::int as helped from members x join explanations e on e.id = x.helped
       join moments m on m.id = e.moment_id where m.course = $1 and e.device = $2`,
      [code, device],
    ),
  ]);
  return { ...view, days, waiting, helped };
}

export async function getMoment(db: Db, id: string, device: string) {
  const [moment] = await views(db, device, "m.id = $2", [id]);
  if (!moment) throw new Refused(404, "Moment not found");
  return moment;
}

/** What I still don't get, what I got, and where the rest of the class got stuck most. */
export async function examList(db: Db, code: string, device: string) {
  const course = await getCourse(db, code);
  const [mine, hardest] = await Promise.all([
    views(db, device, `m.course = $2 and ${MINE}`, [code]),
    picked(
      db,
      device,
      `select m.id from moments m where m.course = $2 and not ${MINE} and ${EXPLAINABLE}
         and (select count(*) from members x where x.moment_id = m.id) > 1
       order by (select count(*) from members x where x.moment_id = m.id) desc, m.at desc limit 5`,
      [code],
    ),
  ]);
  return {
    course,
    moments: mine.filter((m) => m.status === "lost"),
    done: mine.filter((m) => m.status === "got-it"),
    hardest,
  };
}

export interface News {
  code: string;
  name: string;
  /** Spots of mine that got an explanation I haven't seen. */
  explained: number;
  /** People who got it because of me since I last looked. */
  thanks: number;
  /** Spots nobody has explained yet. */
  waiting: number;
}

export async function news(db: Db, codes: string[], device: string) {
  return db.query<News>(
    `select c.code, c.name,
       (select count(*)::int from members x join moments m on m.id = x.moment_id
         where m.course = c.code and x.device = $1 and x.status = 'lost' and exists (
           select 1 from explanations e where e.moment_id = m.id and e.device <> $1
             and e.created_at > coalesce(x.seen_at, 'epoch') and ${EXPLANATION_SHOWN})) as explained,
       (select coalesce(sum(greatest(0, (select count(*) from members x where x.helped = e.id) - e.thanks_seen)), 0)::int
         from explanations e join moments m on m.id = e.moment_id
         where m.course = c.code and e.device = $1 and ${EXPLANATION_SHOWN}) as thanks,
       (select count(*)::int from moments m
         where m.course = c.code and ${RECENT}
           and ${HAS_PEOPLE} and not ${MINE} and ${OPEN} and ${EXPLAINABLE}) as waiting
     from courses c where c.code = any($2::text[])`,
    [device, codes.slice(0, 12)],
  );
}

/** I have looked at this moment, so it is no longer news to me. */
export async function markSeen(db: Db, momentId: string, device: string) {
  await db.query("update members set seen_at = now() where moment_id = $1 and device = $2", [momentId, device]);
  await db.query(
    `update explanations set thanks_seen = (select count(*) from members x where x.helped = explanations.id)
     where moment_id = $1 and device = $2`,
    [momentId, device],
  );
}

/** Returns the explanation that gets the thanks, but only the first time. */
export async function setStatus(db: Db, id: string, device: string, status: unknown, helpedBy?: string) {
  if (status !== "lost" && status !== "got-it") throw new Refused(400, "Unknown status");
  return db.tx(async (query) => {
    const [me] = await query<{ helped: string | null }>(
      "select helped from members where moment_id = $1 and device = $2 for update",
      [id, device],
    );
    if (!me) throw new Refused(403, "You didn't mark this moment");
    let helped: string | null = null;
    if (status === "got-it" && helpedBy) {
      const [explanation] = await query<{ mine: boolean }>(
        "select device = $3 as mine from explanations where id = $1 and moment_id = $2",
        [helpedBy, id, device],
      );
      if (!explanation) throw new Refused(404, "Explanation not found");
      if (explanation.mine) throw new Refused(403, "You can't thank yourself");
      helped = helpedBy;
    }
    await query("update members set status = $3, helped = $4 where moment_id = $1 and device = $2", [
      id,
      device,
      status,
      helped,
    ]);
    // Nobody has to answer what I no longer wonder about.
    if (status === "got-it") await query("delete from questions where moment_id = $1 and device = $2 and follow_up", [id, device]);
    return { thanked: helped && helped !== me.helped ? helped : undefined };
  });
}

/** Everyone who was lost can say what lost them, and what is still unclear after an explanation. */
export async function ask(db: Db, id: string, device: string, raw: unknown, followUp = false) {
  const words = clean(raw, 90);
  if (!words) throw new Refused(400, "Write a few words");
  const rows = await db.query(
    `insert into questions (id, moment_id, device, body, follow_up)
     select $4, x.moment_id, x.device, $3, $5::boolean from members x where x.moment_id = $1 and x.device = $2
     on conflict (moment_id, device, follow_up) do update set body = excluded.body,
       created_at = case when excluded.follow_up then now() else questions.created_at end
     returning id`,
    [id, device, words, randomUUID(), followUp],
  );
  if (!rows.length) throw new Refused(403, "Only someone who was lost here can say why");
}

export interface ExplainInput {
  id: string;
  text?: unknown;
  photo?: MediaInput;
  voice?: MediaInput;
  voiceSeconds?: unknown;
}

export async function explain(db: Db, momentId: string, device: string, input: ExplainInput) {
  const text = (typeof input.text === "string" ? input.text : "").trim().slice(0, MAX_EXPLANATION);
  if (!text && !input.photo && !input.voice) throw new Refused(400, "The explanation is empty");
  await getMoment(db, momentId, device);
  return db.tx(async (query) => {
    const [sent] = await query("select 1 from explanations where id = $1", [input.id]);
    if (sent) return { added: false };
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
    return { added: true };
  });
}

/** Takes back my own explanation. */
export async function removeExplanation(db: Db, id: string, device: string) {
  const rows = await db.query("delete from explanations where id = $1 and device = $2 returning id", [id, device]);
  if (!rows.length) throw new Refused(404, "Explanation not found");
}

export async function report(db: Db, explanationId: string, device: string) {
  const [found] = await db.query("select 1 from explanations where id = $1", [explanationId]);
  if (!found) throw new Refused(404, "Explanation not found");
  await db.query("insert into reports (explanation_id, device) values ($1, $2) on conflict do nothing", [explanationId, device]);
}

export async function reportQuestion(db: Db, questionId: string, device: string) {
  const [found] = await db.query("select 1 from questions where id = $1", [questionId]);
  if (!found) throw new Refused(404, "Question not found");
  await db.query("insert into question_reports (question_id, device) values ($1, $2) on conflict do nothing", [
    questionId,
    device,
  ]);
}

/** What a link shows before it is opened. Nothing here belongs to a phone. */
export async function preview(db: Db, code: string, momentId?: string) {
  const course = await getCourse(db, code);
  if (!momentId) return { course, people: await countPeople(db, code) };
  const [moment] = await views(db, "", "m.id = $2 and m.course = $3", [momentId, code]);
  return { course, people: await countPeople(db, code), moment };
}

export async function getMedia(db: Db, id: string) {
  const [media] = await db.query<{ mime: string; base64: string }>("select mime, base64 from media where id = $1", [id]);
  if (!media) throw new Refused(404, "File not found");
  return media;
}
