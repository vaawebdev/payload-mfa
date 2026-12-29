import { LockedAuth } from 'payload'
import type { MfaUser } from '../types.ts'

export const assertNotLocked = ({ lockUntil }: MfaUser): void => {
  if (lockUntil && new Date(lockUntil).getTime() > Date.now()) throw new LockedAuth()
}
