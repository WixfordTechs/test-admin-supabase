import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { quoteCreateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

// GET /api/admin/zikir/quotes — all quotes, including inactive
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_quotes')
    .select('*')
    .order('sort_order', { ascending: true })

  if (error) return dbFail(error)
  return ok({ quotes: data ?? [] })
}

// POST /api/admin/zikir/quotes — create
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const parsed = quoteCreateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_quotes')
    .insert({ ...parsed.data, updated_at: new Date().toISOString() })
    .select('*')
    .single()

  if (error) return dbFail(error)
  return ok({ quote: data }, 201)
}
