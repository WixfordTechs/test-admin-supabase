import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { quoteUpdateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson, UUID_RE } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// PATCH /api/admin/zikir/quotes/:id — edit. Send only changed fields.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  if (!UUID_RE.test(id)) return fail('Quote not found', 404)

  const parsed = quoteUpdateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_quotes')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (error) return dbFail(error)
  if (!data) return fail('Quote not found', 404)
  return ok({ quote: data })
}

// DELETE /api/admin/zikir/quotes/:id
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  if (!UUID_RE.test(id)) return fail('Quote not found', 404)

  const admin = await createAdminClient()
  const { data, error } = await admin.from('zikir_quotes').delete().eq('id', id).select('id')

  if (error) return dbFail(error)
  if (!data?.length) return fail('Quote not found', 404)
  return ok({ deleted_id: id })
}
