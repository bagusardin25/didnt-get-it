import assert from "node:assert/strict";
import { test } from "node:test";
import { splitLectures } from "../lib/sessions.ts";

const at = (h: number, m: number) => ({ at: h * 60 + m });
const sizes = (moments: { at: number }[]) => splitLectures(moments).map((l) => l.length);

test("a morning lecture and an afternoon lab are two lectures", () => {
  assert.deepEqual(sizes([at(8, 10), at(9, 30), at(13, 5), at(13, 40)]), [2, 2]);
});

test("a long lecture with a quiet stretch stays one lecture", () => {
  assert.deepEqual(sizes([at(8, 0), at(10, 0), at(11, 30)]), [3]);
});

test("the order moments arrive in doesn't matter, and an empty day is fine", () => {
  assert.deepEqual(sizes([at(15, 0), at(8, 0), at(8, 20)]), [2, 1]);
  assert.deepEqual(splitLectures([]), []);
});
