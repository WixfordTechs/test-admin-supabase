'use client'

import { useState } from 'react'
import { Pencil, Plus, Search, Trash2, Volume2 } from 'lucide-react'
import toast from 'react-hot-toast'
import { Badge } from '@/app/components/ui/badge'
import { Button } from '@/app/components/ui/button'
import { Card } from '@/app/components/ui/card'
import ConfirmDialog from '@/app/components/ui/confirm-dialog'
import { Input } from '@/app/components/ui/input'
import type { ZikirCategory, ZikirItem } from '@/lib/types/zikir'
import { ALLOWED_AUDIO_TYPES, MAX_AUDIO_BYTES } from '@/lib/zikir/constants'
import { toSlug, zikirApi, ZikirApiError } from './api'
import { ActiveSwitch, Field, Modal, PRIMARY, TEXTAREA } from './ui'
import { useAction } from './useAction'

interface Props {
  items: ZikirItem[]
  categories: ZikirCategory[]
  onChanged: () => Promise<void>
}

export default function ItemsPanel({ items, categories, onChanged }: Props) {
  const { busy, run } = useAction(onChanged)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState<ZikirItem | 'new' | null>(null)
  // favorites is set once the server says users have this dhikr as a favourite
  const [deleting, setDeleting] = useState<{ item: ZikirItem; favorites?: number } | null>(null)

  const q = search.trim().toLowerCase()
  const visible = items.filter((i) =>
    [i.id, i.arabic, i.transliteration, i.meaning, i.source].some((v) => v.toLowerCase().includes(q))
  )

  const handleDelete = async () => {
    const { item, favorites } = deleting!
    let next: typeof deleting = null
    await run(async () => {
      try {
        await zikirApi(`items/${item.id}${favorites ? '?confirm=true' : ''}`, 'DELETE')
        toast.success('Dhikr deleted')
      } catch (err) {
        if (!(err instanceof ZikirApiError && err.favoriteCount)) throw err
        next = { item, favorites: err.favoriteCount }
      }
    })
    setDeleting(next)
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-gray-400" />
          <Input
            aria-label="Search dhikr"
            placeholder="Search dhikr"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 border-gray-300"
          />
        </div>
        <Button className={PRIMARY} onClick={() => setEditing('new')}>
          <Plus /> Add dhikr
        </Button>
      </div>

      <Card className="bg-white border-gray-200 overflow-hidden">
        {visible.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">{q ? 'No dhikr match your search.' : 'No dhikr yet.'}</p>
        )}
        <ul className="divide-y divide-gray-100">
          {visible.map((i) => {
            const used = categories.filter((c) => c.item_ids.includes(i.id)).map((c) => c.title)
            return (
              <li key={i.id} data-id={i.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1 basis-48">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-medium text-gray-900">{i.transliteration}</span>
                    {!i.is_active && <Badge variant="warning">Hidden</Badge>}
                    {i.audio_url && <Volume2 className="h-4 w-4 text-emerald-600" aria-label="Has audio" />}
                    <span className="text-xs text-gray-400">{i.id}</span>
                  </div>
                  <p dir="rtl" lang="ar" className="truncate text-right text-lg text-gray-800">
                    {i.arabic}
                  </p>
                  <p className="truncate text-xs text-gray-500">
                    {i.target}x · {i.source} · {used.length ? used.join(', ') : 'Not in any category'}
                  </p>
                </div>
                <ActiveSwitch
                  active={i.is_active}
                  label={i.transliteration}
                  disabled={busy}
                  onChange={(is_active) => run(() => zikirApi(`items/${i.id}`, 'PATCH', { is_active }))}
                />
                <button
                  aria-label={`Edit ${i.transliteration}`}
                  onClick={() => setEditing(i)}
                  className="text-gray-500 hover:text-gray-900"
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  aria-label={`Delete ${i.transliteration}`}
                  onClick={() => setDeleting({ item: i })}
                  className="text-red-500 hover:text-red-700"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            )
          })}
        </ul>
      </Card>

      {editing && (
        <ItemDialog
          item={editing === 'new' ? null : editing}
          saving={busy}
          onClose={() => setEditing(null)}
          onSave={async (body, id, file) => {
            const isNew = editing === 'new'
            let created: ZikirItem | null = null
            const ok = await run(async () => {
              const { item } = await zikirApi<{ item: ZikirItem }>(
                isNew ? 'items' : `items/${id}`,
                isNew ? 'POST' : 'PATCH',
                isNew ? { id, ...body } : body
              )
              if (isNew) created = item
              if (file) {
                const form = new FormData()
                form.append('file', file)
                await zikirApi(`items/${id}/audio`, 'POST', form)
              }
            }, 'Dhikr saved')
            if (ok) setEditing(null)
            // Text saved but audio failed: switch to edit mode so a retry does not create it twice.
            else if (created) setEditing(created)
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={`Delete "${deleting?.item.transliteration}"?`}
        description={
          deleting?.favorites
            ? `${deleting.favorites} user(s) have this as a favourite and will lose it. Hiding it is safer.`
            : 'It is removed from every category and cannot be restored. To remove it only for now, hide it instead.'
        }
        confirmText={deleting?.favorites ? 'Delete anyway' : 'Delete'}
        isLoading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={handleDelete}
      />
    </div>
  )
}

function ItemDialog({
  item,
  saving,
  onClose,
  onSave,
}: {
  item: ZikirItem | null
  saving: boolean
  onClose: () => void
  onSave: (body: object, id: string, file: File | null) => void
}) {
  const [arabic, setArabic] = useState(item?.arabic ?? '')
  const [transliteration, setTransliteration] = useState(item?.transliteration ?? '')
  const [customId, setCustomId] = useState<string | null>(null)
  const [meaning, setMeaning] = useState(item?.meaning ?? '')
  const [target, setTarget] = useState(item?.target.toString() ?? '33')
  const [source, setSource] = useState(item?.source ?? '')
  const [audioUrl, setAudioUrl] = useState(item?.audio_url ?? null)
  const [file, setFile] = useState<File | null>(null)

  const id = item?.id ?? customId ?? toSlug(transliteration)
  const targetNumber = Number(target)
  const targetOk = Number.isInteger(targetNumber) && targetNumber >= 1 && targetNumber <= 10000
  const fileError = !file
    ? null
    : file.size > MAX_AUDIO_BYTES
      ? `The file must be ${MAX_AUDIO_BYTES / 1024 / 1024} MB or smaller.`
      : !ALLOWED_AUDIO_TYPES[file.type]
        ? 'Use an MP3, M4A, WAV or OGG file.'
        : null

  return (
    <Modal
      title={item ? 'Edit dhikr' : 'Add dhikr'}
      onClose={onClose}
      saving={saving}
      canSave={
        [arabic, transliteration, meaning, source, id].every((v) => v.trim()) && targetOk && !fileError
      }
      onSave={() =>
        onSave({ arabic, transliteration, meaning, target: targetNumber, source, audio_url: audioUrl }, id, file)
      }
    >
      <Field label="Arabic">
        <textarea
          dir="rtl"
          lang="ar"
          value={arabic}
          maxLength={4000}
          rows={3}
          onChange={(e) => setArabic(e.target.value)}
          className={`${TEXTAREA} text-lg`}
        />
      </Field>
      <Field label="Transliteration">
        <Input value={transliteration} maxLength={300} onChange={(e) => setTransliteration(e.target.value)} />
      </Field>
      {!item && (
        <Field label="ID" hint="a-z, 0-9 and _ only. It cannot be changed later.">
          <Input value={id} maxLength={80} onChange={(e) => setCustomId(e.target.value)} />
        </Field>
      )}
      <Field label="Meaning">
        <textarea
          value={meaning}
          maxLength={2000}
          rows={2}
          onChange={(e) => setMeaning(e.target.value)}
          className={TEXTAREA}
        />
      </Field>
      <div className="grid grid-cols-3 gap-3">
        <Field label="Target" hint="1 to 10000">
          <Input type="number" min={1} max={10000} value={target} onChange={(e) => setTarget(e.target.value)} />
        </Field>
        <div className="col-span-2">
          <Field label="Source" hint="For example: Sahih Muslim 597">
            <Input value={source} maxLength={500} onChange={(e) => setSource(e.target.value)} />
          </Field>
        </div>
      </div>
      <Field label="Audio (optional)" hint="MP3, M4A, WAV or OGG, up to 4 MB">
        <input
          type="file"
          accept="audio/*"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
          className="block w-full text-sm text-gray-700"
        />
      </Field>
      {fileError && <p className="text-xs text-red-600">{fileError}</p>}
      {audioUrl && !file && (
        <div className="flex items-center gap-3">
          <audio controls src={audioUrl} className="h-9 flex-1" />
          <button type="button" onClick={() => setAudioUrl(null)} className="text-sm text-red-600 hover:underline">
            Remove
          </button>
        </div>
      )}
    </Modal>
  )
}
