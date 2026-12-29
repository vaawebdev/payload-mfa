'use client'

import { ConfirmationModal, toast, useModal } from '@payloadcms/ui'
import '../mfa.css'
import { requestMfa } from '../shared/request-mfa.ts'
import { ConfirmDialog } from './confirm-dialog.tsx'
import { RESET_DIALOG } from './dialogs.ts'
import { RowButton } from './row-button.tsx'
import { useConfirmedTask } from './use-confirmed-task.ts'

export type ResetSectionProps = {
  userId: string
  isRequired: boolean
}

export const ResetSection = ({ userId, isRequired }: ResetSectionProps) => {
  const confirmedTask = useConfirmedTask()
  const { apiRoute, run } = confirmedTask
  const { openModal } = useModal()

  const reset = () => {
    void run(async () => {
      await requestMfa({ apiRoute, path: `/users/${userId}/reset` })
      toast.success('Sign-in methods reset')
    })
  }

  return (
    <section className="mfa-section" data-testid="mfa-reset-section">
      <h3>Sign-in security</h3>
      <p>If this person lost their phone or is locked out, reset how they sign in.</p>
      <div className="mfa-actions">
        <RowButton
          label="Reset sign-in methods"
          testId="mfa-reset"
          onClick={() => openModal(RESET_DIALOG)}
        />
      </div>
      <ConfirmDialog {...confirmedTask} />
      <ConfirmationModal
        modalSlug={RESET_DIALOG}
        heading="Reset sign-in methods?"
        body={`This removes the passkeys, security keys, authenticator app and recovery codes of this person and signs them out. They will sign in with their password${isRequired ? ' and an emailed code' : ''}.`}
        confirmLabel="Reset"
        onConfirm={reset}
      />
    </section>
  )
}
