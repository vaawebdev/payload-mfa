import type { CollectionAfterLoginHook } from 'payload'

export const forgetUser: CollectionAfterLoginHook = ({ req }) => {
  req.user = null
}
