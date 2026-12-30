'use client'

import { useState } from 'react'
import { ArrowDown, ArrowUp, GripVertical, X } from 'lucide-react'
import { Button } from '@/app/components/ui/button'
import { Card } from '@/app/components/ui/card'

export const PRIMARY = 'bg-emerald-600 text-white hover:bg-emerald-700'
export const TEXTAREA =
  'flex w-full text-black rounded-md border border-gray-300 bg-white px-3 py-2 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-emerald-500'

export function Field({
  label,
  hint,
  children,
}: {
  label: string
  hint?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="block text-sm font-medium text-gray-700 mb-1">{label}</span>
      {children}
      {hint && <span className="block text-xs text-gray-500 mt-1">{hint}</span>}
    </label>
  )
}

export function Modal({
  title,
  onClose,
  onSave,
  saving,
  canSave,
  children,
}: {
  title: string
  onClose: () => void
  onSave: () => void
  saving: boolean
  canSave: boolean
  children: React.ReactNode
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/50 p-4 overflow-y-auto">
      <Card className="w-full max-w-lg p-6 my-8 bg-white border-gray-200">
        <form
          role="dialog"
          aria-modal="true"
          aria-label={title}
          onSubmit={(e) => {
            e.preventDefault()
            if (canSave && !saving) onSave()
          }}
        >
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
            <button type="button" aria-label="Close" onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="h-5 w-5" />
            </button>
          </div>
          <div className="space-y-4">{children}</div>
          <div className="flex justify-end gap-2 mt-6">
            <Button type="button" variant="outline" className="text-black" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button type="submit" className={PRIMARY} disabled={saving || !canSave}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  )
}

export function ActiveSwitch({
  active,
  label,
  onChange,
  disabled,
}: {
  active: boolean
  label: string
  onChange: (next: boolean) => void
  disabled?: boolean
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={active}
      aria-label={`${label}: visible in app`}
      title={active ? 'Visible in app' : 'Hidden from app'}
      disabled={disabled}
      onClick={() => onChange(!active)}
      className={`relative h-5 w-9 shrink-0 rounded-full transition-colors disabled:opacity-50 ${
        active ? 'bg-emerald-600' : 'bg-gray-300'
      }`}
    >
      <span
        className={`absolute top-0.5 left-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${
          active ? 'translate-x-4' : ''
        }`}
      />
    </button>
  )
}

function move<T>(list: T[], from: number, to: number): T[] {
  const next = [...list]
  next.splice(to, 0, ...next.splice(from, 1))
  return next
}

// Drag a row to reorder it, or use the arrow buttons (keyboard and touch).
export function SortableList<T extends { id: string }>({
  items,
  onReorder,
  disabled,
  getLabel,
  children,
}: {
  items: T[]
  onReorder: (next: T[]) => void
  disabled?: boolean
  getLabel: (item: T) => string
  children: (item: T) => React.ReactNode
}) {
  const [dragging, setDragging] = useState<number | null>(null)
  const [over, setOver] = useState<number | null>(null)

  const reset = () => {
    setDragging(null)
    setOver(null)
  }

  return (
    <ul className="divide-y divide-gray-100">
      {items.map((item, i) => (
        <li
          key={item.id}
          data-id={item.id}
          draggable={!disabled}
          onDragStart={(e) => {
            e.dataTransfer.effectAllowed = 'move'
            e.dataTransfer.setData('text/plain', item.id)
            setDragging(i)
          }}
          onDragOver={(e) => {
            if (dragging === null) return
            e.preventDefault()
            setOver(i)
          }}
          onDrop={(e) => {
            e.preventDefault()
            if (dragging !== null && dragging !== i) onReorder(move(items, dragging, i))
            reset()
          }}
          onDragEnd={reset}
          className={`flex flex-wrap items-center gap-3 px-4 py-3 ${dragging === i ? 'opacity-40' : ''} ${
            over === i && dragging !== i ? 'bg-emerald-50' : ''
          }`}
        >
          <GripVertical className="h-4 w-4 shrink-0 cursor-grab text-gray-400" aria-hidden />
          <div className="flex flex-col">
            <button
              type="button"
              aria-label={`Move ${getLabel(item)} up`}
              disabled={disabled || i === 0}
              onClick={() => onReorder(move(items, i, i - 1))}
              className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              aria-label={`Move ${getLabel(item)} down`}
              disabled={disabled || i === items.length - 1}
              onClick={() => onReorder(move(items, i, i + 1))}
              className="text-gray-400 hover:text-gray-700 disabled:opacity-30"
            >
              <ArrowDown className="h-3.5 w-3.5" />
            </button>
          </div>
          {children(item)}
        </li>
      ))}
    </ul>
  )
}
