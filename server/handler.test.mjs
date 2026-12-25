import assert from "node:assert/strict";
import test from "node:test";

delete process.env.DATABASE_URL;
delete process.env.POSTGRES_URL;
delete process.env.GITHUB_TOKEN;
process.env.LOCAL_DB_DIR = "memory://";
process.env.ADMIN_PASSWORD = "test-password";
process.env.ADMIN_SESSION_SECRET = "test-secret";
const { default: handler } = await import("./handler.mjs");
const { externalise } = await import("./content.mjs");

let cookie = "";
let ip = "1.1.1.1";
async function call(method, path, body, { admin = false } = {}) {
  const response = await handler(new Request(`http://localhost${path}`, {
    method,
    headers: { "Content-Type": "application/json", "x-real-ip": ip, ...(admin ? { cookie } : {}) },
    ...(body ? { body: JSON.stringify(body) } : {}),
  }));
  const type = response.headers.get("content-type");
  return { status: response.status, headers: response.headers, data: type?.includes("json") ? await response.json() : await response.arrayBuffer() };
}

test("seeds from the repository file and moves uploads out of the document", async () => {
  const { status, data } = await call("GET", "/api/portfolio");
  assert.equal(status, 200);
  assert.ok(data.content.projects.length > 0);
  assert.match(data.content.cv.src, /^\/api\/assets\/[a-f0-9]{24}$/);
  assert.ok(JSON.stringify(data).length < 60_000);
  const cv = await call("GET", data.content.cv.src);
  assert.equal(cv.headers.get("content-type"), "application/pdf");
  assert.equal(Buffer.from(cv.data).subarray(0, 4).toString(), "%PDF");
});

test("admin routes need a valid session", async () => {
  for (const [method, path] of [["PUT", "/api/portfolio"], ["GET", "/api/messages"], ["DELETE", "/api/guestbook/1"], ["PATCH", "/api/drawings/1"], ["GET", "/api/drawings?all"]]) {
    assert.equal((await call(method, path, method === "GET" ? undefined : { content: {} })).status, 401, path);
  }
  cookie = "samen_admin=9999999999.forged";
  assert.equal((await call("GET", "/api/messages", undefined, { admin: true })).status, 401);
  assert.equal((await call("POST", "/api/admin/login", { password: "wrong" })).status, 401);
  const login = await call("POST", "/api/admin/login", { password: "test-password" });
  assert.equal(login.status, 200);
  cookie = login.headers.get("set-cookie").split(";")[0];
  assert.deepEqual((await call("GET", "/api/admin/session", undefined, { admin: true })).data, { authenticated: true });
});

test("saving round-trips, keeping uploaded files", async () => {
  const before = (await call("GET", "/api/portfolio")).data.content;
  before.about.title = "Changed";
  assert.equal((await call("PUT", "/api/portfolio", { content: before }, { admin: true })).status, 200);
  const after = (await call("GET", "/api/portfolio")).data.content;
  assert.equal(after.about.title, "Changed");
  assert.equal((await call("GET", after.cv.src)).status, 200);
});

test("guestbook: sign, reject links and bots, reply, delete", async () => {
  assert.equal((await call("POST", "/api/guestbook", { name: "Lina", message: "<b>hi</b>", avatar: "nope" })).status, 201);
  assert.equal((await call("POST", "/api/guestbook", { name: "Bot", message: "see https://spam.example" })).status, 400);
  assert.equal((await call("POST", "/api/guestbook", { name: "Bot", message: "hi", website: "x" })).status, 400);
  const [entry] = (await call("GET", "/api/guestbook")).data.entries;
  assert.equal(entry.avatar, "duck");
  await call("PATCH", `/api/guestbook/${entry.id}`, { reply: "Thanks" }, { admin: true });
  assert.equal((await call("GET", "/api/guestbook")).data.entries[0].reply, "Thanks");
  await call("DELETE", `/api/guestbook/${entry.id}`, undefined, { admin: true });
  assert.equal((await call("GET", "/api/guestbook")).data.entries.length, 0);
});

test("messages reach the admin inbox", async () => {
  assert.equal((await call("POST", "/api/messages", { name: "R", email: "bad", body: "x" })).status, 400);
  assert.equal((await call("POST", "/api/messages", { name: "R", email: "r@example.com", subject: "Job", body: "Hello" })).status, 201);
  const [message] = (await call("GET", "/api/messages", undefined, { admin: true })).data.messages;
  assert.equal(message.subject, "Job");
  assert.equal(message.read, false);
});

test("scores sort the right way and refuse impossible values", async () => {
  for (const score of [30, 12]) await call("POST", "/api/scores/mines-beginner", { name: "A", score });
  for (const score of [30, 120]) await call("POST", "/api/scores/snake", { name: "A", score });
  assert.equal((await call("POST", "/api/scores/snake", { name: "A", score: 1e9 })).status, 400);
  assert.equal((await call("GET", "/api/scores/toString")).status, 404);
  assert.equal((await call("GET", "/api/scores/mines-beginner")).data.scores[0].score, 12);
  assert.equal((await call("GET", "/api/scores/snake")).data.scores[0].score, 120);
});

test("drawings stay private until approved", async () => {
  const png = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==";
  assert.equal((await call("POST", "/api/drawings", { title: "T", artist: "A", png: "data:text/html;base64,AAAA" })).status, 400);
  assert.equal((await call("POST", "/api/drawings", { title: "T", artist: "A", png })).status, 201);
  assert.equal((await call("GET", "/api/drawings")).data.drawings.length, 0);
  assert.equal((await call("GET", "/api/drawings/1.png")).status, 404);
  await call("PATCH", "/api/drawings/1", { approved: true }, { admin: true });
  assert.equal((await call("GET", "/api/drawings")).data.drawings.length, 1);
  assert.equal((await call("GET", "/api/drawings/1.png")).status, 200);
});

test("rate limits per visitor, and the Vercel rewrite form routes", async () => {
  ip = "2.2.2.2";
  const statuses = [];
  for (let i = 0; i < 6; i++) statuses.push((await call("POST", "/api/messages", { name: "R", email: "r@example.com", body: "x" })).status);
  assert.deepEqual(statuses, [201, 201, 201, 201, 201, 429]);
  assert.equal((await call("GET", "/api/index?__path=health")).data.database, "pglite");
  assert.equal((await call("POST", "/api/visits")).data.visits, 1);
  assert.equal((await call("GET", "/api/nope")).status, 404);
});

test("externalise leaves small and unknown data URLs alone", () => {
  const { content, assets } = externalise({ a: "data:image/png;base64,AAAA", b: `data:text/html;base64,${"A".repeat(4000)}` });
  assert.equal(assets.size, 0);
  assert.match(content.b, /^data:text/);
});
