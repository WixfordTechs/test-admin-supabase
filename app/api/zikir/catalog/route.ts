import { createAdminClient } from '@/lib/supabase/server'
import { dbFail, ok } from '@/lib/zikir/http'

export const dynamic = 'force-dynamic'

// GET /api/zikir/catalog — public. Active categories, dhikr and quotes.
export async function GET() {
  const admin = await createAdminClient()

  const [categoriesRes, itemsRes, linksRes, quotesRes] = await Promise.all([
    admin
      .from('zikir_categories')
      .select('id, time_label, title, description, icon_key, recommend_from_hour, recommend_to_hour, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
    admin
      .from('zikir_items')
      .select('id, arabic, transliteration, meaning, target, source, audio_url')
      .eq('is_active', true),
    admin
      .from('zikir_category_items')
      .select('category_id, item_id, sort_order')
      .order('sort_order', { ascending: true }),
    admin
      .from('zikir_quotes')
      .select('id, text, source, sort_order')
      .eq('is_active', true)
      .order('sort_order', { ascending: true }),
  ])

  const failed = [categoriesRes, itemsRes, linksRes, quotesRes].find((r) => r.error)
  if (failed?.error) return dbFail(failed.error)

  const activeItemIds = new Set((itemsRes.data ?? []).map((i) => i.id))

  const categories = (categoriesRes.data ?? []).map((c) => ({
    id: c.id,
    time_label: c.time_label,
    title: c.title,
    description: c.description,
    icon_key: c.icon_key,
    recommend_from_hour: c.recommend_from_hour,
    recommend_to_hour: c.recommend_to_hour,
    item_ids: (linksRes.data ?? [])
      .filter((l) => l.category_id === c.id && activeItemIds.has(l.item_id))
      .map((l) => l.item_id),
  }))

  const items = (itemsRes.data ?? []).map((i) => ({
    id: i.id,
    arabic: i.arabic,
    transliteration: i.transliteration,
    meaning: i.meaning,
    target: i.target,
    source: i.source,
    audio_url: i.audio_url,
  }))

  const quotes = (quotesRes.data ?? []).map((q) => ({
    id: q.id,
    text: q.text,
    source: q.source,
  }))

  return ok({ categories, items, quotes })
}
