import { createServerClient } from '@supabase/ssr'
import { NextRequest, NextResponse } from 'next/server'

// Every route matched below uses the service role key, which bypasses RLS.
// This is the gate that makes sure only an active admin can reach them.
export const config = {
  matcher: [
    '/api/admin/:path*',
    '/api/get-user-token',
    '/api/send-suspension-notification',
  ],
}

// Includes both `error` (read by the admin panel) and `message` (Zikir API shape).
function deny(message: string, status: 401 | 403 | 500) {
  return NextResponse.json({ success: false, error: message, message }, { status })
}

export async function middleware(request: NextRequest) {
  try {
    let response = NextResponse.next({ request })

    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll: () => request.cookies.getAll(),
          // Called when an expired session is refreshed: pass the new cookies
          // on to both the route handler and the browser.
          setAll: (cookiesToSet: { name: string; value: string; options?: any }[]) => {
            cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value))
            response = NextResponse.next({ request })
            cookiesToSet.forEach(({ name, value, options }) =>
              response.cookies.set(name, value, options)
            )
          },
        },
      }
    )

    // API clients send a Bearer token; the admin panel sends its session cookie.
    // getUser() verifies the token with Supabase in both cases.
    const header = request.headers.get('authorization')
    const token = header?.startsWith('Bearer ') ? header.slice(7).trim() : ''
    const {
      data: { user },
    } = token ? await supabase.auth.getUser(token) : await supabase.auth.getUser()

    if (!user) return deny('Unauthorized', 401)

    const admin = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!,
      { cookies: { getAll: () => [], setAll: () => {} } }
    )
    const { data: adminUser, error } = await admin
      .from('admin_users')
      .select('user_id')
      .eq('user_id', user.id)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('[middleware] admin check failed:', error.message)
      return deny('Internal server error', 500)
    }
    if (!adminUser) return deny('Forbidden: admin only', 403)

    return response
  } catch (err) {
    console.error('[middleware] admin check failed:', err)
    return deny('Internal server error', 500)
  }
}
