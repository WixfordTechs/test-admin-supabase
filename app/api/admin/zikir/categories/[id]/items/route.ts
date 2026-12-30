import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { categoryItemsSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// PUT /api/admin/zikir/categories/:id/items
// Sends the full ordered list. Replaces the old list in one transaction (SQL function).
export async function PUT(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  const parsed = categoryItemsSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  if (new Set(parsed.data.item_ids).size !== parsed.data.item_ids.length) {
    return fail('item_ids must not contain duplicates', 400)
  }

  const admin = await createAdminClient()
  const { error } = await admin.rpc('zikir_set_category_items', {
    p_category_id: id,
    p_item_ids: parsed.data.item_ids,
  })

  if (error) return dbFail(error)
  return ok({ category_id: id, item_ids: parsed.data.item_ids })
}
