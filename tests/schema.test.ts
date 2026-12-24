import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { SCHEMA } from "../server/schema.ts";

test("words from before are moved once, and don't come back after someone removes them", async () => {
  const pg = new PGlite("memory://");
  await pg.exec(SCHEMA);
  const [moment, device] = [randomUUID(), randomUUID()];
  await pg.exec("delete from settings where key = 'moved-questions'");
  await pg.query("insert into courses (code, name) values ('abc', 'Old class')");
  await pg.query("insert into moments (id, course, day, at, words, words_by) values ($1, 'abc', '2026-12-24', now(), 'Why?', $2)", [
    moment,
    device,
  ]);
  await pg.query("insert into members (moment_id, device) values ($1, $2)", [moment, device]);

  await pg.exec(SCHEMA);
  const count = async (table: string) => (await pg.query<{ n: number }>(`select count(*)::int as n from ${table}`)).rows[0].n;
  assert.deepEqual([await count("questions"), await count("phones")], [1, 1]);

  await pg.exec("delete from questions");
  await pg.exec(SCHEMA);
  assert.equal(await count("questions"), 0);
  await pg.close();
});
