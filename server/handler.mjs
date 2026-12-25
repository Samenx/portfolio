// The whole API as one fetch-style handler. Vercel, Netlify, the Express server
// and the Vite dev server all mount this same function.
import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { loadAsset, loadContent, saveContent } from "./content.mjs";
import { getDb } from "./db.mjs";

const COOKIE = "samen_admin";
const SESSION_SECONDS = 60 * 60 * 12;
const MAX_BODY = 8 * 1024 * 1024;

class HttpError extends Error {
  constructor(status, message, code) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

const json = (value, init = {}) =>
  new Response(JSON.stringify(value), {
    ...init,
    headers: { "Content-Type": "application/json", "Cache-Control": "no-store", ...init.headers },
  });

// ------------------------------------------------------------------- sessions
const production = () => process.env.NODE_ENV === "production" || Boolean(process.env.VERCEL || process.env.NETLIFY);

function adminPassword() {
  if (process.env.ADMIN_PASSWORD) return process.env.ADMIN_PASSWORD;
  if (production()) throw new HttpError(500, "ADMIN_PASSWORD is not configured.");
  return "2005"; // local development only
}

function sign(value) {
  const secret = process.env.ADMIN_SESSION_SECRET || (production() ? "" : "local-development-only");
  if (!secret) throw new HttpError(500, "ADMIN_SESSION_SECRET is not configured.");
  return createHmac("sha256", secret).update(value).digest("base64url");
}

const digest = (value) => createHash("sha256").update(value).digest();
const same = (a, b) => timingSafeEqual(digest(a), digest(b));

function isAdmin(request) {
  const raw = request.headers.get("cookie")?.split(/;\s*/).find((part) => part.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1);
  const [expires, signature] = raw?.split(".") ?? [];
  if (!expires || !signature || !(Number(expires) > Date.now() / 1000)) return false;
  return same(signature, sign(expires));
}

function requireAdmin(request) {
  if (!isAdmin(request)) throw new HttpError(401, "Administrator sign-in required.");
}

function sessionCookie(request, value, maxAge) {
  const secure = new URL(request.url).protocol === "https:" || request.headers.get("x-forwarded-proto") === "https";
  return `${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure ? "; Secure" : ""}`;
}

// ----------------------------------------------------------------- validation
async function body(request) {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY) throw new HttpError(413, "That is too large.");
  const value = await request.json().catch(() => null);
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new HttpError(400, "A JSON object is required.");
  if (value.website) throw new HttpError(400, "Rejected."); // honeypot: hidden from humans
  return value;
}

function text(value, label, max, { optional = false } = {}) {
  // eslint-disable-next-line no-control-regex
  const clean = typeof value === "string" ? value.replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, "").trim() : "";
  if (!clean && !optional) throw new HttpError(400, `${label} is required.`);
  if (clean.length > max) throw new HttpError(400, `${label} must be ${max} characters or fewer.`);
  return clean;
}

function rowId(value) {
  if (!/^\d{1,15}$/.test(value)) throw new HttpError(404, "Not found.");
  return value;
}

// -------------------------------------------------------------- rate limiting
const memory = new Map();

/** Throws once `who` has done `kind` more than `max` times in `seconds`. */
async function limit(db, request, kind, max, seconds) {
  const ip = request.headers.get("x-real-ip") || request.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
  // Only a salted hash is kept, never the address itself.
  const who = createHmac("sha256", process.env.ADMIN_SESSION_SECRET || "local").update(ip).digest("base64url").slice(0, 22);
  let count;
  if (db) {
    await db.query("delete from rate_events where at < now() - interval '1 day'");
    [{ count }] = await db.query(
      "select count(*)::int as count from rate_events where kind = $1 and who = $2 and at > now() - make_interval(secs => $3)",
      [kind, who, seconds],
    );
    if (count < max) await db.query("insert into rate_events (kind, who) values ($1, $2)", [kind, who]);
  } else {
    const key = `${kind}:${who}`;
    const recent = (memory.get(key) ?? []).filter((at) => at > Date.now() - seconds * 1000);
    count = recent.length;
    if (count < max) recent.push(Date.now());
    memory.set(key, recent);
  }
  if (count >= max) throw new HttpError(429, "Too many attempts. Take a coffee break and try again shortly.", "rate_limited");
}

// --------------------------------------------------------------------- routes
const AVATARS = new Set(["duck", "chess", "fish", "car", "guitar", "rocket", "cat", "flower"]);
// lowerWins: the score is a time in seconds.
const GAMES = {
  "mines-beginner": { lowerWins: true, min: 1, max: 999 },
  "mines-intermediate": { lowerWins: true, min: 5, max: 999 },
  "mines-expert": { lowerWins: true, min: 20, max: 999 },
  snake: { lowerWins: false, min: 1, max: 3000 },
};

