// One tiny data layer, two engines, same SQL:
//   DATABASE_URL set      -> hosted Postgres (Neon, Supabase, Render, ...)
//   otherwise, on a real machine -> PGlite, an embedded Postgres in ./.data
//   otherwise (serverless with no DATABASE_URL) -> null, callers degrade
import { mkdirSync } from "node:fs";
import path from "node:path";

const MIGRATIONS = [
  `create table if not exists content (
     id text primary key,
     data jsonb not null,
     updated_at timestamptz not null default now()
   )`,
  `create table if not exists assets (
     id text primary key,
     mime text not null,
     body text not null,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists guestbook (
     id bigint generated always as identity primary key,
     name text not null,
     message text not null,
     avatar text not null default 'duck',
     reply text,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists messages (
     id bigint generated always as identity primary key,
     name text not null,
     email text not null,
     subject text not null default '',
     body text not null,
     read boolean not null default false,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists scores (
     id bigint generated always as identity primary key,
     game text not null,
     name text not null,
     score integer not null,
     created_at timestamptz not null default now()
   )`,
  `create index if not exists scores_game_idx on scores (game, score)`,
  `create table if not exists drawings (
     id bigint generated always as identity primary key,
     title text not null,
     artist text not null,
     png text not null,
     approved boolean not null default false,
     created_at timestamptz not null default now()
   )`,
  `create table if not exists counters (
     name text primary key,
     value bigint not null default 0
   )`,
  `create table if not exists rate_events (
     kind text not null,
     who text not null,
     at timestamptz not null default now()
   )`,
  `create index if not exists rate_events_idx on rate_events (kind, who, at)`,
];

async function connect() {
  const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
  if (url) {
    const { default: pg } = await import("pg");
    const pool = new pg.Pool({ connectionString: url, max: 3, idleTimeoutMillis: 10_000 });
    // An idle client dropping its connection must not take the process down.
    pool.on("error", (error) => console.error("postgres pool:", error.message));
    return { kind: "postgres", query: async (text, params) => (await pool.query(text, params)).rows };
  }
  if (process.env.VERCEL || process.env.NETLIFY) return null;

  // Indirect specifier keeps serverless bundlers from shipping the 20 MB engine.
  const engine = "@electric-sql/pglite";
  const { PGlite } = await import(/* @vite-ignore */ engine);
  const dir = process.env.LOCAL_DB_DIR || path.resolve(process.cwd(), ".data", "pg");
  if (!dir.startsWith("memory://")) mkdirSync(dir, { recursive: true });
  const lite = await PGlite.create(dir);
  return { kind: "pglite", query: async (text, params) => (await lite.query(text, params)).rows };
}

let ready;

/** Resolves to `{ kind, query }`, or null when no database is available. */
export function getDb() {
  ready ??= connect()
    .then(async (db) => {
      if (db) for (const statement of MIGRATIONS) await db.query(statement);
      return db;
    })
    .catch((error) => {
      ready = undefined; // let the next request retry
      throw error;
    });
  return ready;
}
