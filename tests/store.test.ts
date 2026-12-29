import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { connectPostgres, openLocal, type Db } from "../server/db.ts";
import * as push from "../server/push.ts";
import * as store from "../server/store.ts";

let db: Db;
const DAY = "2027-01-05";
const NOW = Date.parse("2027-01-05T12:00:00Z");
const at = (time: string) => `2027-01-05T${time}Z`;
const phone = () => randomUUID();
/** The built-in database only counts whole milliseconds, and nobody types that fast. */
const later = () => new Promise((resolve) => setTimeout(resolve, 5));
const tap = (code: string, device: string, time: string, id = randomUUID()) =>
  store.tap(db, code, device, { id, at: at(time), day: DAY }, NOW);

before(async () => {
  // Set TEST_DATABASE_URL to run the same rules on a Postgres server.
  const url = process.env.TEST_DATABASE_URL;
  db = url ? await connectPostgres(url, 1) : await openLocal("memory://");
});
after(() => db.close());

test("a new server starts without waiting for a busy class", { skip: !process.env.TEST_DATABASE_URL }, async () => {
  const busy = await connectPostgres(process.env.TEST_DATABASE_URL!, 1);
  let started = false;
  await busy.tx(async (query) => {
    await query("insert into courses (code, name) values ($1, 'Busy')", [randomUUID()]);
    await query("lock table moments, members, explanations in row exclusive mode");
    const start = connectPostgres(process.env.TEST_DATABASE_URL!, 1).then((next) => {
      started = true;
      return next.close();
    });
    await Promise.race([start, new Promise((resolve) => setTimeout(resolve, 2000))]);
  });
  assert.ok(started);
  await busy.close();
});

const newClass = async () => (await store.createCourse(db, "Linear Algebra")).code;

test("taps within 90 seconds of the first tap become one moment", async () => {
  const code = await newClass();
  const [a, b, c, d] = [phone(), phone(), phone(), phone()];
  const first = await tap(code, a, "10:42:00");
  assert.equal((await tap(code, b, "10:43:30")).momentId, first.momentId);
  assert.equal((await tap(code, c, "10:40:30")).momentId, first.momentId);
  assert.notEqual((await tap(code, d, "10:43:31")).momentId, first.momentId);
  const { moments } = await store.listDay(db, code, a, DAY);
  assert.deepEqual(moments.map((m) => m.count).sort(), [1, 3]);
});

test("a tap between two moments joins the closer one", async () => {
  const code = await newClass();
  await tap(code, phone(), "10:00:00");
  const second = await tap(code, phone(), "10:02:00");
  assert.equal((await tap(code, phone(), "10:01:10")).momentId, second.momentId);
});

test("sending the same tap twice counts once", async () => {
  const code = await newClass();
  const [me, id] = [phone(), randomUUID()];
  await tap(code, me, "10:42:00", id);
  await tap(code, me, "10:42:00", id);
  await tap(code, me, "10:42:20");
  const { moments } = await store.listDay(db, code, me, DAY);
  assert.equal(moments.length, 1);
  assert.equal(moments[0].count, 1);
  assert.equal(moments[0].taps.length, 2);
});

test("thirty phones tapping at once make one moment", async () => {
  const code = await newClass();
  await Promise.all(Array.from({ length: 30 }, (_, i) => tap(code, phone(), `10:42:${String(i).padStart(2, "0")}`)));
  const { moments } = await store.listDay(db, code, phone(), DAY);
  assert.deepEqual(moments.map((m) => m.count), [30]);
});

test("a tap that waited for signal lands at the time it was made", async () => {
  const code = await newClass();
  const first = await tap(code, phone(), "09:00:00");
  await tap(code, phone(), "11:00:00");
  assert.equal((await tap(code, phone(), "09:00:40")).momentId, first.momentId);
});

test("undo removes only my taps, and an empty moment disappears", async () => {
  const code = await newClass();
  const [me, other] = [phone(), phone()];
  const { momentId } = await tap(code, me, "10:42:00");
  await tap(code, other, "10:42:10");
  await store.undo(db, momentId, me);
  assert.equal((await store.getMoment(db, momentId, other)).count, 1);
  await store.undo(db, momentId, other);
  await assert.rejects(store.getMoment(db, momentId, me), { status: 404 });
});

