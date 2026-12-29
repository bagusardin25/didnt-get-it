import assert from "node:assert/strict";
import { test } from "node:test";
import { studyList } from "../lib/study-list.ts";
import type { DayView, Moment } from "../lib/types.ts";

const spot = (change: Partial<Moment>): Moment => ({
  id: "m",
  at: 10 * 60 + 42,
  count: 2,
  got: 0,
  mine: true,
  status: "lost",
  questions: [],
  photos: [],
  taps: [],
  open: true,
  explanations: [],
  ...change,
});
const explained = { id: "e", mine: false, helped: 0, helpedMe: false };

test("the study list keeps my words, the explanation, and a link to what isn't text", () => {
  const lecture = { title: "", label: "", heading: "Mon, 5 Jan", start: 0, end: 0 };
  const lost: DayView[] = [
    {
      lecture,
      moments: [
        spot({
          id: "one",
          questions: [
            { id: "a", text: "Left formula?", mine: false },
            { id: "b", text: "Right graph?", mine: true },
            { id: "c", text: "Why does it bend?", mine: true, followUp: true },
          ],
          explanations: [{ ...explained, text: "Read it\n\nleft to right.", voice: "/v" }],
        }),
        spot({ id: "two", at: 11 * 60 + 3 }),
      ],
    },
  ];
  assert.equal(
    studyList("Statistics", lost, (id) => `https://x/${id}`),
    [
      "Statistics: what I still have to study",
      "",
      "Mon, 5 Jan",
      "- 10:42 Right graph?",
      "  Explained: Read it",
      "  left to right.",
      "  Still unclear: Why does it bend?",
      "  Photos and voice: https://x/one",
      "- 11:03 (no words yet)",
    ].join("\n"),
  );
});
