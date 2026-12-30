import { NextRequest, NextResponse } from 'next/server'
import { createAdminClient, createClient } from '@/lib/supabase/server'
import { fail } from './http'

// Reads "Authorization: Bearer <token>" and returns the user ID from the
// verified Supabase token. Never trust a user ID sent in the body.
export async function getAuthedUserId(request: NextRequest): Promise<string | null> {
  const header = request.headers.get('authorization') ?? ''
  if (!header.startsWith('Bearer ')) return null

  const token = header.slice('Bearer '.length).trim()
  if (!token) return null

  const admin = await createAdminClient()
  const { data, error } = await admin.auth.getUser(token)
  if (error || !data.user) return null

  return data.user.id
}

// For app routes: 401 if not logged in.
export async function requireUser(
  request: NextRequest
): Promise<{ userId: string } | { response: NextResponse }> {
  const userId = await getAuthedUserId(request)
  if (!userId) return { response: fail('Unauthorized', 401) }
  return { userId }
}

// For admin routes: 401 if not logged in, 403 if not an active admin.
// Checks the admin_users table on every request (same check the admin panel uses).
export async function requireAdmin(
  request: NextRequest
): Promise<{ userId: string } | { response: NextResponse }> {
  let userId = await getAuthedUserId(request)
  if (!userId && !request.headers.has('authorization')) {
    // The admin panel sends its session cookie instead of a Bearer token.
    const supabase = await createClient()
    userId = (await supabase.auth.getUser()).data.user?.id ?? null
  }
  if (!userId) return { response: fail('Unauthorized', 401) }

  const admin = await createAdminClient()
  const { data, error } = await admin
    .from('admin_users')
    .select('user_id')
    .eq('user_id', userId)
    .eq('is_active', true)
    .maybeSingle()

  if (error || !data) return { response: fail('Forbidden: admin only', 403) }

  return { userId }
}
