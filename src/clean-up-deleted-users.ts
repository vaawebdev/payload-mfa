import type { CollectionConfig } from 'payload'
import { removeDeletedUser } from './hooks/remove-deleted-user.ts'

export const cleanUpDeletedUsers = (collection: CollectionConfig): CollectionConfig => ({
  ...collection,
  hooks: {
    ...collection.hooks,
    afterDelete: [...(collection.hooks?.afterDelete ?? []), removeDeletedUser],
  },
})
