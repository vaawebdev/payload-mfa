import type { CollectionConfig } from 'payload'
import { confirmOperations } from './hooks/confirm-operations.ts'
import { forgetUser } from './hooks/forget-user.ts'
import { lockBeforeLogout } from './hooks/lock-before-logout.ts'
import { lockBeforeSaving } from './hooks/lock-before-saving.ts'
import { markPasswordReset } from './hooks/mark-password-reset.ts'
import { notifyOldEmail } from './hooks/notify-old-email.ts'
import { protectSignInDetails } from './hooks/protect-sign-in-details.ts'
import { requireSecondStep } from './hooks/require-second-step.ts'
import { DELETE_MANY_DIALOG, PACKAGE_PATH } from './constants.ts'
import { turnOffUnconfirmedActions } from './turn-off-unconfirmed-actions.ts'
import type { MfaOptions } from './types.ts'

export const protectUsers = (
  incomingCollection: CollectionConfig,
  options: MfaOptions,
): CollectionConfig => {
  const collection = turnOffUnconfirmedActions(incomingCollection)
  const isEveryChange = options.confirmCollections?.includes(collection.slug) ?? false

  return {
    ...collection,
    admin: {
      ...collection.admin,
      components: {
        ...collection.admin?.components,
        beforeList: [
          ...(collection.admin?.components?.beforeList ?? []),
          {
            path: `${PACKAGE_PATH}/client#ConfirmOnDialog`,
            clientProps: { dialogs: [DELETE_MANY_DIALOG] },
          },
        ],
      },
    },
    hooks: {
      ...collection.hooks,
      beforeOperation: [
        ...(collection.hooks?.beforeOperation ?? []),
        markPasswordReset,
        lockBeforeSaving,
        confirmOperations(options, ['create', 'delete', ...(isEveryChange ? ['update'] : [])]),
      ],
      beforeLogin: [requireSecondStep, ...(collection.hooks?.beforeLogin ?? [])],
      afterLogin: [forgetUser, ...(collection.hooks?.afterLogin ?? [])],
      afterLogout: [...(collection.hooks?.afterLogout ?? []), lockBeforeLogout],
      beforeValidate: [protectSignInDetails(options), ...(collection.hooks?.beforeValidate ?? [])],
      beforeChange: [...(collection.hooks?.beforeChange ?? []), protectSignInDetails(options)],
      afterChange: [...(collection.hooks?.afterChange ?? []), notifyOldEmail(options)],
    },
    fields: [
      ...collection.fields,
      {
        name: 'mfaSecurity',
        type: 'ui',
        admin: {
          disableListColumn: true,
          components: {
            Field: {
              path: `${PACKAGE_PATH}/rsc#SecurityField`,
              serverProps: {
                canResetUser: options.canResetUser,
                rpId: new URL(options.serverURL).hostname,
                isRequired: options.required,
                isEveryChange,
              },
            },
          },
        },
      },
    ],
  }
}
