import { generateVAPIDKeys, sendNotification } from "web-push";
import type { Db } from "./db.ts";
import { Refused } from "./store.ts";

/** Only real push services, so nobody can make this server call an address of their choice. */
const SERVICES = [
  "fcm.googleapis.com",
  "push.services.mozilla.com",
  "push.apple.com",
  "notify.windows.com",
];
const HOUR = 3600;
/** An author hears about the first person who got it, then only now and then. */
const THANKS_AT = [1, 5, 10, 25, 50, 100];
/** Later explanations wait quietly in the app. */
const MAX_NOTICES_PER_MOMENT = 3;

export interface Notice {
  title: string;
  body: string;
  url: string;
  /** A newer notice with the same tag replaces the older one. */
  tag: string;
}

type Keys = { publicKey: string; privateKey: string };
type Target = { endpoint: string; keys: { p256dh: string; auth: string } };
export type Send = (target: Target, notice: Notice, keys: Keys) => Promise<unknown>;

const sendForReal: Send = (target, notice, { publicKey, privateKey }) =>
  sendNotification(target, JSON.stringify(notice), {
    vapidDetails: { subject: "https://didnt-get-it.vercel.app", publicKey, privateKey },
    TTL: 24 * HOUR,
    urgency: "normal",
    timeout: 8000,
  });

/** The keys are made once and kept in the database, so there is nothing to set up. */
export async function pushKeys(db: Db): Promise<Keys> {
  const read = async () => (await db.query<{ value: string }>("select value from settings where key = 'push-keys'"))[0];
  let row = await read();
  if (!row) {
    await db.query("insert into settings (key, value) values ('push-keys', $1) on conflict do nothing", [
      JSON.stringify(generateVAPIDKeys()),
    ]);
    row = await read();
  }
  return JSON.parse(row.value) as Keys;
}

export async function subscribe(db: Db, device: string, input: { endpoint?: unknown; keys?: unknown }) {
  const { p256dh, auth } = (input.keys ?? {}) as Record<string, unknown>;
  const endpoint = typeof input.endpoint === "string" && URL.canParse(input.endpoint) ? new URL(input.endpoint) : null;
  const known = endpoint && SERVICES.some((s) => endpoint.hostname === s || endpoint.hostname.endsWith(`.${s}`));
  if (!endpoint || endpoint.protocol !== "https:" || !known || endpoint.href.length > 1000) {
    throw new Refused(400, "This browser's notifications aren't supported");
  }
  if (typeof p256dh !== "string" || typeof auth !== "string" || p256dh.length > 200 || auth.length > 100) {
    throw new Refused(400, "Bad request");
  }
  await db.query(
    `insert into subscriptions (endpoint, device, p256dh, auth) values ($1, $2, $3, $4)
     on conflict (endpoint) do update set device = excluded.device, p256dh = excluded.p256dh, auth = excluded.auth`,
    [endpoint.href, device, p256dh, auth],
  );
}

export async function unsubscribe(db: Db, device: string) {
  await db.query("delete from subscriptions where device = $1", [device]);
}

async function deliver(db: Db, devices: string[], notice: Notice, send: Send) {
  if (!devices.length) return 0;
  const targets = await db.query<{ endpoint: string; p256dh: string; auth: string }>(
    "select endpoint, p256dh, auth from subscriptions where device = any($1::text[])",
    [devices],
  );
  if (!targets.length) return 0;
  const keys = await pushKeys(db);
  const results = await Promise.allSettled(
    targets.map(async ({ endpoint, p256dh, auth }) => {
      try {
        await send({ endpoint, keys: { p256dh, auth } }, notice, keys);
      } catch (error) {
        // The phone turned notifications off or the app is gone.
        const status = (error as { statusCode?: number }).statusCode;
        if (status === 404 || status === 410) await db.query("delete from subscriptions where endpoint = $1", [endpoint]);
        else console.error("Notification not sent:", status ?? "", (error as Error).message);
        throw error;
      }
    }),
  );
  return results.filter((r) => r.status === "fulfilled").length;
}

type About = { course: string; name: string; at: Date | string; words: string | null };

async function about(db: Db, momentId: string) {
  const [row] = await db.query<About>(
    `select m.course, c.name, m.at,
       (select q.body from questions q where q.moment_id = m.id and not q.follow_up
          and (select count(*) from question_reports r where r.question_id = q.id) < 2
        order by q.created_at limit 1) as words
     from moments m join courses c on c.code = m.course where m.id = $1`,
    [momentId],
  );
  return row;
}

const page = (row: About, momentId: string) => `/c/${row.course}/m/${momentId}`;

/** Tells everyone who is still lost here, except whoever wrote it. */
export async function tellLost(db: Db, momentId: string, author: string, send = sendForReal) {
  const row = await about(db, momentId);
  const [{ n }] = await db.query<{ n: number }>("select count(*)::int as n from explanations where moment_id = $1", [momentId]);
  if (!row || n > MAX_NOTICES_PER_MOMENT) return 0;
  const lost = await db.query<{ device: string }>(
    "select device from members where moment_id = $1 and status = 'lost' and device <> $2",
    [momentId, author],
  );
  return deliver(
    db,
    lost.map((x) => x.device),
    {
      title: "A classmate explained it",
      body: `${row.words ?? "The spot where you got lost"} (${row.name})`,
      url: page(row, momentId),
      tag: momentId,
    },
    send,
  );
}

/** Tells an author that it worked. */
export async function tellAuthor(db: Db, explanationId: string, send = sendForReal) {
  const [found] = await db.query<{ device: string; moment_id: string; helped: number }>(
    `select e.device, e.moment_id, (select count(*)::int from members x where x.helped = e.id) as helped
     from explanations e where e.id = $1`,
    [explanationId],
  );
  if (!found || !THANKS_AT.includes(found.helped)) return 0;
  const row = await about(db, found.moment_id);
  return deliver(
    db,
    [found.device],
    {
      title: found.helped === 1 ? "Someone gets it because of you" : `${found.helped} people get it because of you`,
      body: `${row.words ?? "Your explanation"} (${row.name})`,
      url: page(row, found.moment_id),
      tag: explanationId,
    },
    send,
  );
}
