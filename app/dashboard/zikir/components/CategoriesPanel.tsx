'use client'

import { useState } from 'react'
import { ListOrdered, Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/app/components/ui/badge'
import { Button } from '@/app/components/ui/button'
import { Card } from '@/app/components/ui/card'
import ConfirmDialog from '@/app/components/ui/confirm-dialog'
import { Input } from '@/app/components/ui/input'
import type { ZikirCategory, ZikirItem } from '@/lib/types/zikir'
import { ICON_KEYS, PROTECTED_CATEGORY_IDS } from '@/lib/zikir/validation'
import { toSlug, zikirApi } from './api'
import CategoryItemsEditor from './CategoryItemsEditor'
import { ActiveSwitch, Field, Modal, PRIMARY, SortableList, TEXTAREA } from './ui'
import { useAction } from './useAction'

interface Props {
  categories: ZikirCategory[]
  items: ZikirItem[]
  onChanged: () => Promise<void>
}

const isProtected = (id: string) => (PROTECTED_CATEGORY_IDS as readonly string[]).includes(id)
const hour = (h: number) => `${String(h).padStart(2, '0')}:00`

export default function CategoriesPanel({ categories, items, onChanged }: Props) {
  const { busy, run } = useAction(onChanged)
  const [editing, setEditing] = useState<ZikirCategory | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ZikirCategory | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  const open = categories.find((c) => c.id === openId)
  if (open) {
    return (
      <CategoryItemsEditor
        key={open.id}
        category={open}
        items={items}
        onBack={() => setOpenId(null)}
        onChanged={onChanged}
      />
    )
  }

  const reorder = (next: ZikirCategory[]) =>
    run(() =>
      Promise.all(
        next.flatMap((c, i) =>
          c.sort_order === i + 1 ? [] : [zikirApi(`categories/${c.id}`, 'PATCH', { sort_order: i + 1 })]
        )
      )
    )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-600">Drag to change the order shown in the app.</p>
        <Button className={PRIMARY} onClick={() => setEditing('new')}>
          <Plus /> Add category
        </Button>
      </div>

      <Card className="bg-white border-gray-200 overflow-hidden">
        {categories.length === 0 && <p className="p-8 text-center text-sm text-gray-500">No categories yet.</p>}
        <SortableList items={categories} onReorder={reorder} disabled={busy} getLabel={(c) => c.title}>
          {(c) => (
            <>
              <div className="min-w-0 flex-1 basis-48">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-gray-900">{c.title}</span>
                  {!c.is_active && <Badge variant="warning">Hidden</Badge>}
                  <span className="text-xs text-gray-400">{c.id}</span>
                </div>
                <p className="text-xs text-gray-500">
                  {c.time_label}
                  {c.recommend_from_hour !== null && c.recommend_to_hour !== null &&
                    ` · Recommended ${hour(c.recommend_from_hour)} to ${hour(c.recommend_to_hour)}`}
                </p>
              </div>
              <Button size="sm" variant="outline" className="text-black" onClick={() => setOpenId(c.id)}>
                <ListOrdered /> {c.item_ids.length} dhikr
              </Button>
              <ActiveSwitch
                active={c.is_active}
                label={c.title}
                disabled={busy}
                onChange={(is_active) => run(() => zikirApi(`categories/${c.id}`, 'PATCH', { is_active }))}
              />
              <button aria-label={`Edit ${c.title}`} onClick={() => setEditing(c)} className="text-gray-500 hover:text-gray-900">
                <Pencil className="h-4 w-4" />
              </button>
              <button
                aria-label={`Delete ${c.title}`}
                title={isProtected(c.id) ? 'The app needs this category, so it cannot be deleted' : 'Delete'}
                disabled={isProtected(c.id)}
                onClick={() => setDeleting(c)}
                className="text-red-500 hover:text-red-700 disabled:opacity-30"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </SortableList>
      </Card>

      {editing && (
        <CategoryDialog
          category={editing === 'new' ? null : editing}
          saving={busy}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const ok = await run(
              () =>
                editing === 'new'
                  ? zikirApi('categories', 'POST', {
                      ...body,
                      sort_order: Math.max(0, ...categories.map((c) => c.sort_order)) + 1,
                    })
                  : zikirApi(`categories/${editing.id}`, 'PATCH', body),
              'Category saved'
            )
            if (ok) setEditing(null)
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title={`Delete "${deleting?.title}"?`}
        description="The category is removed from the app. Its dhikr are kept. To remove it only for now, hide it instead."
        confirmText="Delete"
        isLoading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          await run(() => zikirApi(`categories/${deleting!.id}`, 'DELETE'), 'Category deleted')
          setDeleting(null)
        }}
      />
    </div>
  )
}

function CategoryDialog({
  category,
  saving,
  onClose,
  onSave,
}: {
  category: ZikirCategory | null
  saving: boolean
  onClose: () => void
  onSave: (body: object) => void
}) {
  const [title, setTitle] = useState(category?.title ?? '')
  const [customId, setCustomId] = useState<string | null>(null)
  const [timeLabel, setTimeLabel] = useState(category?.time_label ?? '')
  const [description, setDescription] = useState(category?.description ?? '')
  const [iconKey, setIconKey] = useState(category?.icon_key ?? 'general')
  const [from, setFrom] = useState(category?.recommend_from_hour?.toString() ?? '')
  const [to, setTo] = useState(category?.recommend_to_hour?.toString() ?? '')

  const id = customId ?? toSlug(title)
  const hoursOk = (from === '') === (to === '')

  const hourSelect = (value: string, onChange: (v: string) => void) => (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="h-9 w-full rounded-md border border-gray-300 px-3 text-sm text-black"
    >
      <option value="">None</option>
      {Array.from({ length: 24 }, (_, h) => (
        <option key={h} value={h}>
          {hour(h)}
        </option>
      ))}
    </select>
  )

  return (
    <Modal
      title={category ? 'Edit category' : 'Add category'}
      onClose={onClose}
      saving={saving}
      canSave={!!title.trim() && !!timeLabel.trim() && hoursOk && (!!category || !!id)}
      onSave={() =>
        onSave({
          ...(!category && { id }),
          title,
          time_label: timeLabel,
          description,
          icon_key: iconKey,
          recommend_from_hour: from === '' ? null : Number(from),
          recommend_to_hour: to === '' ? null : Number(to),
        })
      }
    >
      <Field label="Title">
        <Input value={title} maxLength={100} onChange={(e) => setTitle(e.target.value)} />
      </Field>
      {!category && (
        <Field label="ID" hint="a-z, 0-9 and _ only. It cannot be changed later.">
          <Input value={id} maxLength={80} onChange={(e) => setCustomId(e.target.value)} />
        </Field>
      )}
      <Field label="Time label" hint="For example: AFTER FAJR UNTIL SUNRISE">
        <Input value={timeLabel} maxLength={100} onChange={(e) => setTimeLabel(e.target.value)} />
      </Field>
      <Field label="Description">
        <textarea
          value={description}
          maxLength={500}
          rows={2}
          onChange={(e) => setDescription(e.target.value)}
          className={TEXTAREA}
        />
      </Field>
      <Field label="Icon">
        <select
          value={iconKey}
          onChange={(e) => setIconKey(e.target.value)}
          className="h-9 w-full rounded-md border border-gray-300 px-3 text-sm text-black"
        >
          {ICON_KEYS.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Recommend from">{hourSelect(from, setFrom)}</Field>
        <Field label="Recommend until">{hourSelect(to, setTo)}</Field>
      </div>
      <p className={`text-xs ${hoursOk ? 'text-gray-500' : 'text-red-600'}`}>
        Set both hours or neither. 21:00 until 04:00 goes past midnight.
      </p>
    </Modal>
  )
}
