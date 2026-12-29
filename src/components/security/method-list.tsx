import type { MfaStatus, MfaStatusCredential } from '../../types.ts'
import { CredentialRow } from './credential-row.tsx'
import { MethodRow } from './method-row.tsx'
import type { RemoveTarget } from './remove-dialog.tsx'
import { RowButton } from './row-button.tsx'

export type MethodListProps = {
  status: MfaStatus
  rpId: string
  onRename: (credential: MfaStatusCredential) => void
  onRemove: (target: RemoveTarget) => void
  onReplaceRecoveryCodes: () => void
}

export const MethodList = ({
  status,
  rpId,
  onRename,
  onRemove,
  onReplaceRecoveryCodes,
}: MethodListProps) => {
  const { credentials, hasTotp, recoveryCodesLeft } = status
  if (credentials.length === 0 && !hasTotp) return null

  return (
    <ul>
      {credentials.map((credential) => (
        <CredentialRow
          key={credential.id}
          credential={credential}
          isUsable={credential.rpId === rpId}
          onRename={() => onRename(credential)}
          onRemove={() =>
            onRemove({ name: credential.name, path: `/credentials/${credential.id}` })
          }
        />
      ))}
      {hasTotp && (
        <MethodRow
          title="Authenticator app"
          description="6-digit codes from your app"
          testId="mfa-totp"
        >
          <RowButton
            label="Remove"
            testId="mfa-totp-remove"
            onClick={() => onRemove({ name: 'authenticator app', path: '/totp' })}
          />
        </MethodRow>
      )}
      <MethodRow
        title="Recovery codes"
        description={`${recoveryCodesLeft} left`}
        testId="mfa-recovery"
      >
        <RowButton
          label="Get new codes"
          testId="mfa-recovery-replace"
          onClick={onReplaceRecoveryCodes}
        />
      </MethodRow>
    </ul>
  )
}
