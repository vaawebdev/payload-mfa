import type { CollectionConfig } from 'payload'

export const checkCollection = ({
  auth,
  folders,
  slug,
  trash,
  versions,
}: CollectionConfig): void => {
  const useAPIKey = typeof auth === 'object' && auth.useAPIKey
  if (trash) throw new Error(`mfa: \`trash\` is not supported in "${slug}"`)
  if (versions) throw new Error(`mfa: \`versions\` is not supported in "${slug}"`)
  if (folders) throw new Error(`mfa: \`folders\` is not supported in "${slug}"`)
  if (typeof useAPIKey === 'object' && useAPIKey.reveal) {
    throw new Error(`mfa: \`auth.useAPIKey.reveal\` must stay off in "${slug}"`)
  }
}
