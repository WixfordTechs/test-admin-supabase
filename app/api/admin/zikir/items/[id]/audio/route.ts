import { NextRequest } from 'next/server'
import { createAdminClient } from '@/lib/supabase/server'
import { requireAdmin } from '@/lib/zikir/auth'
import { dbFail, fail, ok } from '@/lib/zikir/http'
import { ALLOWED_AUDIO_TYPES, MAX_AUDIO_BYTES, ZIKIR_AUDIO_BUCKET } from '@/lib/zikir/constants'

export const dynamic = 'force-dynamic'

type RouteContext = { params: Promise<{ id: string }> }

// POST /api/admin/zikir/items/:id/audio
// multipart/form-data with a single field "file". Uploads to the zikir-audio bucket
// and saves the public URL in zikir_items.audio_url.
export async function POST(request: NextRequest, context: RouteContext) {
  const auth = await requireAdmin(request)
  if ('response' in auth) return auth.response

  const { id } = await context.params

  let file: File | null = null
  try {
    const form = await request.formData()
    const value = form.get('file')
    file = value instanceof File ? value : null
  } catch {
    return fail('Send multipart/form-data with a "file" field', 400)
  }

  if (!file) return fail('file is required', 400)
  if (file.size === 0) return fail('file is empty', 400)
  if (file.size > MAX_AUDIO_BYTES) {
    return fail(`file must be ${MAX_AUDIO_BYTES / (1024 * 1024)} MB or smaller`, 400)
  }

  const ext = ALLOWED_AUDIO_TYPES[file.type]
  if (!ext) {
    return fail(`Unsupported audio type. Allowed: ${Object.keys(ALLOWED_AUDIO_TYPES).join(', ')}`, 400)
  }

  const admin = await createAdminClient()

  const { data: item, error: itemError } = await admin
    .from('zikir_items')
    .select('id')
    .eq('id', id)
    .maybeSingle()
  if (itemError) return dbFail(itemError)
  if (!item) return fail('Dhikr not found', 404)

  // Fixed path per dhikr; a new upload replaces the old file.
  const path = `${id}.${ext}`
  const bytes = Buffer.from(await file.arrayBuffer())

  const { error: uploadError } = await admin.storage
    .from(ZIKIR_AUDIO_BUCKET)
    .upload(path, bytes, { contentType: file.type, upsert: true })
  if (uploadError) {
    console.error('[zikir] audio upload failed:', uploadError)
    return fail('Audio upload failed', 500)
  }

  // Cache-bust so the app does not keep playing an old file after a re-upload.
  const { data: pub } = admin.storage.from(ZIKIR_AUDIO_BUCKET).getPublicUrl(path)
  const audioUrl = `${pub.publicUrl}?v=${Date.now()}`

  const { data, error } = await admin
    .from('zikir_items')
    .update({ audio_url: audioUrl, updated_at: new Date().toISOString() })
    .eq('id', id)
    .select('*')
    .single()
  if (error) return dbFail(error)

  return ok({ item: data })
}
