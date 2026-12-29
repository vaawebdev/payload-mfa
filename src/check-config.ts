import type { Config } from 'payload'

export const checkConfig = ({ admin, email }: Config): void => {
  if (!email) throw new Error('mfa: set an `email` adapter, or nobody gets their codes')
  if (admin?.components?.views?.login) {
    throw new Error('mfa: remove your own `login` view, the plugin replaces it')
  }
  if (admin?.autoLogin && !admin.autoLogin.prefillOnly) {
    throw new Error('mfa: `admin.autoLogin` needs `prefillOnly`, or it skips the second step')
  }
}
