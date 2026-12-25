import type { IncomingMessage, ServerResponse } from "node:http";
export function nodeHandler(req: IncomingMessage, res: ServerResponse): Promise<void>;
