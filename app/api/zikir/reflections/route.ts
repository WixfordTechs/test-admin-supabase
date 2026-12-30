import { NextRequest } from 'next/server'
import { z } from 'zod'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

const reflectionSchema = z
  .object({
    text: z.string().trim().min(1, 'text is required').max(2000),
  })
  .strict()

// POST /api/zikir/reflections — save a private reflection. Never shown in the admin panel.
export async function POST(request: NextRequest) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const parsed = reflectionSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()

  const { data, error } = await admin
    .from('zikir_reflections')
    .insert({ user_id: userId, text: parsed.data.text })
    .select('id, created_at')
    .single()

  if (error) return dbFail(error)

  return ok({ reflection: data }, 201)
}
