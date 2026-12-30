import { z } from 'zod'
import { hourSchema, ICON_KEYS, slugSchema, targetSchema } from './validation'

const hoursPair = (v: { recommend_from_hour?: number | null; recommend_to_hour?: number | null }) =>
  (v.recommend_from_hour == null) === (v.recommend_to_hour == null)

const HOURS_MSG = 'recommend_from_hour and recommend_to_hour must both be set or both be null'

export const categoryCreateSchema = z
  .object({
    id: slugSchema.min(1),
    time_label: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500).default(''),
    icon_key: z.enum(ICON_KEYS).default('general'),
    recommend_from_hour: hourSchema.nullable().default(null),
    recommend_to_hour: hourSchema.nullable().default(null),
    sort_order: z.number().int().default(0),
    is_active: z.boolean().default(true),
  })
  .strict()
  .refine(hoursPair, HOURS_MSG)

export const categoryUpdateSchema = z
  .object({
    time_label: z.string().trim().min(1).max(100),
    title: z.string().trim().min(1).max(100),
    description: z.string().trim().max(500),
    icon_key: z.enum(ICON_KEYS),
    recommend_from_hour: hourSchema.nullable(),
    recommend_to_hour: hourSchema.nullable(),
    sort_order: z.number().int(),
    is_active: z.boolean(),
  })
  .partial()
  .strict()
  .refine((v) => v.recommend_from_hour === undefined && v.recommend_to_hour === undefined ? true : hoursPair(v), HOURS_MSG)

export const categoryItemsSchema = z
  .object({
    item_ids: z.array(slugSchema.min(1)).max(500),
  })
  .strict()

export const itemCreateSchema = z
  .object({
    id: slugSchema.min(1),
    arabic: z.string().trim().min(1).max(4000),
    transliteration: z.string().trim().min(1).max(300),
    meaning: z.string().trim().min(1).max(2000),
    target: targetSchema,
    source: z.string().trim().min(1, 'source is required').max(500),
    audio_url: z.string().url().nullable().default(null),
    is_active: z.boolean().default(true),
  })
  .strict()

export const itemUpdateSchema = z
  .object({
    arabic: z.string().trim().min(1).max(4000),
    transliteration: z.string().trim().min(1).max(300),
    meaning: z.string().trim().min(1).max(2000),
    target: targetSchema,
    source: z.string().trim().min(1).max(500),
    audio_url: z.string().url().nullable(),
    is_active: z.boolean(),
  })
  .partial()
  .strict()

export const quoteCreateSchema = z
  .object({
    text: z.string().trim().min(1).max(1000),
    source: z.string().trim().min(1).max(300),
    sort_order: z.number().int().default(0),
    is_active: z.boolean().default(true),
  })
  .strict()

export const quoteUpdateSchema = z
  .object({
    text: z.string().trim().min(1).max(1000),
    source: z.string().trim().min(1).max(300),
    sort_order: z.number().int(),
    is_active: z.boolean(),
  })
  .partial()
  .strict()
