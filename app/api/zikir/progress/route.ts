import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { addDays, dayStringSchema, firstIssue, readJson, utcToday, UUID_RE } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

const progressSchema = z
  .object({
    request_id: z.string().regex(UUID_RE, 'request_id must be a UUID'),
    day: dayStringSchema,
    count_delta: z.number().int().min(-10000).max(10000),
    waterings_delta: z.number().int().min(-1000).max(1000),
  })
  .strict()

// POST /api/zikir/progress — add counts and waterings. Safe to retry with the same request_id.
export async function POST(request: NextRequest) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const parsed = progressSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const { request_id, day, count_delta, waterings_delta } = parsed.data

  // Allow the user's local date to be ahead of UTC by one day, not more.
  if (day > addDays(utcToday(), 1)) return fail('day is too far in the future', 400)

  const admin = await createAdminClient()

  const { error: rpcError } = await admin.rpc('zikir_apply_progress', {
    p_user_id: userId,
    p_request_id: request_id,
    p_day: day,
    p_count_delta: count_delta,
    p_waterings_delta: waterings_delta,
  })
  if (rpcError) return dbFail(rpcError)

  const [dayRes, stateRes] = await Promise.all([
    admin
      .from('zikir_daily_counts')
      .select('count')
      .eq('user_id', userId)
      .eq('day', day)
      .maybeSingle(),
    admin
      .from('zikir_user_state')
      .select('waterings')
      .eq('user_id', userId)
      .maybeSingle(),
  ])

  const failed = dayRes.error ?? stateRes.error
  if (failed) return dbFail(failed)

  return ok({
    day,
    count: dayRes.data?.count ?? 0,
    waterings: stateRes.data?.waterings ?? 0,
  })
}
