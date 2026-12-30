import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { UUID_RE } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// DELETE /api/zikir/custom/:id — delete one of the user's own custom dhikr.
export async function DELETE(request: NextRequest, context: RouteContext) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const { id } = await context.params
  if (!UUID_RE.test(id)) return fail('Custom dhikr not found', 404)

  const admin = await createAdminClient()

  // Filtering by user_id means a user can never delete someone else's row.
  const { data, error } = await admin
    .from('zikir_custom_items')
    .delete()
    .eq('id', id)
    .eq('user_id', userId)
    .select('id')

  if (error) return dbFail(error)
  if (!data?.length) return fail('Custom dhikr not found', 404)

  return ok({ deleted_id: id })
}
