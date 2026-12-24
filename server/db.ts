import { mkdir } from "node:fs/promises";
import { SCHEMA } from "./schema.ts";

export type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

export interface Db {
  query: Query;
  tx<T>(run: (query: Query) => Promise<T>): Promise<T>;
  close(): Promise<void>;
}

/** Real Postgres, for anything that is online. */
export async function connectPostgres(url: string, max = 3): Promise<Db> {
  const { default: postgres } = await import("postgres");
  const sql = postgres(url, { max, idle_timeout: 20, prepare: false, onnotice: () => {} });
  await sql.begin(async (tx) => {
    // Two servers starting at once must not create the tables at the same time.
    await tx.unsafe("select pg_advisory_xact_lock(727274)");
    await tx.unsafe(SCHEMA);
  });
  return {
    query: async (text, params = []) => (await sql.unsafe(text, params as never[])) as never,
    tx: (run) =>
      sql.begin((tx) => run(async (text, params = []) => (await tx.unsafe(text, params as never[])) as never)) as never,
    close: () => sql.end(),
  };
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
