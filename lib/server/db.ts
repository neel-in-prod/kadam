import { neon } from "@neondatabase/serverless";
import { SCHEMA } from "./schema";

type Row = Record<string, unknown>;
type Query = (sql: string, params: unknown[]) => Promise<Row[]>;

// Kept on globalThis, because each route is bundled on its own and the test database allows one connection.
const shared = globalThis as { kadamDb?: Promise<Query> };

/** Neon when DATABASE_URL is set. Otherwise a test database in a folder on this computer. */
async function connect(): Promise<Query> {
  const url = process.env.DATABASE_URL;
  if (url) {
    const sql = neon(url);
    return (text, params) => sql.query(text, params) as Promise<Row[]>;
  }
  if (process.env.VERCEL) throw new Error("DATABASE_URL is missing");
  const { PGlite } = await import("@electric-sql/pglite");
  const local = new PGlite(process.env.KADAM_TEST_DB ?? ".data");
  for (const statement of SCHEMA) await local.query(statement);
  return async (text, params) => (await local.query<Row>(text, params)).rows;
}

export async function query<T = Row>(sql: string, params: unknown[] = []): Promise<T[]> {
  shared.kadamDb ??= connect().catch((error) => {
    shared.kadamDb = undefined; // so the next request tries again
    throw error;
  });
  return (await (await shared.kadamDb)(sql, params)) as T[];
}
