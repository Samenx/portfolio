// Bridges Node's (req, res) to the fetch-style API handler.
import { Readable } from "node:stream";
import handler from "./handler.mjs";

export async function nodeHandler(req, res) {
  const url = `http://${req.headers.host ?? "localhost"}${req.originalUrl ?? req.url}`;
  const headers = new Headers();
  for (const [name, value] of Object.entries(req.headers)) if (value !== undefined) headers.set(name, Array.isArray(value) ? value.join(", ") : value);
  const hasBody = req.method !== "GET" && req.method !== "HEAD";
  const response = await handler(new Request(url, { method: req.method, headers, ...(hasBody ? { body: Readable.toWeb(req), duplex: "half" } : {}) }));
  res.statusCode = response.status;
  response.headers.forEach((value, name) => res.setHeader(name, value));
  res.end(Buffer.from(await response.arrayBuffer()));
}
