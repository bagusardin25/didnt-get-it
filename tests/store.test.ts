import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { after, before, test } from "node:test";
import { connectPostgres, openLocal, type Db } from "../server/db.ts";
import * as store from "../server/store.ts";

let db: Db;
const DAY = "2027-01-05";
const NOW = Date.parse("2027-01-05T12:00:00Z");
const at = (time: string) => `2027-01-05T${time}Z`;
const phone = () => randomUUID();
const tap = (code: string, device: string, time: string, id = randomUUID()) =>
  store.tap(db, code, device, { id, at: at(time), day: DAY }, NOW);

before(async () => {
  // Set TEST_DATABASE_URL to run the same rules on a Postgres server.
  const url = process.env.TEST_DATABASE_URL;
  db = url ? await connectPostgres(url, 1) : await openLocal("memory://");
});
after(() => db.close());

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
  await store.setWords(db, momentId, other, "Why zero?");
  await store.explain(db, momentId, other, { id: randomUUID(), text: "Because." });
  const seen = JSON.stringify([
    await store.listDay(db, code, me, DAY),
    await store.getMoment(db, momentId, me),
    await store.listStillLost(db, code, other),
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
  const { moments } = await store.listStillLost(db, code, me);
  assert.deepEqual(moments.map((m) => m.id), [two.momentId]);
  await assert.rejects(store.setStatus(db, one.momentId, phone(), "got-it"), { status: 403 });
});

test("only someone who was lost can describe a moment, and the first words stay", async () => {
  const code = await newClass();
  const [me, other] = [phone(), phone()];
  const { momentId } = await tap(code, me, "10:42:00");
  await tap(code, other, "10:42:05");
  await assert.rejects(store.setWords(db, momentId, phone(), "spam"), { status: 403 });
  await store.setWords(db, momentId, me, "Why zero?");
  await assert.rejects(store.setWords(db, momentId, other, "mine"), { status: 403 });
  assert.equal((await store.getMoment(db, momentId, other)).words, "Why zero?");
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