test("one explanation reaches everyone who was lost there", async () => {
  const code = await newClass();
  const lost = [phone(), phone(), phone()];
  const { momentId } = await tap(code, lost[0], "10:42:00");
  await Promise.all(lost.slice(1).map((d) => tap(code, d, "10:42:30")));
  const id = randomUUID();
  const helper = phone();
  await store.explain(db, momentId, helper, { id, text: " Undo it and you get zero. " });
  await store.explain(db, momentId, helper, { id, text: "sent twice" });
  for (const device of lost) {
    const { explanations } = await store.getMoment(db, momentId, device);
    assert.deepEqual(explanations.map((e) => [e.text, e.mine]), [["Undo it and you get zero.", false]]);
  }
});

test("nothing that leaves the server identifies a phone", async () => {
  const code = await newClass();
  const [me, other] = [phone(), phone()];
  const { momentId } = await tap(code, other, "10:42:00");
  await store.ask(db, momentId, other, "Why zero?");
  const id = randomUUID();
  await store.explain(db, momentId, other, { id, text: "Because." });
  await store.join(db, momentId, me);
  await store.setStatus(db, momentId, me, "got-it", id);
  const seen = JSON.stringify([
    await store.listDay(db, code, me, DAY),
    await store.getMoment(db, momentId, me),
    await store.examList(db, code, other),
    await store.afterClass(db, code, other),
    await store.enter(db, code, me),
    await store.news(db, [code], other),
    await store.preview(db, code, momentId),
  ]);
  assert.ok(!seen.includes(other));
  assert.ok(!seen.includes(me));
});

test("the exam list keeps what is still lost, and only mine", async () => {
  const code = await newClass();
  const me = phone();
  const one = await tap(code, me, "10:10:00");
  const two = await tap(code, me, "10:40:00");
  await tap(code, phone(), "10:55:00");
  await store.setStatus(db, one.momentId, me, "got-it");
  const { moments, done } = await store.examList(db, code, me);
  assert.deepEqual([moments, done].map((l) => l.map((m) => m.id)), [[two.momentId], [one.momentId]]);
  await assert.rejects(store.setStatus(db, one.momentId, phone(), "got-it"), { status: 403 });
});

test("everyone who was lost can say why, once each, and change it", async () => {
  const code = await newClass();
  const [me, other] = [phone(), phone()];
  const { momentId } = await tap(code, me, "10:42:00");
  await tap(code, other, "10:42:05");
  await assert.rejects(store.ask(db, momentId, phone(), "spam"), { status: 403 });
  await store.ask(db, momentId, me, "Why zero?");
  await later();
  await store.ask(db, momentId, other, "What is a determinant?");
  await store.ask(db, momentId, me, "Why does it have to be zero?");
  const seen = (await store.getMoment(db, momentId, other)).questions.map((q) => [q.text, q.mine]);
  assert.deepEqual(seen, [["Why does it have to be zero?", false], ["What is a determinant?", true]]);
  await store.undo(db, momentId, me);
  assert.equal((await store.getMoment(db, momentId, other)).questions.length, 1);
});

test("what is still unclear keeps the first question and opens the spot again", async () => {
  const code = await newClass();
  const [lost, helper] = [phone(), phone()];
  const { momentId } = await tap(code, lost, "10:42:00");
  await store.ask(db, momentId, lost, "Why zero?");
  await store.explain(db, momentId, helper, { id: randomUUID(), text: "Because." });
  const waiting = async () => (await store.afterClass(db, code, phone())).waiting.length;
  assert.deepEqual([(await store.getMoment(db, momentId, lost)).open, await waiting()], [false, 0]);

  await later();
  await store.ask(db, momentId, lost, "But why can't it be one?", true);
  const again = await store.getMoment(db, momentId, helper);
  assert.deepEqual(again.questions.map((q) => [q.text, q.followUp]), [["Why zero?", false], ["But why can't it be one?", true]]);
  assert.deepEqual([again.open, await waiting()], [true, 1]);

  await store.explain(db, momentId, phone(), { id: randomUUID(), text: "Then it could be undone." });
  assert.deepEqual([(await store.getMoment(db, momentId, helper)).open, await waiting()], [false, 0]);
  await store.setStatus(db, momentId, lost, "got-it");
  assert.equal((await store.getMoment(db, momentId, helper)).questions.length, 1);
});

