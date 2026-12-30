import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { categoryCreateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

// GET /api/admin/zikir/categories — all categories, including inactive
export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_categories')
    .select('*, zikir_category_items(item_id, sort_order)')
    .order('sort_order', { ascending: true })
    .order('sort_order', { referencedTable: 'zikir_category_items', ascending: true })

  if (error) return dbFail(error)

  // item_ids: the category's dhikr in display order, hidden ones included
  const categories = (data ?? []).map(({ zikir_category_items: links, ...category }) => ({
    ...category,
    item_ids: links.map((l: { item_id: string }) => l.item_id),
  }))
  return ok({ categories })
}

// POST /api/admin/zikir/categories — create
export async function POST(request: NextRequest) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const parsed = categoryCreateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_categories')
    .insert({ ...parsed.data, updated_at: new Date().toISOString() })
    .select('*')
    .single()

  if (error) return dbFail(error)
  return ok({ category: data }, 201)
}
