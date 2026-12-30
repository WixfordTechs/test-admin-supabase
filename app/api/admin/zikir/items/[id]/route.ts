import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { itemUpdateSchema } from '@/lib/zikir/admin-schemas'
import { firstIssue, readJson } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// PATCH /api/admin/zikir/items/:id — edit. The ID can never change.
export async function PATCH(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  const parsed = itemUpdateSchema.safeParse(await readJson(request))
  if (!parsed.success) return fail(firstIssue(parsed.error), 400)

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('zikir_items')
    .update({ ...parsed.data, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .maybeSingle()

  if (error) return dbFail(error)
  if (!data) return fail('Dhikr not found', 404)
  return ok({ item: data })
}

// DELETE /api/admin/zikir/items/:id
// Also deletes users' favourites of this dhikr (cascade). Prefer is_active = false.
// Pass ?confirm=true to delete when favourites exist; the response tells you how many.
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params
  const confirm = new URL(request.url).searchParams.get('confirm') === 'true'

  const admin = await createAdminClient()

  const { count, error: countError } = await admin
    .from('zikir_favorites')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', id)
  if (countError) return dbFail(countError)

  const favoriteCount = count ?? 0
  if (favoriteCount > 0 && !confirm) {
    return NextResponse.json(
      {
        success: false,
        message: `This dhikr is a favourite for ${favoriteCount} user(s). Set is_active = false, or call again with ?confirm=true to delete.`,
        favorite_count: favoriteCount,
      },
      { status: 400 }
    )
  }

  const { data, error } = await admin.from('zikir_items').delete().eq('id', id).select('id')
  if (error) return dbFail(error)
  if (!data?.length) return fail('Dhikr not found', 404)

  return ok({ deleted_id: id, favorites_removed: favoriteCount })
}
