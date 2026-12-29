import type { Config } from 'payload'
import { checkCollection } from './check-collection.ts'

export const checkCollections = ({ collections = [] }: Config, slugs: string[]): void => {
  for (const slug of slugs) {
    const collection = collections.find((candidate) => candidate.slug === slug)
    if (!collection) {
      throw new Error(`mfa: there is no "${slug}" collection for \`confirmCollections\``)
    }
    checkCollection(collection)
    if (collection.orderable) throw new Error(`mfa: \`orderable\` is not supported in "${slug}"`)
  }
}
