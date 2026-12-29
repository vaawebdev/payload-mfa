import type { CollectionAfterLoginHook } from 'payload'
import { SIGNING_IN_CONTEXT } from '../constants.ts'

export const forgetUser: CollectionAfterLoginHook = ({ req }) => {
  req.context[SIGNING_IN_CONTEXT] = false
  req.user = null
}
