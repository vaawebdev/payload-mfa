import { resetUser } from '../methods/reset-user.ts'
import { sendNotice } from '../methods/send-notice.ts'
import { MfaError } from '../mfa-error.ts'
import { findUser } from '../sessions/find-user.ts'
import { getSession } from '../sessions/get-session.ts'
import { requireConfirmation } from '../sessions/require-confirmation.ts'
import { createEndpoint } from './create-endpoint.ts'

export const userReset = createEndpoint({
  method: 'post',
  path: '/mfa/users/:id/reset',
  run: async ({ req, options }) => {
    const { payload, routeParams } = req
    const { userId, email } = getSession(req)
    const notAllowed = new MfaError('not_allowed', 'You cannot reset this user.', 403)
    if (!(await options.canResetUser?.({ req }))) throw notAllowed
    const user = await findUser(payload, String(routeParams?.id))
    if (String(user.id) === userId) throw notAllowed
    await requireConfirmation(req, options)
    await resetUser(payload, user.id)
    payload.logger.info({ userId: user.id, resetBy: userId }, 'Reset sign-in methods')
    await sendNotice(payload, options, {
      email: user.email,
      title: 'Your sign-in methods were reset',
      message: `${email} removed your passkeys, authenticator app and recovery codes. Sign in with your password${options.required ? ' and an emailed code' : ''}.`,
      advice: 'If you did not ask for this, contact them.',
    })
    return { ok: true }
  },
})
