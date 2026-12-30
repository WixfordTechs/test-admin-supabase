'use client'

import { useState } from 'react'
import { Pencil, Plus, Trash2 } from 'lucide-react'
import { Badge } from '@/app/components/ui/badge'
import { Button } from '@/app/components/ui/button'
import { Card } from '@/app/components/ui/card'
import ConfirmDialog from '@/app/components/ui/confirm-dialog'
import { Input } from '@/app/components/ui/input'
import type { ZikirQuote } from '@/lib/types/zikir'
import { zikirApi } from './api'
import { ActiveSwitch, Field, Modal, PRIMARY, SortableList, TEXTAREA } from './ui'
import { useAction } from './useAction'

interface Props {
  quotes: ZikirQuote[]
  onChanged: () => Promise<void>
}

export default function QuotesPanel({ quotes, onChanged }: Props) {
  const { busy, run } = useAction(onChanged)
  const [editing, setEditing] = useState<ZikirQuote | 'new' | null>(null)
  const [deleting, setDeleting] = useState<ZikirQuote | null>(null)

  const reorder = (next: ZikirQuote[]) =>
    run(() =>
      Promise.all(
        next.flatMap((q, i) =>
          q.sort_order === i + 1 ? [] : [zikirApi(`quotes/${q.id}`, 'PATCH', { sort_order: i + 1 })]
        )
      )
    )

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-gray-600">The app shows one quote a day. Drag to reorder.</p>
        <Button className={PRIMARY} onClick={() => setEditing('new')}>
          <Plus /> Add quote
        </Button>
      </div>

      <Card className="bg-white border-gray-200 overflow-hidden">
        {quotes.length === 0 && <p className="p-8 text-center text-sm text-gray-500">No quotes yet.</p>}
        <SortableList items={quotes} onReorder={reorder} disabled={busy} getLabel={(q) => q.source}>
          {(q) => (
            <>
              <div className="min-w-0 flex-1 basis-48">
                <p className="text-sm text-gray-900">{q.text}</p>
                <p className="flex items-center gap-2 text-xs text-gray-500">
                  {q.source}
                  {!q.is_active && <Badge variant="warning">Hidden</Badge>}
                </p>
              </div>
              <ActiveSwitch
                active={q.is_active}
                label={q.source}
                disabled={busy}
                onChange={(is_active) => run(() => zikirApi(`quotes/${q.id}`, 'PATCH', { is_active }))}
              />
              <button aria-label={`Edit ${q.source}`} onClick={() => setEditing(q)} className="text-gray-500 hover:text-gray-900">
                <Pencil className="h-4 w-4" />
              </button>
              <button aria-label={`Delete ${q.source}`} onClick={() => setDeleting(q)} className="text-red-500 hover:text-red-700">
                <Trash2 className="h-4 w-4" />
              </button>
            </>
          )}
        </SortableList>
      </Card>

      {editing && (
        <QuoteDialog
          quote={editing === 'new' ? null : editing}
          saving={busy}
          onClose={() => setEditing(null)}
          onSave={async (body) => {
            const ok = await run(
              () =>
                editing === 'new'
                  ? zikirApi('quotes', 'POST', {
                      ...body,
                      sort_order: Math.max(0, ...quotes.map((q) => q.sort_order)) + 1,
                    })
                  : zikirApi(`quotes/${editing.id}`, 'PATCH', body),
              'Quote saved'
            )
            if (ok) setEditing(null)
          }}
        />
      )}

      <ConfirmDialog
        open={!!deleting}
        title="Delete this quote?"
        description={`"${deleting?.text}" cannot be restored.`}
        confirmText="Delete"
        isLoading={busy}
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          await run(() => zikirApi(`quotes/${deleting!.id}`, 'DELETE'), 'Quote deleted')
          setDeleting(null)
        }}
      />
    </div>
  )
}

function QuoteDialog({
  quote,
  saving,
  onClose,
  onSave,
}: {
  quote: ZikirQuote | null
  saving: boolean
  onClose: () => void
  onSave: (body: object) => void
}) {
  const [text, setText] = useState(quote?.text ?? '')
  const [source, setSource] = useState(quote?.source ?? '')

  return (
    <Modal
      title={quote ? 'Edit quote' : 'Add quote'}
      onClose={onClose}
      saving={saving}
      canSave={!!text.trim() && !!source.trim()}
      onSave={() => onSave({ text, source })}
    >
      <Field label="Text">
        <textarea
          value={text}
          maxLength={1000}
          rows={3}
          onChange={(e) => setText(e.target.value)}
          className={TEXTAREA}
        />
      </Field>
      <Field label="Source" hint="For example: Al-Baqarah 2:152">
        <Input value={source} maxLength={300} onChange={(e) => setSource(e.target.value)} />
      </Field>
    </Modal>
  )
}
