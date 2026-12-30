export class ZikirApiError extends Error {
  constructor(
    message: string,
    public favoriteCount?: number
  ) {
    super(message)
  }
}

// Calls /api/admin/zikir/<path> and returns `data`, or throws with the server's message.
export async function zikirApi<T>(
  path: string,
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE' = 'GET',
  body?: object | FormData
): Promise<T> {
  const isForm = body instanceof FormData
  const res = await fetch(`/api/admin/zikir/${path}`, {
    method,
    headers: body && !isForm ? { 'Content-Type': 'application/json' } : undefined,
    body: isForm ? body : body && JSON.stringify(body),
  })
  const json = await res.json().catch(() => null)
  if (!res.ok || !json?.success) {
    throw new ZikirApiError(json?.message ?? 'Request failed', json?.favorite_count)
  }
  return json.data
}

export function errorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Something went wrong'
}

// "Ya Rahman" -> "ya_rahman". IDs may only use a-z, 0-9 and _.
export function toSlug(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 80)
}