test("everyone's photo of the board is kept, and mine comes first", async () => {
  const code = await newClass();
  const [first, me, other] = [phone(), phone(), phone()];
  const shoot = async (device: string, time: string, base64: string, id = randomUUID()) => {
    const photo = { mime: "image/png", base64 };
    return { id, ...(await store.tap(db, code, device, { id, at: at(time), day: DAY, photo }, NOW)) };
  };
  const pictures = async (device: string) => {
    const { photos, myPhoto } = await store.getMoment(db, momentId, device);
    const show = async (id: string) => (await store.getMedia(db, id)).base64;
    return [await Promise.all(photos.map(show)), myPhoto && (await show(myPhoto))];
  };
  const { momentId } = await shoot(first, "10:42:00", "AAAA");
  const mine = await shoot(me, "10:42:20", "BBBB");
  assert.deepEqual(await pictures(me), [["BBBB", "AAAA"], "BBBB"]);
  assert.deepEqual(await pictures(other), [["AAAA", "BBBB"], undefined]);
  await shoot(me, "10:42:20", "CCCC", mine.id);
  assert.deepEqual(await pictures(me), [["CCCC", "AAAA"], "CCCC"], "a new photo replaces my old one");
  await Promise.all(Array.from({ length: 10 }, () => shoot(phone(), "10:42:30", "DDDD")));
  assert.equal((await store.getMoment(db, momentId, me)).photos.length, 8);
});

test("two reports hide a rude question", async () => {
  const code = await newClass();
  const [author, one, two, third] = [phone(), phone(), phone(), phone()];
  const { momentId } = await tap(code, author, "10:42:00");
  await store.ask(db, momentId, author, "rude");
  const [{ id }] = (await store.getMoment(db, momentId, one)).questions;
  const left = async (d: string) => (await store.getMoment(db, momentId, d)).questions.length;
  await store.reportQuestion(db, id, one);
  assert.deepEqual([await left(one), await left(third)], [0, 1]);
  await store.reportQuestion(db, id, two);
  assert.equal(await left(third), 0);
});

test("someone who didn't tap can still join a moment, and leave it", async () => {
  const code = await newClass();
  const late = phone();
  const { momentId } = await tap(code, phone(), "10:42:00");
  await store.join(db, momentId, late);
  await store.join(db, momentId, late);
  const joined = await store.getMoment(db, momentId, late);
  assert.deepEqual([joined.count, joined.mine], [2, true]);
  assert.equal((await store.examList(db, code, late)).moments.length, 1);
  await store.undo(db, momentId, late);
  assert.equal((await store.getMoment(db, momentId, late)).count, 1);
  await assert.rejects(store.join(db, randomUUID(), late), { status: 404 });
});

test("whoever explains learns how many people it helped", async () => {
  const code = await newClass();
  const [helper, a, b, c] = [phone(), phone(), phone(), phone()];
  const { momentId } = await tap(code, a, "10:42:00");
  await Promise.all([tap(code, b, "10:42:10"), tap(code, c, "10:42:20")]);
  const [first, second] = [randomUUID(), randomUUID()];
  await store.explain(db, momentId, helper, { id: first, text: "Long version" });
  await store.explain(db, momentId, phone(), { id: second, text: "Short version" });
  assert.deepEqual(await store.setStatus(db, momentId, a, "got-it", second), { thanked: second });
  assert.deepEqual(await store.setStatus(db, momentId, a, "got-it", second), { thanked: undefined }, "one thanks per person");
  await store.setStatus(db, momentId, b, "got-it", second);
  await store.setStatus(db, momentId, c, "got-it", first);

  const seen = await store.getMoment(db, momentId, helper);
  assert.equal(seen.got, 3);
  assert.deepEqual(seen.explanations.map((e) => [e.id, e.helped]), [[second, 2], [first, 1]], "what helped most comes first");
  assert.equal((await store.afterClass(db, code, helper)).helped, 1);

  await store.setStatus(db, momentId, c, "lost");
  assert.equal((await store.afterClass(db, code, helper)).helped, 0, "still lost takes the thanks back");
  await store.join(db, momentId, helper);
  await assert.rejects(store.setStatus(db, momentId, helper, "got-it", first), { status: 403 }, "no thanking yourself");
  await assert.rejects(store.setStatus(db, momentId, c, "got-it", randomUUID()), { status: 404 });
});

