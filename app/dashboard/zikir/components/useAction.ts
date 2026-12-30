'use client'

import { useState } from 'react'
import toast from 'react-hot-toast'
import { errorMessage } from './api'

// Runs a change, reloads the lists, and shows the result.
// Reloads on failure too, so the page always shows what is really saved.
export function useAction(onChanged: () => Promise<void>) {
  const [busy, setBusy] = useState(false)

  const run = async (action: () => Promise<unknown>, success?: string): Promise<boolean> => {
    setBusy(true)
    let ok = true
    try {
      await action()
      if (success) toast.success(success)
    } catch (err) {
      ok = false
      toast.error(errorMessage(err))
    }
    await onChanged()
    setBusy(false)
    return ok
  }

  return { busy, run }
}
