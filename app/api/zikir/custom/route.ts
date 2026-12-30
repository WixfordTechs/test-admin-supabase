import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { firstIssue, readJson, targetSchema } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

const customSchema = z
  .object({
    arabic: z.string().trim().max(1000).default(''),
    transliteration: z.string().trim().min(1, 'transliteration is required').max(200),
    meaning: z.string().trim().max(1000).default(''),
    target: targetSchema.default(33),
    source: z.string().trim().max(300).default(''),
  })
  .strict()

// POST /api/zikir/custom — create a personal dhikr. Only transliteration is required.
export async function POST(request: NextRequest) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const parsed = customSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()

  const { data, error } = await admin
    .from('zikir_custom_items')
    .insert({ user_id: userId, ...parsed.data })
    .select('id, arabic, transliteration, meaning, target, source')
    .single()

  if (error) return dbFail(error)

  return ok({ item: data }, 201)
}
