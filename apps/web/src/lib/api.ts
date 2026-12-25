export class ApiError extends Error { constructor(message: string, readonly status: number) { super(message); } }

/** Talks to our server. Returns undefined when there is nothing new (204). */
export async function api<T = unknown>(path: string, body?: unknown, method = body === undefined ? 'GET' : 'POST'): Promise<T> {
  let res: Response;
  try { res = await fetch(`/api${path}`, { method, headers: body === undefined ? {} : { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); }
  catch { throw new ApiError('No internet. The moose are on their own.', 0); }
  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null) as { error?: string; message?: string } | null;
  if (!res.ok) throw new ApiError((data?.error ?? data?.message) || 'That did not work. Try again.', res.status);
  return data as T;
}
export const messageOf = (e: unknown) => (e instanceof Error ? e.message : 'That did not work. Try again.');
