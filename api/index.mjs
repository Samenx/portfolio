// Vercel entry point. vercel.json rewrites every /api/* request here.
import handler from "../server/handler.mjs";

export default { fetch: (request) => handler(request) };
