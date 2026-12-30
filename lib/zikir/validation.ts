import { z } from 'zod'

export const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export const ICON_KEYS = ['after_salah', 'morning', 'evening', 'bedtime', 'general'] as const

// Categories the app depends on by ID. Their IDs must never be deleted.
export const PROTECTED_CATEGORY_IDS = ['after_salah', 'morning', 'evening'] as const

export const slugSchema = z
  .string()
  .max(80)
  .regex(/^[a-z0-9_]+$/, 'id must use only a-z, 0-9 and _')

export const hourSchema = z.number().int().min(0).max(23)

export const targetSchema = z.number().int().min(1).max(10000)

export const dayStringSchema = z
  .string()
  .refine(isDay, 'day must be a valid date in YYYY-MM-DD format')

export function isDay(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  // JS rolls 02-31 over to 03-03, so also check that the date round-trips.
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

export function utcToday(): string {
  return new Date().toISOString().slice(0, 10)
}

export function addDays(day: string, delta: number): string {
  const d = new Date(`${day}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

// Reads the JSON body; returns undefined if the body is missing or not JSON.
export async function readJson(request: Request): Promise<unknown> {
  try {
    return await request.json()
  } catch {
    return undefined
  }
}

export function firstIssue(error: z.ZodError): string {
  return error.issues[0]?.message ?? 'Invalid input'
}
