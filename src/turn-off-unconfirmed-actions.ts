import type { CollectionConfig } from 'payload'

export const turnOffUnconfirmedActions = (collection: CollectionConfig): CollectionConfig => {
  const { admin, upload } = collection
  return {
    ...collection,
    disableBulkEdit: true,
    admin: { ...admin, disableCopyToLocale: true },
    ...(upload && {
      upload: { ...(typeof upload === 'object' && upload), bulkUpload: false },
    }),
  }
}
