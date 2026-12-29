'use client'

import { useModal } from '@payloadcms/ui'
import { useState } from 'react'
import type {
  MfaCredentialKind,
  MfaStatus,
  MfaStatusCredential,
  MfaStatusOutput,
} from '../../types.ts'
import '../mfa.css'
import { requestMfa } from '../shared/request-mfa.ts'
import { ConfirmDialog } from './confirm-dialog.tsx'
import { REMOVE_DIALOG, RENAME_DIALOG, REPLACE_CODES_DIALOG, TOTP_DIALOG } from './dialogs.ts'
import { MethodList } from './method-list.tsx'
import { RecoveryCodesDialog } from './recovery-codes-dialog.tsx'
import { RemoveDialog, type RemoveTarget } from './remove-dialog.tsx'
import { RenameDialog } from './rename-dialog.tsx'
import { ReplaceCodesDialog } from './replace-codes-dialog.tsx'
import { RowButton } from './row-button.tsx'
import { TotpDialog } from './totp-dialog.tsx'
import type { TotpSetup } from './totp-form.tsx'
import { SecurityIntro } from './security-intro.tsx'
import { useAddCredential } from './use-add-credential.ts'
import { useSecurity } from './use-security.ts'

export type SecuritySectionProps = {
  initialStatus: MfaStatus
  rpId: string
  isRequired: boolean
}

export const SecuritySection = ({ initialStatus, rpId, isRequired }: SecuritySectionProps) => {
  const { confirmedTask, status, recoveryCodes, applyOutput } = useSecurity(initialStatus)
  const { apiRoute, run } = confirmedTask
  const { openModal } = useModal()
  const registerCredential = useAddCredential()
  const [renamed, setRenamed] = useState<MfaStatusCredential | null>(null)
  const [removed, setRemoved] = useState<RemoveTarget | null>(null)
  const [totpSetup, setTotpSetup] = useState<TotpSetup | null>(null)
  const methodCount = status.credentials.length + Number(status.hasTotp)

  const addCredential = (kind: MfaCredentialKind) =>
    run(async () => applyOutput(await registerCredential(kind)))

  const addTotp = () =>
    run(async () => {
      setTotpSetup(await requestMfa<TotpSetup>({ apiRoute, path: '/totp/setup' }))
      openModal(TOTP_DIALOG)
    })

  const replaceRecoveryCodes = () => {
    void run(async () => applyOutput(await requestMfa({ apiRoute, path: '/recovery-codes' })))
  }

  const askToRename = (credential: MfaStatusCredential) => {
    setRenamed(credential)
    openModal(RENAME_DIALOG)
  }

  const askToRemove = (target: RemoveTarget) => {
    setRemoved(target)
    openModal(REMOVE_DIALOG)
  }

  const remove = ({ path }: RemoveTarget) => {
    void run(async () =>
      applyOutput(await requestMfa<MfaStatusOutput>({ apiRoute, method: 'DELETE', path })),
    )
  }

  return (
    <section className="mfa-section" data-testid="mfa-section">
      <h3>Sign-in security</h3>
      <SecurityIntro hasMethod={methodCount > 0} isRequired={isRequired} />
      <MethodList
        status={status}
        rpId={rpId}
        onRename={askToRename}
        onRemove={askToRemove}
        onReplaceRecoveryCodes={() => openModal(REPLACE_CODES_DIALOG)}
      />
      <div className="mfa-actions">
        <RowButton
          label="Add a passkey"
          testId="mfa-add-passkey"
          onClick={() => addCredential('passkey')}
        />
        <RowButton
          label="Add a security key"
          testId="mfa-add-security-key"
          onClick={() => addCredential('security_key')}
        />
        {!status.hasTotp && (
          <RowButton label="Add an authenticator app" testId="mfa-add-totp" onClick={addTotp} />
        )}
      </div>
      <ConfirmDialog {...confirmedTask} />
      <TotpDialog setup={totpSetup} onAdded={applyOutput} />
      <RenameDialog credential={renamed} onRenamed={applyOutput} />
      <RemoveDialog
        target={removed}
        isLastMethod={methodCount === 1}
        isRequired={isRequired}
        onConfirm={remove}
      />
      <ReplaceCodesDialog onConfirm={replaceRecoveryCodes} />
      <RecoveryCodesDialog codes={recoveryCodes} />
    </section>
  )
}
