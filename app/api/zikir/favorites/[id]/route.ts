import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { UUID_RE } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// :id is a built-in dhikr ID (e.g. "subhanallah") or a custom dhikr UUID.

// PUT /api/zikir/favorites/:id — add a favourite. Repeating the call succeeds.
export async function PUT(request: NextRequest, context: RouteContext) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const { id } = await context.params
  const admin = await createAdminClient()

  if (UUID_RE.test(id)) {
    const { data: custom, error: customError } = await admin
      .from('zikir_custom_items')
      .select('id')
      .eq('id', id)
      .eq('user_id', userId)
      .maybeSingle()
    if (customError) return dbFail(customError)
    if (!custom) return fail('Custom dhikr not found', 404)

    const { error } = await admin.from('zikir_favorites').upsert(
      { user_id: userId, custom_item_id: id },
      { onConflict: 'user_id,custom_item_id', ignoreDuplicates: true }
    )
    if (error) return dbFail(error)
  } else {
    const { data: item, error: itemError } = await admin
      .from('zikir_items')
      .select('id')
      .eq('id', id)
      .eq('is_active', true)
      .maybeSingle()
    if (itemError) return dbFail(itemError)
    if (!item) return fail('Dhikr not found', 404)

    const { error } = await admin.from('zikir_favorites').upsert(
      { user_id: userId, item_id: id },
      { onConflict: 'user_id,item_id', ignoreDuplicates: true }
    )
    if (error) return dbFail(error)
  }

  return ok({ id, is_favorite: true })
}

// DELETE /api/zikir/favorites/:id — remove a favourite. Repeating the call succeeds.
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const { id } = await context.params
  const admin = await createAdminClient()

  const column = UUID_RE.test(id) ? 'custom_item_id' : 'item_id'

  const { error } = await admin
    .from('zikir_favorites')
    .delete()
    .eq('user_id', userId)
    .eq(column, id)

  if (error) return dbFail(error)

  return ok({ id, is_favorite: false })
}
