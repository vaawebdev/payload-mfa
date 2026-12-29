import type { CollectionConfig } from 'payload'
import { DELETE_MANY_DIALOG, PACKAGE_PATH } from './constants.ts'
import { confirmOperations } from './hooks/confirm-operations.ts'
import { turnOffUnconfirmedActions } from './turn-off-unconfirmed-actions.ts'
import type { MfaOptions } from './types.ts'

export const protectCollection = (
  incomingCollection: CollectionConfig,
  options: MfaOptions,
): CollectionConfig => {
  const collection = turnOffUnconfirmedActions(incomingCollection)
  return {
    ...collection,
    disableDuplicate: true,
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
        confirmOperations(options, ['create', 'update', 'delete']),
      ],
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
              path: `${PACKAGE_PATH}/client#ConfirmOnEdit`,
              clientProps: { isEveryChange: true },
            },
          },
        },
      },
    ],
  }
}
