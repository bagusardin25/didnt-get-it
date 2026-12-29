import assert from "node:assert/strict";
import { test } from "node:test";
import { Listeners } from "../lib/listeners.ts";

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

test("telling everyone resolves once they show the change", async () => {
  const listeners = new Listeners();
  const shown: string[] = [];
  listeners.add(async () => {
    await wait(20);
    shown.push("page");
  });
  listeners.add(() => {
    throw new Error("a broken one must not stop the others");
  });
  await listeners.tell();
  assert.deepEqual(shown, ["page"]);
});

test("a page that never catches up doesn't hold anyone forever", async () => {
  const listeners = new Listeners();
  listeners.add(() => new Promise(() => {}));
  const began = performance.now();
  await listeners.tell(30);
  assert.ok(performance.now() - began < 1000);
});
