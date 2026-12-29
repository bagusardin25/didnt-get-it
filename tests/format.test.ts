import assert from "node:assert/strict";
import { test } from "node:test";
import { durationText, headline } from "../lib/format.ts";
import type { Question } from "../lib/types.ts";

const ask = (text: string, mine = false, followUp = false): Question => ({ id: text, text, mine, followUp });

test("my own words come before a classmate's, and a follow-up never does", () => {
  const classmate = ask("Left formula?");
  assert.equal(headline({ questions: [] }), undefined);
  assert.equal(headline({ questions: [classmate, ask("Units?")] }), "Left formula?");
  assert.equal(headline({ questions: [classmate, ask("Right graph?", true)] }), "Right graph?");
  assert.equal(headline({ questions: [classmate, ask("But why?", true, true)] }), "Left formula?");
});

test("durationText formats voice lengths and handles non-finite browser values", () => {
  assert.equal(durationText(0), "0:00");
  assert.equal(durationText(-5), "0:00");
  assert.equal(durationText(Number.POSITIVE_INFINITY), "0:00");
  assert.equal(durationText(8.4), "0:08");
  assert.equal(durationText(60), "1:00");
});
