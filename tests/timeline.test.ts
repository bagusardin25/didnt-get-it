import assert from "node:assert/strict";
import { test } from "node:test";
import { timelinePoints } from "../lib/timeline.ts";
import type { Moment } from "../lib/types.ts";

const moment = (id: string, at: number, count: number): Moment => ({
  id,
  at,
  count,
  got: 0,
  mine: false,
  status: "lost",
  questions: [],
  open: true,
  photos: [],
  taps: [],
  explanations: [],
});

test("timelinePoints sorts moments, scales heights to the peak, and separates close taps", () => {
  const points = timelinePoints({ start: 600, end: 675 }, [
    moment("c", 663, 7),
    moment("a", 612, 5),
    moment("b", 613, 12),
  ]);

  assert.deepEqual(
    points.map((p) => p.moment.id),
    ["a", "b", "c"],
  );
  assert.equal(points[1].height, 1);
  assert.ok(points[0].height < points[1].height);
  assert.ok(points[1].percent - points[0].percent >= 8.9);
  assert.ok(points[0].percent >= 6 && points[2].percent <= 94);
});
