import { definePlugin, type Config } from 'payload'
import { checkCollections } from './check-collections.ts'
import { checkConfig } from './check-config.ts'
import { checkServerUrl } from './check-server-url.ts'
import { checkTransactions } from './check-transactions.ts'
import { checkUsers } from './check-users.ts'
import { cleanUpDeletedUsers } from './clean-up-deleted-users.ts'
import { MfaAccounts } from './collections/mfa-accounts.ts'
import { MfaChallenges } from './collections/mfa-challenges.ts'
import { MfaCredentials } from './collections/mfa-credentials.ts'
import { MfaRecoveryCodes } from './collections/mfa-recovery-codes.ts'
import { COMPONENT_PATHS, PACKAGE_PATH } from './constants.ts'
import { createEndpoints } from './endpoints/index.ts'
import { protectCollection } from './protect-collection.ts'
import { protectUsers } from './protect-users.ts'
import type { MfaPluginConfig } from './types.ts'

export { resetUser } from './methods/reset-user.ts'
export type { MfaPluginConfig } from './types.ts'

const RUN_LAST = 1000

export const mfa = definePlugin<MfaPluginConfig>({
  slug: PACKAGE_PATH,
  order: RUN_LAST,
  plugin: ({ config: incomingConfig, plugins: _plugins, ...pluginConfig }) => {
    const confirmCollections: string[] = pluginConfig.confirmCollections ?? []
    const users =
      incomingConfig.collections?.find(({ slug }) => slug === incomingConfig.admin?.user) ??
      incomingConfig.collections?.find(({ auth }) => auth)
    const config: Config = {
      ...incomingConfig,
      admin: {
        ...incomingConfig.admin,
        dependencies: {
          ...incomingConfig.admin?.dependencies,
          ...Object.fromEntries(
            COMPONENT_PATHS.map((path) => [path, { path, type: 'component' as const }]),
          ),
        },
      },
      collections: [
        ...(incomingConfig.collections ?? []).map((collection) =>
          collection === users ? cleanUpDeletedUsers(collection) : collection,
        ),
        MfaAccounts,
        MfaCredentials,
        MfaRecoveryCodes,
        MfaChallenges,
      ],
    }
    if (pluginConfig.disabled) return config

    checkConfig(config)
    checkUsers(users)
    checkCollections(config, confirmCollections)
    const serverURL = checkServerUrl(pluginConfig.serverURL ?? config.serverURL)

    const options = { ...pluginConfig, serverURL, required: pluginConfig.required ?? true }

    return {
      ...config,
      admin: {
        ...config.admin,
        components: {
          ...config.admin?.components,
          views: {
            ...config.admin?.components?.views,
            login: {
              Component: `${PACKAGE_PATH}/rsc#SignInView`,
              path: config.admin?.routes?.login ?? '/login',
              exact: true,
            },
          },
        },
      },
      collections: config.collections?.map((collection) => {
        if (collection.slug === users?.slug) return protectUsers(collection, options)
        return confirmCollections.includes(collection.slug)
          ? protectCollection(collection, options)
          : collection
      }),
      endpoints: [...(config.endpoints ?? []), ...createEndpoints(options)],
      onInit: async (payload) => {
        await checkTransactions(payload)
        await config.onInit?.(payload)
      },
    }
  },
})
