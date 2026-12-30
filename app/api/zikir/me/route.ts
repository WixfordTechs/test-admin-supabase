import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireUser } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { DEFAULT_SETTINGS } from '@/lib/zikir/constants'
import { addDays, isDay, utcToday } from '@/lib/zikir/validation'

export const dynamic = 'force-dynamic'

// GET /api/zikir/me?today=YYYY-MM-DD — logged-in user's Zikir data.
export async function GET(request: NextRequest) {
  const auth = await requireUser(request)
  if ('response' in auth) return auth.response
  const { userId } = auth

  const today = new URL(request.url).searchParams.get('today') ?? utcToday()
  if (!isDay(today)) return fail('today must be a date in YYYY-MM-DD format', 400)

  const admin = await createAdminClient()
  const windowStart = addDays(today, -27) // 28 days including today

  const [stateRes, countsRes, customRes, favoritesRes] = await Promise.all([
    admin
      .from('zikir_user_state')
      .select('daily_goal, sound_enabled, vibration_enabled, reflection_enabled, waterings')
      .eq('user_id', userId)
      .maybeSingle(),
    admin
      .from('zikir_daily_counts')
      .select('day, count')
      .eq('user_id', userId)
      .order('day', { ascending: false }),
    admin
      .from('zikir_custom_items')
      .select('id, arabic, transliteration, meaning, target, source')
      .eq('user_id', userId)
      .order('created_at', { ascending: false }),
    admin
      .from('zikir_favorites')
      .select('item_id, custom_item_id')
      .eq('user_id', userId),
  ])

  const failed = [stateRes, countsRes, customRes, favoritesRes].find((r) => r.error)
  if (failed?.error) return dbFail(failed.error)

  const counts = countsRes.data ?? []

  const allTimeCount = counts.reduce((sum, row) => sum + row.count, 0)

  // Streak: consecutive days with count > 0. If today has no count yet,
  // start counting from yesterday.
  const daysWithCount = new Set(counts.filter((r) => r.count > 0).map((r) => r.day))
  let cursor = daysWithCount.has(today) ? today : addDays(today, -1)
  let streak = 0
  while (daysWithCount.has(cursor)) {
    streak++
    cursor = addDays(cursor, -1)
  }

  const dailyCounts = counts
    .filter((r) => r.day >= windowStart && r.day <= today)
    .map((r) => ({ day: r.day, count: r.count }))

  const settings = stateRes.data
    ? {
        daily_goal: stateRes.data.daily_goal,
        sound_enabled: stateRes.data.sound_enabled,
        vibration_enabled: stateRes.data.vibration_enabled,
        reflection_enabled: stateRes.data.reflection_enabled,
      }
    : { ...DEFAULT_SETTINGS }

  return ok({
    settings,
    waterings: stateRes.data?.waterings ?? 0,
    all_time_count: allTimeCount,
    streak,
    daily_counts: dailyCounts,
    custom_items: customRes.data ?? [],
    favorite_ids: (favoritesRes.data ?? []).map((f) => f.item_id ?? f.custom_item_id),
  })
}