test("news is what changed since I last looked", async () => {
  const code = await newClass();
  const [lost, helper] = [phone(), phone()];
  const { momentId } = await tap(code, lost, "10:42:00");
  await store.ask(db, momentId, lost, "Why zero?");
  const news = async (d: string) => {
    const [{ explained, thanks, waiting }] = await store.news(db, [code, "nothere"], d);
    return [explained, thanks, waiting];
  };
  assert.deepEqual([await news(lost), await news(helper)], [[0, 0, 0], [0, 0, 1]]);
  const id = randomUUID();
  await store.explain(db, momentId, helper, { id, text: "Because." });
  assert.deepEqual([await news(lost), await news(helper)], [[1, 0, 0], [0, 0, 0]]);
  assert.equal((await store.getMoment(db, momentId, lost)).fresh, true);
  await store.markSeen(db, momentId, lost);
  assert.deepEqual(await news(lost), [0, 0, 0]);
  await store.setStatus(db, momentId, lost, "got-it", id);
  assert.deepEqual(await news(helper), [0, 1, 0]);
  await store.markSeen(db, momentId, helper);
  assert.deepEqual(await news(helper), [0, 0, 0]);
});

test("a spot nobody explained is still offered after the next lecture", async () => {
  const code = await newClass();
  const [me, lost] = [phone(), phone()];
  const asked = await tap(code, lost, "10:42:00");
  await store.ask(db, asked.momentId, lost, "Why zero?");
  await tap(code, lost, "10:55:00"); // Without words there is nothing to explain.
  const next = { id: randomUUID(), at: "2027-01-07T10:10:00Z", day: "2027-01-07" };
  await store.tap(db, code, me, next, NOW + 2 * 86_400_000);
  const view = await store.afterClass(db, code, me);
  assert.equal(view.day, "2027-01-07");
  assert.deepEqual(view.days.map((d) => [d.day, d.count]), [["2027-01-07", 1], [DAY, 2]]);
  assert.deepEqual(view.waiting.map((m) => m.id), [asked.momentId]);
  assert.deepEqual((await store.afterClass(db, code, lost)).waiting, [], "my own spots aren't mine to explain");
  assert.equal((await store.afterClass(db, code, me, DAY)).moments.length, 2);
});

test("the exam list shows where the class got stuck most", async () => {
  const code = await newClass();
  const crowd = Array.from({ length: 4 }, phone);
  const big = await Promise.all(crowd.map((d) => tap(code, d, "10:10:00")));
  const small = await Promise.all(crowd.slice(0, 2).map((d) => tap(code, d, "10:40:00")));
  const single = await tap(code, crowd[0], "10:50:00");
  for (const { momentId } of [big[0], small[0], single]) await store.ask(db, momentId, crowd[0], "Why?");
  const { hardest } = await store.examList(db, code, phone());
  assert.deepEqual(hardest.map((m) => [m.id, m.count]), [[big[0].momentId, 4], [small[0].momentId, 2]]);
});

test("people are counted once per class, tapping or not", async () => {
  const code = await newClass();
  const me = phone();
  await store.enter(db, code, me);
  await store.enter(db, code, me);
  await tap(code, me, "10:42:00");
  await tap(code, phone(), "10:42:00");
  assert.equal((await store.listDay(db, code, me)).people, 2);
});

test("only the author can take back an explanation", async () => {
  const code = await newClass();
  const [lost, helper] = [phone(), phone()];
  const { momentId } = await tap(code, lost, "10:42:00");
  const id = randomUUID();
  await store.explain(db, momentId, helper, { id, text: "Wrong." });
  await store.setStatus(db, momentId, lost, "got-it", id);
  await assert.rejects(store.removeExplanation(db, id, lost), { status: 404 });
  await store.removeExplanation(db, id, helper);
  const after = await store.getMoment(db, momentId, lost);
  assert.deepEqual([after.explanations.length, after.status], [0, "got-it"]);
});

test("notifications go to the people who are still lost, then to the author", async () => {
  const code = await newClass();
  const [lost, got, helper] = [phone(), phone(), phone()];
  const { momentId } = await tap(code, lost, "10:42:00");
  await tap(code, got, "10:42:10");
  await store.ask(db, momentId, lost, "Why zero?");
  await store.setStatus(db, momentId, got, "got-it");
  const keys = { p256dh: "key", auth: "auth" };
  const address = (name: string) => `https://fcm.googleapis.com/fcm/send/${name}-${code}`;
  await push.subscribe(db, lost, { endpoint: address("lost"), keys });
  await push.subscribe(db, got, { endpoint: address("got"), keys });
  await push.subscribe(db, helper, { endpoint: address("helper"), keys });

  const sent: [string, string][] = [];
  const send: push.Send = async (target, notice) => void sent.push([target.endpoint, `${notice.title} ${notice.url}`]);
  const id = randomUUID();
  await store.explain(db, momentId, helper, { id, text: "Because." });
  await push.tellLost(db, momentId, helper, send);
  await store.setStatus(db, momentId, lost, "got-it", id);
  await push.tellAuthor(db, id, send);
  const url = `/c/${code}/m/${momentId}`;
  assert.deepEqual(sent, [
    [address("lost"), `A classmate explained it ${url}`],
    [address("helper"), `Someone gets it because of you ${url}`],
  ]);

  const gone: push.Send = async () => Promise.reject(Object.assign(new Error("gone"), { statusCode: 410 }));
  await store.setStatus(db, momentId, lost, "lost");
  await push.tellLost(db, momentId, helper, gone);
  assert.equal(await push.tellLost(db, momentId, helper, send), 0, "a dead address is forgotten");
});

