import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { categoryUpdateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, PROTECTED_CATEGORY_IDS, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// PATCH /api/admin/zikir/categories/:id — edit. Send only changed fields.
// The ID itself can never change.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  const parsed = categoryUpdateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_categories')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (error) return dbFail(error)
  if (!data) return fail('Category not found', 404)
  return ok({ category: data })
}

// DELETE /api/admin/zikir/categories/:id
// Removes the category and its dhikr links. Prefer is_active = false.
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params

  // The app opens these by ID, so they must not be deleted.
  if ((PROTECTED_CATEGORY_IDS as readonly string[]).includes(id)) {
    return fail(`"${id}" is used by the app and cannot be deleted. Set is_active = false instead.`, 400)
  }

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_categories')
    .delete()
    .eq('id', id)
    .select('id')

  if (error) return dbFail(error)
  if (!data?.length) return fail('Category not found', 404)
  return ok({ deleted_id: id })
}