function needDb(db) {
  if (!db) throw new HttpError(503, "No database is connected.", "no_database");
  return db;
}

const noLinks = (value) => {
  if (/https?:\/\/|www\.|\[url/i.test(value)) throw new HttpError(400, "Links are not allowed here, sorry. Spam bots ruined it for everyone.");
  return value;
};

const routes = [
  ["GET", /^\/health$/, async ({ db }) => json({ ok: true, database: db?.kind ?? "none" })],

  // Portfolio document
  ["GET", /^\/portfolio$/, async ({ db }) => json(await loadContent(db))],
  ["PUT", /^\/portfolio$/, async ({ db, request }) => {
    requireAdmin(request);
    const { content } = await body(request);
    if (!content || typeof content !== "object" || Array.isArray(content)) throw new HttpError(400, "A portfolio content object is required.");
    return json(await saveContent(db, content));
  }],
  ["GET", /^\/assets\/([a-f0-9]{24})$/, async ({ db, params }) => {
    const asset = await loadAsset(db, params[0]);
    if (!asset) throw new HttpError(404, "Not found.");
    return new Response(Buffer.from(asset.body, "base64"), {
      headers: {
        "Content-Type": asset.mime,
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
        ...(asset.mime === "image/svg+xml" ? { "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox" } : {}),
      },
    });
  }],

  // Administrator session
  ["GET", /^\/admin\/session$/, async ({ request }) => json({ authenticated: Boolean(request.headers.get("cookie")?.includes(COOKIE)) && isAdmin(request) })],
  ["POST", /^\/admin\/login$/, async ({ db, request }) => {
    await limit(db, request, "login", 8, 900);
    const { password } = await body(request);
    if (typeof password !== "string" || !same(password, adminPassword())) throw new HttpError(401, "Invalid administrator password.");
    const expires = String(Math.floor(Date.now() / 1000) + SESSION_SECONDS);
    return json({ authenticated: true }, { headers: { "Set-Cookie": sessionCookie(request, `${expires}.${sign(expires)}`, SESSION_SECONDS) } });
  }],
  ["POST", /^\/admin\/logout$/, async ({ request }) => json({ authenticated: false }, { headers: { "Set-Cookie": sessionCookie(request, "", 0) } })],

  // Guestbook
  ["GET", /^\/guestbook$/, async ({ db }) => json({ entries: await needDb(db).query('select id::text, name, message, avatar, reply, created_at as "createdAt" from guestbook order by guestbook.id desc limit 200') })],
  ["POST", /^\/guestbook$/, async ({ db, request }) => {
    needDb(db);
    const input = await body(request);
    const name = noLinks(text(input.name, "Name", 40));
    const message = noLinks(text(input.message, "Message", 500));
    await limit(db, request, "guestbook", 4, 3600);
    const [entry] = await db.query(
      'insert into guestbook (name, message, avatar) values ($1, $2, $3) returning id::text, name, message, avatar, reply, created_at as "createdAt"',
      [name, message, AVATARS.has(input.avatar) ? input.avatar : "duck"],
    );
    return json({ entry }, { status: 201 });
  }],
  ["PATCH", /^\/guestbook\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    const { reply } = await body(request);
    await needDb(db).query("update guestbook set reply = $2 where id = $1", [rowId(params[0]), text(reply, "Reply", 500, { optional: true }) || null]);
    return json({ ok: true });
  }],
  ["DELETE", /^\/guestbook\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    await needDb(db).query("delete from guestbook where id = $1", [rowId(params[0])]);
    return json({ ok: true });
  }],

  // Contact inbox
  ["POST", /^\/messages$/, async ({ db, request }) => {
    needDb(db);
    const input = await body(request);
    const row = [text(input.name, "Name", 80), text(input.email, "E-mail", 160), text(input.subject, "Subject", 160, { optional: true }), text(input.body, "Message", 5000)];
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(row[1])) throw new HttpError(400, "That e-mail address does not look right.");
    await limit(db, request, "message", 5, 3600);
    await db.query("insert into messages (name, email, subject, body) values ($1, $2, $3, $4)", row);
    return json({ ok: true }, { status: 201 });
  }],
  ["GET", /^\/messages$/, async ({ db, request }) => {
    requireAdmin(request);
    return json({ messages: await needDb(db).query('select id::text, name, email, subject, body, read, created_at as "createdAt" from messages order by messages.id desc limit 500') });
  }],
  ["PATCH", /^\/messages\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    const { read } = await body(request);
    await needDb(db).query("update messages set read = $2 where id = $1", [rowId(params[0]), Boolean(read)]);
    return json({ ok: true });
  }],
  ["DELETE", /^\/messages\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    await needDb(db).query("delete from messages where id = $1", [rowId(params[0])]);
    return json({ ok: true });
  }],

  // High scores
  ["GET", /^\/scores\/([a-z-]+)$/, async ({ db, params }) => {
    const game = Object.hasOwn(GAMES, params[0]) && GAMES[params[0]];
    if (!game) throw new HttpError(404, "Unknown game.");
    return json({ scores: await needDb(db).query(`select name, score, created_at as "createdAt" from scores where game = $1 order by score ${game.lowerWins ? "asc" : "desc"}, id asc limit 10`, [params[0]]) });
  }],
  ["POST", /^\/scores\/([a-z-]+)$/, async ({ db, request, params }) => {
    const game = Object.hasOwn(GAMES, params[0]) && GAMES[params[0]];
    if (!game) throw new HttpError(404, "Unknown game.");
    needDb(db);
    const input = await body(request);
    const score = Number(input.score);
    if (!Number.isInteger(score) || score < game.min || score > game.max) throw new HttpError(400, "That score is not possible.");
    const name = noLinks(text(input.name, "Name", 24));
    await limit(db, request, "score", 20, 3600);
    await db.query("insert into scores (game, name, score) values ($1, $2, $3)", [params[0], name, score]);
    return json({ ok: true }, { status: 201 });
  }],

  // Paint gallery: public only after the administrator approves
  ["GET", /^\/drawings$/, async ({ db, request, url }) => {
    const all = url.searchParams.has("all");
    if (all) requireAdmin(request);
    return json({ drawings: await needDb(db).query(`select id::text, title, artist, approved, created_at as "createdAt" from drawings ${all ? "" : "where approved"} order by drawings.id desc limit 100`) });
  }],
  ["GET", /^\/drawings\/([^/]+)\.png$/, async ({ db, request, params }) => {
    const [row] = await needDb(db).query("select png, approved from drawings where id = $1", [rowId(params[0])]);
    if (!row || (!row.approved && !isAdmin(request))) throw new HttpError(404, "Not found.");
    return new Response(Buffer.from(row.png, "base64"), {
      headers: { "Content-Type": "image/png", "X-Content-Type-Options": "nosniff", "Cache-Control": row.approved ? "public, max-age=3600" : "no-store" },
    });
  }],
  ["POST", /^\/drawings$/, async ({ db, request }) => {
    needDb(db);
    const input = await body(request);
    const match = typeof input.png === "string" && /^data:image\/png;base64,(iVBORw0KGgo[A-Za-z0-9+/=]+)$/.exec(input.png);
    if (!match) throw new HttpError(400, "A PNG image is required.");
    if (match[1].length > 700_000) throw new HttpError(413, "That masterpiece is too large.");
    const title = noLinks(text(input.title, "Title", 60));
    const artist = noLinks(text(input.artist, "Artist", 40));
    await limit(db, request, "drawing", 3, 3600);
    await db.query("insert into drawings (title, artist, png) values ($1, $2, $3)", [title, artist, match[1]]);
    return json({ ok: true, pending: true }, { status: 201 });
  }],
  ["PATCH", /^\/drawings\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    const { approved } = await body(request);
    await needDb(db).query("update drawings set approved = $2 where id = $1", [rowId(params[0]), Boolean(approved)]);
    return json({ ok: true });
  }],
  ["DELETE", /^\/drawings\/([^/]+)$/, async ({ db, request, params }) => {
    requireAdmin(request);
    await needDb(db).query("delete from drawings where id = $1", [rowId(params[0])]);
    return json({ ok: true });
  }],

  // Hit counter
  ["GET", /^\/visits$/, async ({ db }) => json({ visits: Number((await needDb(db).query("select value from counters where name = 'visits'"))[0]?.value ?? 0) })],
  ["POST", /^\/visits$/, async ({ db }) => {
    const [{ value }] = await needDb(db).query("insert into counters (name, value) values ('visits', 1) on conflict (name) do update set value = counters.value + 1 returning value");
    return json({ visits: Number(value) });
  }],
];

function routePath(url) {
  // vercel.json forwards the original path as a query parameter.
  const forwarded = url.searchParams.get("__path");
  if (forwarded !== null) return `/${forwarded.replace(/^\/+/, "")}`;
  return url.pathname.replace(/^\/\.netlify\/functions\/api/, "").replace(/^\/api(?=\/|$)/, "").replace(/\/$/, "") || "/";
}

export default async function handler(request) {
  try {
    const url = new URL(request.url);
    const pathname = routePath(url);
    let known = false;
    for (const [method, pattern, run] of routes) {
      const match = pattern.exec(pathname);
      if (!match) continue;
      known = true;
      if (method !== request.method) continue;
      return await run({ request, url, params: match.slice(1), db: await getDb() });
    }
    throw known ? new HttpError(405, "Method not allowed.") : new HttpError(404, "Not found.");
  } catch (error) {
    if (error instanceof HttpError) return json({ message: error.message, code: error.code }, { status: error.status });
    console.error(error);
    return json({ message: "Something went wrong on the server." }, { status: 500 });
  }
}