test("notifications only go to real push services", async () => {
  const keys = { p256dh: "key", auth: "auth" };
  for (const endpoint of [
    "http://fcm.googleapis.com/x",
    "https://localhost/x",
    "https://evil-push.apple.com.example.org/x",
    "https://evilpush.apple.com/x",
    "nope",
    undefined,
  ]) {
    await assert.rejects(push.subscribe(db, phone(), { endpoint, keys }), { status: 400 }, String(endpoint));
  }
  await push.subscribe(db, phone(), { endpoint: "https://web.push.apple.com/x", keys });
});

test("a report hides an explanation for me, two hide it for everyone", async () => {
  const code = await newClass();
  const [me, other, third] = [phone(), phone(), phone()];
  const { momentId } = await tap(code, me, "10:42:00");
  const id = randomUUID();
  await store.explain(db, momentId, phone(), { id, text: "rude" });
  const left = async (d: string) => (await store.getMoment(db, momentId, d)).explanations.length;
  await store.report(db, id, me);
  await store.report(db, id, me);
  assert.deepEqual([await left(me), await left(third)], [0, 1]);
  await store.report(db, id, other);
  assert.equal(await left(third), 0);
});

test("bad input is refused", async () => {
  const code = await newClass();
  const me = phone();
  await assert.rejects(tap("nope", me, "10:42:00"), { status: 404 });
  await assert.rejects(tap(code, me, "23:00:00"), { status: 400 });
  await assert.rejects(
    store.tap(db, code, me, { id: randomUUID(), at: at("10:00:00"), day: "2027-01-09" }, NOW),
    { status: 400 },
  );
  await assert.rejects(store.createCourse(db, "   "), { status: 400 });
  const { momentId } = await tap(code, me, "10:42:00");
  await assert.rejects(store.explain(db, momentId, me, { id: randomUUID(), text: "  " }), { status: 400 });
  await assert.rejects(
    store.explain(db, momentId, me, { id: randomUUID(), photo: { mime: "image/svg+xml", base64: "" } }),
    { status: 400 },
  );
});

test("one network can start ten classes an hour, and others are not affected", async () => {
  const [mine, theirs] = [randomUUID(), randomUUID()];
  const tries = await Promise.allSettled(Array.from({ length: 14 }, () => store.createCourse(db, "Spam", mine)));
  assert.equal(tries.filter((t) => t.status === "fulfilled").length, store.MAX_CLASSES_PER_HOUR);
  await assert.rejects(store.createCourse(db, "Spam", mine), { status: 429 });
  assert.ok((await store.createCourse(db, "Real class", theirs)).code);
  await db.query("update class_starts set at = now() - interval '61 minutes' where who = $1", [mine]);
  assert.ok((await store.createCourse(db, "Later", mine)).code);
});

test("files stop at the daily limit, words don't", async () => {
  const code = await newClass();
  const { momentId } = await tap(code, phone(), "10:42:00");
  await db.query("insert into media (id, mime, base64) select 'fill-' || i, 'image/png', '' from generate_series(1, $1::int) i", [
    store.MAX_FILES_PER_DAY,
  ]);
  const photo = { mime: "image/png", base64: "AAAA" };
  await assert.rejects(store.explain(db, momentId, phone(), { id: randomUUID(), photo }), { status: 403 });
  const late = { id: randomUUID(), at: at("10:50:00"), day: DAY, photo };
  assert.ok((await store.tap(db, code, phone(), late, NOW)).momentId, "the tap is kept without its photo");
  await store.explain(db, momentId, phone(), { id: randomUUID(), text: "Words are fine." });
  await db.query("delete from media where id like 'fill-%'");
});
