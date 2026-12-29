import { LockedAuth } from 'payload'
import type { MfaUser } from '../types.ts'

export const isLocked = ({ lockUntil }: MfaUser): boolean =>
  Boolean(lockUntil && new Date(lockUntil).getTime() > Date.now())

export const assertNotLocked = (user: MfaUser): void => {
  if (isLocked(user)) throw new LockedAuth()
}
