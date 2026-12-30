'use client'

import { useState } from 'react'
import { ArrowLeft, X } from 'lucide-react'
import { Badge } from '@/app/components/ui/badge'
import { Button } from '@/app/components/ui/button'
import { Card } from '@/app/components/ui/card'
import type { ZikirCategory, ZikirItem } from '@/lib/types/zikir'
import { zikirApi } from './api'
import { PRIMARY, SortableList } from './ui'
import { useAction } from './useAction'

interface Props {
  category: ZikirCategory
  items: ZikirItem[]
  onBack: () => void
  onChanged: () => Promise<void>
}

// Edits are kept here until Save, then the whole ordered list is sent at once.
export default function CategoryItemsEditor({ category, items, onBack, onChanged }: Props) {
  const { busy, run } = useAction(onChanged)
  const [ids, setIds] = useState(category.item_ids)

  const byId = new Map(items.map((i) => [i.id, i]))
  const selected = ids.flatMap((id) => byId.get(id) ?? [])
  const available = items.filter((i) => !ids.includes(i.id))
  const dirty = ids.join() !== category.item_ids.join()

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            className="text-black"
            onClick={() => {
              if (!dirty || window.confirm('Leave without saving your changes?')) onBack()
            }}
          >
            <ArrowLeft /> Categories
          </Button>
          <h2 className="text-lg font-semibold text-gray-900">{category.title}</h2>
          {dirty && <Badge variant="warning">Not saved</Badge>}
        </div>
        <Button
          className={PRIMARY}
          disabled={!dirty || busy}
          onClick={() =>
            run(() => zikirApi(`categories/${category.id}/items`, 'PUT', { item_ids: ids }), 'Dhikr list saved')
          }
        >
          {busy ? 'Saving...' : 'Save list'}
        </Button>
      </div>

      <select
        aria-label="Add dhikr to this category"
        value=""
        disabled={busy || available.length === 0}
        onChange={(e) => setIds([...ids, e.target.value])}
        className="h-9 w-full max-w-md rounded-md border border-gray-300 px-3 text-sm text-black"
      >
        <option value="">{available.length ? 'Add dhikr...' : 'All dhikr are in this category'}</option>
        {available.map((i) => (
          <option key={i.id} value={i.id}>
            {i.transliteration} ({i.id})
          </option>
        ))}
      </select>

      <Card className="bg-white border-gray-200 overflow-hidden">
        {selected.length === 0 && (
          <p className="p-8 text-center text-sm text-gray-500">No dhikr in this category yet.</p>
        )}
        <SortableList
          items={selected}
          onReorder={(next) => setIds(next.map((i) => i.id))}
          disabled={busy}
          getLabel={(i) => i.transliteration}
        >
          {(i) => (
            <>
              <div className="min-w-0 flex-1 basis-48">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-sm font-medium text-gray-900">{i.transliteration}</span>
                  {!i.is_active && <Badge variant="warning">Hidden</Badge>}
                </div>
                <p className="text-xs text-gray-500">
                  {i.target}x · {i.id}
                </p>
              </div>
              <button
                aria-label={`Remove ${i.transliteration} from this category`}
                disabled={busy}
                onClick={() => setIds(ids.filter((id) => id !== i.id))}
                className="text-gray-400 hover:text-red-600"
              >
                <X className="h-4 w-4" />
              </button>
            </>
          )}
        </SortableList>
      </Card>
    </div>
  )
}
