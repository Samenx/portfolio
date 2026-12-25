export class ApiError extends Error {
  constructor(message: string, readonly status: number, readonly code?: string) { super(message); }
  /** No API or no database here, e.g. a static host. Callers fall back to this browser. */
  get offline() { return this.code === 'no_database' || this.status === 0 || this.status === 404 || this.status === 405; }
}

export const apiUrl = (path: string) => `/api${path}`;

export async function api<T = unknown>(path: string, { method = 'GET', body }: { method?: string; body?: unknown } = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(apiUrl(path), {
      method,
      credentials: 'same-origin',
      ...(body !== undefined ? { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) } : {}),
    });
  } catch {
    throw new ApiError('SAMEN-PC cannot reach the server right now.', 0);
  }
  const data = response.headers.get('content-type')?.includes('json') ? await response.json() : null;
  if (!response.ok || !data) throw new ApiError(data?.message ?? 'The server did not answer properly.', data ? response.status : 0, data?.code);
  return data as T;
}
