import { changeMethods } from '../methods/change-methods.ts'
import { getStatus } from '../methods/get-status.ts'
import { hasOwnMethod } from '../methods/has-own-method.ts'
import { replaceRecoveryCodes } from '../methods/replace-recovery-codes.ts'
import { MfaError } from '../mfa-error.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const recoveryCodesReplace = createEndpoint({
  method: 'post',
  path: '/mfa/recovery-codes',
  run: async ({ req, options }) =>
    changeMethods(req, options, async (userKey) => {
      await requireConfirmation(req, options)
      if (!hasOwnMethod(await getStatus(req, userKey))) {
        throw new MfaError('method_unavailable', 'Add a passkey or an authenticator app first.')
      }
      return {
        recoveryCodes: await replaceRecoveryCodes(req, userKey),
        notice: {
          title: 'Recovery codes replaced',
          message: 'Your old recovery codes no longer work.',
        },
      }
    }),
})
