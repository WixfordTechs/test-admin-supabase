export interface ZikirCategory {
  id: string
  time_label: string
  title: string
  description: string
  icon_key: string
  recommend_from_hour: number | null
  recommend_to_hour: number | null
  sort_order: number
  is_active: boolean
  item_ids: string[]
}

export interface ZikirItem {
  id: string
  arabic: string
  transliteration: string
  meaning: string
  target: number
  source: string
  audio_url: string | null
  is_active: boolean
}

export interface ZikirQuote {
  id: string
  text: string
  source: string
  sort_order: number
  is_active: boolean
}
