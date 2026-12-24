import assert from "node:assert/strict";
import { test } from "node:test";
import { Outbox, type QueuedTap, type SendResult } from "../lib/outbox.ts";

function setup(send: (tap: QueuedTap, box: Outbox) => Promise<SendResult> | SendResult) {
  const data = new Map<string, string>();
  const store = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v) };
  const takenBack: string[] = [];
  const box: Outbox = new Outbox({
    key: "taps",
    store,
    send: async (tap) => send(tap, box),
    takeBack: async (id) => void takenBack.push(id),
    changed: () => {},
  });
  return { box, takenBack };
}

const tap = (id: string): QueuedTap => ({ id, code: "abc", at: "2027-01-05T10:42:00Z", day: "2027-01-05" });
const ids = (box: Outbox) => box.all().map((t) => t.id);

test("without signal, taps wait in order and go out when it returns", async () => {
  let online = false;
  const got: string[] = [];
  const { box } = setup((t) => {
    if (!online) return { ok: false, retry: true };
    got.push(t.id);
    return { ok: true, momentId: "m" };
  });
  box.add(tap("1"));
  box.add(tap("2"));
  await box.flush();
  assert.deepEqual(ids(box), ["1", "2"]);
  online = true;
  await box.flush();
  assert.deepEqual([ids(box), got], [[], ["1", "2"]]);
});

test("a refused tap doesn't block the ones behind it", async () => {
  const { box } = setup((t) => (t.id === "bad" ? { ok: false, retry: false } : { ok: true, momentId: "m" }));
  box.add(tap("bad"));
  box.add(tap("good"));
  await box.flush();
  assert.deepEqual(ids(box), []);
});

test("undo while a tap is travelling takes it back from the server", async () => {
  const { box, takenBack } = setup((t, b) => {
    b.remove([t.id]);
    return { ok: true, momentId: "m-9" };
  });
  box.add(tap("1"));
  await box.flush();
  assert.deepEqual([ids(box), takenBack], [[], ["m-9"]]);
});

test("a photo added while a tap is travelling is sent too", async () => {
  const photos: (string | undefined)[] = [];
  const { box } = setup((t, b) => {
    photos.push(t.photo);
    if (!t.photo) b.setPhoto(t.id, "data:photo");
    return { ok: true, momentId: "m" };
  });
  box.add(tap("1"));
  await box.flush();
  assert.deepEqual([ids(box), photos], [[], [undefined, "data:photo"]]);
  assert.equal(box.setPhoto("1", "late"), false);
});

test("flushing twice at once sends each tap once", async () => {
  let sends = 0;
  const { box } = setup(async () => {
    sends++;
    await new Promise((r) => setTimeout(r, 5));
    return { ok: true, momentId: "m" };
  });
  box.add(tap("1"));
  await Promise.all([box.flush(), box.flush()]);
  assert.equal(sends, 1);
});
