// Used when a user has no zikir_user_state row yet.
export const DEFAULT_SETTINGS = {
  daily_goal: 33,
  sound_enabled: true,
  vibration_enabled: true,
  reflection_enabled: true,
} as const

// Allowed audio uploads for admin dhikr audio.
export const ALLOWED_AUDIO_TYPES: Record<string, string> = {
  'audio/mpeg': 'mp3',
  'audio/mp4': 'm4a',
  'audio/x-m4a': 'm4a',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
}

// Vercel serverless functions reject request bodies above ~4.5 MB.
export const MAX_AUDIO_BYTES = 4 * 1024 * 1024

export const ZIKIR_AUDIO_BUCKET = 'zikir-audio'
