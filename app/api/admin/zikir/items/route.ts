import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { itemCreateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

// GET /api/admin/zikir/items — all dhikr, including inactive
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_items')
    .select('*')
    .order('id', { ascending: true })

  if (error) return dbFail(error)
  return ok({ items: data ?? [] })
}

// POST /api/admin/zikir/items — create
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const parsed = itemCreateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_items')
    .insert({ ...parsed.data, updated_at: new Date().toISOString() })
    .select('*')
    .single()

  if (error) return dbFail(error)
  return ok({ item: data }, 201)
}
