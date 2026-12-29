import type { Payload } from 'payload'
import type { MfaUser } from '../types.ts'
import { cannotSignIn } from './find-user.ts'
import { getUsersCollection } from './get-users-collection.ts'

export const assertVerified = (payload: Payload, { _verified }: MfaUser): void => {
  if (getUsersCollection(payload).auth.verify && _verified === false) throw cannotSignIn()
}
