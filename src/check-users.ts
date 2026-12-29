import type { CollectionConfig } from 'payload'
import { checkCollection } from './check-collection.ts'

export const checkUsers = (collection?: CollectionConfig): void => {
  const auth = collection?.auth
  if (!auth) throw new Error('mfa: set `admin.user` to an auth collection of this config')
  checkCollection(collection)
  if (auth === true) return
  if (auth.useSessions === false) throw new Error('mfa: `auth.useSessions` must stay on')
  if (auth.maxLoginAttempts === 0) throw new Error('mfa: `auth.maxLoginAttempts` must stay on')
  if (auth.disableLocalStrategy) throw new Error('mfa: `auth.disableLocalStrategy` must stay off')
  if (auth.loginWithUsername) throw new Error('mfa: `auth.loginWithUsername` is not supported')
}
