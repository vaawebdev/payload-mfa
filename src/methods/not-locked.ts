import type { Where } from 'payload'

export const notLocked = (): Where => ({
  or: [
    { lockedUntil: { exists: false } },
    { lockedUntil: { less_than: new Date().toISOString() } },
  ],
})
