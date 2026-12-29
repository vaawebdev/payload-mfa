import type { PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import { getUsersCollection } from './get-users-collection.ts'
import { retryOnConflict } from './retry-on-conflict.ts'
import { SecondStepRequired, type SignInUser } from './second-step-required.ts'

export const signInAgain = () => new MfaError('bad_request', 'Sign in again.')

export const checkPassword = async (
  req: PayloadRequest,
  data: { email: string; password: string },
): Promise<SignInUser> => {
  const collection = getUsersCollection(req.payload).slug
  try {
    await retryOnConflict(() => req.payload.login({ collection, data, req }))
  } catch (error) {
    if (error instanceof SecondStepRequired) return error.user
    throw error
  }
  throw signInAgain()
}
