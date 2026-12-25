// The portfolio document. Uploaded files arrive as data: URLs; they are pulled
// out of the document and served from /api/assets/:id so that visitors do not
// download the CV and every image just to see the desktop.
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";

const REPO_PATH = "content/portfolio-content.json";
const ASSET_PREFIX = "/api/assets/";
const DATA_URL = /^data:(image\/(?:png|jpeg|webp|gif|svg\+xml|x-icon|avif)|application\/pdf);base64,([A-Za-z0-9+/=]+)$/;

function mapStrings(value, fn) {
  if (typeof value === "string") return fn(value);
  if (Array.isArray(value)) return value.map((item) => mapStrings(item, fn));
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, mapStrings(item, fn)]));
  return value;
}

export function externalise(content) {
  const assets = new Map();
  const slim = mapStrings(content, (text) => {
    if (!text.startsWith("data:") || text.length < 2048) return text;
    const match = DATA_URL.exec(text);
    if (!match) return text;
    const id = createHash("sha256").update(text).digest("hex").slice(0, 24);
    assets.set(id, { mime: match[1], body: match[2] });
    return ASSET_PREFIX + id;
  });
  return { content: slim, assets };
}

const inline = (content, assets) =>
  mapStrings(content, (text) => {
    const asset = text.startsWith(ASSET_PREFIX) && assets.get(text.slice(ASSET_PREFIX.length));
    return asset ? `data:${asset.mime};base64,${asset.body}` : text;
  });

// ---------------------------------------------------------------- GitHub file
const githubReady = () => Boolean(process.env.GITHUB_TOKEN && process.env.GITHUB_REPOSITORY?.includes("/"));

async function github(init = {}, accept = "application/vnd.github+json") {
  return fetch(`https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}/contents/${REPO_PATH}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${process.env.GITHUB_TOKEN}`,
      Accept: accept,
      "Content-Type": "application/json",
      "User-Agent": "portfolio-api",
      "X-GitHub-Api-Version": "2022-11-28",
    },
  });
}

async function readRepoFile() {
  if (githubReady()) {
    // The raw media type has no 1 MB cap, unlike the base64 JSON response.
    const response = await github({}, "application/vnd.github.raw+json");
    if (response.status === 404) return null;
    if (!response.ok) throw new Error(`GitHub content request failed (${response.status}).`);
    return JSON.parse(await response.text());
  }
  for (const root of [process.cwd(), path.resolve(process.cwd(), "..", "..")]) {
    try {
      return JSON.parse(await readFile(path.join(root, REPO_PATH), "utf8"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  return null;
}

async function writeRepoFile(content, updatedAt) {
  if (!githubReady()) throw new Error("Nowhere to save: set DATABASE_URL (recommended) or GITHUB_TOKEN and GITHUB_REPOSITORY.");
  const current = await github();
  const sha = current.ok ? (await current.json()).sha : undefined;
  const response = await github({
    method: "PUT",
    body: JSON.stringify({
      message: "Update portfolio content from admin",
      content: Buffer.from(JSON.stringify({ content, updatedAt }, null, 2)).toString("base64"),
      ...(sha ? { sha } : {}),
    }),
  });
  if (!response.ok) throw new Error(`GitHub content save failed (${response.status}).`);
}

// ------------------------------------------------------------------ public API
async function storeInDb(db, content, updatedAt) {
  const slim = externalise(content);
  for (const [id, asset] of slim.assets) {
    await db.query("insert into assets (id, mime, body) values ($1, $2, $3) on conflict (id) do nothing", [id, asset.mime, asset.body]);
  }
  await db.query(
    `insert into content (id, data, updated_at) values ('live', $1::jsonb, $2)
     on conflict (id) do update set data = excluded.data, updated_at = excluded.updated_at`,
    [JSON.stringify(slim.content), updatedAt],
  );
  return slim.content;
}

export async function loadContent(db) {
  if (!db) {
    const saved = await readRepoFile();
    return saved?.content ? { content: externalise(saved.content).content, updatedAt: saved.updatedAt ?? null } : { content: null, updatedAt: null };
  }
  const [row] = await db.query("select data, updated_at from content where id = 'live'");
  if (row) return { content: row.data, updatedAt: new Date(row.updated_at).toISOString() };
  // First run against an empty database: adopt whatever the old admin saved.
  const saved = await readRepoFile().catch(() => null);
  if (!saved?.content) return { content: null, updatedAt: null };
  const updatedAt = saved.updatedAt ?? new Date().toISOString();
  return { content: await storeInDb(db, saved.content, updatedAt), updatedAt };
}

export async function saveContent(db, content) {
  const updatedAt = new Date().toISOString();
  if (db) return { content: await storeInDb(db, content, updatedAt), updatedAt };
  // The repo file is self-contained, so put the asset bodies back before saving.
  const previous = await readRepoFile();
  const assets = previous?.content ? externalise(previous.content).assets : new Map();
  await writeRepoFile(inline(content, assets), updatedAt);
  return { content: externalise(inline(content, assets)).content, updatedAt };
}

export async function loadAsset(db, id) {
  if (db) return (await db.query("select mime, body from assets where id = $1", [id]))[0] ?? null;
  const saved = await readRepoFile();
  return saved?.content ? (externalise(saved.content).assets.get(id) ?? null) : null;
}
