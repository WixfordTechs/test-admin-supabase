import { NextResponse } from 'next/server'

// Shared response helpers so every Zikir route returns the same shape.
// Success: { success: true, data: {...} }
// Error:   { success: false, message: "..." }

export function ok<T extends object>(data: T, status = 200) {
  return NextResponse.json({ success: true, data }, { status })
}

export function fail(message: string, status: 400 | 401 | 403 | 404 | 500) {
  return NextResponse.json({ success: false, message }, { status })
}

// Maps Postgres errors to HTTP status codes.
export function dbFail(error: { code?: string; message: string }) {
  switch (error.code) {
    case '23505': // unique violation
      return fail('Already exists', 400)
    case '23514': // check constraint
    case '23503': // foreign key
    case '22P02': // invalid text representation (e.g. bad uuid)
      return fail(error.message, 400)
    case 'P0002': // raised by our own functions when a row is missing
      return fail('Not found', 404)
    default:
      console.error('[zikir] database error:', error)
      return fail('Internal server error', 500)
  }
}
