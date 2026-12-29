import type { CollectionConfig, Field } from 'payload'

const nobody = () => false

export const privateCollection = (slug: string, fields: Field[]): CollectionConfig => ({
  slug,
  access: { create: nobody, read: nobody, update: nobody, delete: nobody },
  admin: { hidden: true },
  graphQL: false,
  lockDocuments: false,
  timestamps: false,
  fields,
})
