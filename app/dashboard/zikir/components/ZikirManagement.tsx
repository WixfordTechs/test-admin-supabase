'use client'

import { useCallback, useEffect, useState } from 'react'
import { BookOpenText, LayoutGrid, Quote, RefreshCw } from 'lucide-react'
import { Button } from '@/app/components/ui/button'
import type { ZikirCategory, ZikirItem, ZikirQuote } from '@/lib/types/zikir'
import { errorMessage, zikirApi } from './api'
import CategoriesPanel from './CategoriesPanel'
import ItemsPanel from './ItemsPanel'
import QuotesPanel from './QuotesPanel'

const TABS = [
  { label: 'Categories', value: 'categories', icon: LayoutGrid },
  { label: 'Dhikr', value: 'items', icon: BookOpenText },
  { label: 'Quotes', value: 'quotes', icon: Quote },
] as const

interface ZikirData {
  categories: ZikirCategory[]
  items: ZikirItem[]
  quotes: ZikirQuote[]
}

export default function ZikirManagement() {
  const [tab, setTab] = useState<(typeof TABS)[number]['value']>('categories')
  const [data, setData] = useState<ZikirData | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [c, i, q] = await Promise.all([
        zikirApi<Pick<ZikirData, 'categories'>>('categories'),
        zikirApi<Pick<ZikirData, 'items'>>('items'),
        zikirApi<Pick<ZikirData, 'quotes'>>('quotes'),
      ])
      setData({ ...c, ...i, ...q })
      setError(null)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between flex-wrap gap-3">
        <div className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-medium transition-colors ${
                tab === t.value ? 'bg-gray-900 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              }`}
            >
              <t.icon className="h-4 w-4" />
              {t.label}
              {data && <span className="text-xs opacity-70">{data[t.value].length}</span>}
            </button>
          ))}
        </div>
        <Button variant="outline" className="text-black" onClick={load} disabled={loading}>
          <RefreshCw className={loading ? 'animate-spin' : ''} />
          Refresh
        </Button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          Could not load Zikir data: {error}
        </div>
      )}

      {!data ? (
        loading && (
          <div className="flex items-center justify-center h-48">
            <RefreshCw className="h-7 w-7 animate-spin text-gray-400" />
          </div>
        )
      ) : tab === 'categories' ? (
        <CategoriesPanel categories={data.categories} items={data.items} onChanged={load} />
      ) : tab === 'items' ? (
        <ItemsPanel items={data.items} categories={data.categories} onChanged={load} />
      ) : (
        <QuotesPanel quotes={data.quotes} onChanged={load} />
      )}
    </div>
  )
}
