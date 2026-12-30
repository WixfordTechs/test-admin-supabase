import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

// Send only the fields that changed.
const settingsSchema = z
  .object({
    daily_goal: z.number().int().min(1).max(10000).optional(),
    sound_enabled: z.boolean().optional(),
    vibration_enabled: z.boolean().optional(),
    reflection_enabled: z.boolean().optional(),
  })
  .strict()

// PATCH /api/zikir/settings — change goal or switches. Creates the row if missing.
export async function PATCH(request: NextRequest) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const parsed = settingsSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()

  const { data, error } = await admin
    .from('zikir_user_state')
    .upsert(
      {
        user_id: userId,
        ...parsed.data,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'user_id' }
    )
    .select('daily_goal, sound_enabled, vibration_enabled, reflection_enabled')
    .single()

  if (error) return dbFail(error)

  return ok({ settings: data })
}
