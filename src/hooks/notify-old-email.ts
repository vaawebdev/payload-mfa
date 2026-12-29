import type { CollectionAfterChangeHook } from 'payload'
import { sendNotice } from '../methods/send-notice.ts'
import type { MfaOptions } from '../types.ts'

export const notifyOldEmail =
  (options: MfaOptions): CollectionAfterChangeHook =>
  async ({ data, doc, operation, previousDoc, req }) => {
    const newEmail = data.email?.trim().toLowerCase()
    if (operation !== 'update' || !newEmail || newEmail === previousDoc.email) return doc

    await sendNotice(req.payload, options, {
      email: previousDoc.email,
      title: 'Your account email was changed',
      message: 'This address can no longer be used to sign in to your account.',
      advice: 'If this was not you, contact another admin right away.',
    })
    return doc
  }
