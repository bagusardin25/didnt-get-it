import { createHash } from "node:crypto";
import { mkdir } from "node:fs/promises";
import { SCHEMA } from "./schema.ts";

export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

export interface Db {
  query: Query;
  tx<T>(run: (query: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Changes whenever the tables do. */
const VERSION = createHash("sha256").update(SCHEMA).digest("hex").slice(0, 16);
const TRIES = 12;

async function isCurrent(query: Query): Promise<boolean> {
  const [{ exists }] = await query<{ exists: boolean }>("select to_regclass('settings') is not null as exists");
  if (!exists) return false;
  const [saved] = await query<{ value: string }>("select value from settings where key = 'schema'");
  return saved?.value === VERSION;
}

/**
 * Creating tables locks them, even when nothing is left to create, and servers start exactly when a whole class
 * shows up. So this only runs after the tables changed. It gives up quickly on a busy table and tries again,
 * instead of making phones wait.
 */
async function updateTables(db: Pick<Db, "query" | "tx">) {
  for (let attempt = 1; !(await isCurrent(db.query)); attempt++) {
    try {
      await db.tx(async (query) => {
        await query("set local lock_timeout = '300ms'");
        // Two servers starting at once must not create the tables at the same time.
        await query("select pg_advisory_xact_lock(727274)");
        if (await isCurrent(query)) return;
        await query(SCHEMA);
        await query("insert into settings (key, value) values ('schema', $1) on conflict (key) do update set value = excluded.value", [
          VERSION,
        ]);
      });
    } catch (error) {
      const { code } = error as { code?: string };
      const busy = code === "55P03" || code === "40P01";
      if (!busy || attempt >= TRIES) throw error;
      await new Promise((resolve) => setTimeout(resolve, 50 + Math.random() * 100 * attempt));
    }
  }
}

/** Real Postgres, for anything that is online. */
export async function connectPostgres(url: string, max = 3): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max, idle_timeout: 20, prepare: false, onnotice: () => {} });
  const db: Db = {
    query: async (text, params = []) => (await sql.unsafe(text, params as never[])) as never,
    tx: (run) =>
      sql.begin((tx) => run(async (text, params = []) => (await tx.unsafe(text, params as never[])) as never)) as never,
    close: () => sql.end(),
  };
  await updateTables(db).catch(async (error) => {
    await db.close();
    throw error;
  });
  return db;
}

/** Postgres inside this process, for development and tests. */
export async function openLocal(dataDir: string): Promise<Db> {
  const { PGlite } = await import("@electric-sql/pglite");
  const pg = new PGlite(dataDir);
  await pg.exec(SCHEMA);
  return {
    query: async (text, params) => (await pg.query(text, params)).rows as never,
    tx: (run) => pg.transaction((tx) => run(async (text, params) => (await tx.query(text, params)).rows as never)),
    close: () => pg.close(),
  };
}

const shared = globalThis as unknown as { didntGetItDb?: Promise<Db> };

export function getDb(): Promise<Db> {
  shared.didntGetItDb ??= open().catch((error) => {
    shared.didntGetItDb = undefined;
    throw error;
  });
  return shared.didntGetItDb;
}

async function open(): Promise<Db> {
  const url = process.env.DATABASE_URL;
  if (url) return connectPostgres(url);
  if (process.env.NODE_ENV === "production" && process.env.LOCAL_DB !== "1") {
    throw new Error("DATABASE_URL is not set");
  }
  await mkdir(".data", { recursive: true });
  return openLocal(".data/pg");
}
