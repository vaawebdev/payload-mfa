import type { MfaStatusCredential } from '../../types.ts'
import { MethodRow } from './method-row.tsx'
import { RowButton } from './row-button.tsx'

export type CredentialRowProps = {
  credential: MfaStatusCredential
  onRename: () => void
  onRemove: () => void
}

const formatDate = (date: string) =>
  new Date(date).toLocaleDateString('en-US', { dateStyle: 'medium', timeZone: 'UTC' })

export const CredentialRow = ({ credential, onRename, onRemove }: CredentialRowProps) => {
  const { id, kind, name, createdAt, lastUsedAt } = credential
  const kindName = kind === 'passkey' ? 'Passkey' : 'Security key'
  const usage = lastUsedAt
    ? `last used ${formatDate(lastUsedAt)}`
    : `added ${formatDate(createdAt)}`

  return (
    <MethodRow title={name} description={`${kindName}, ${usage}`} testId={`mfa-credential-${id}`}>
      <RowButton label="Rename" testId="mfa-credential-rename" onClick={onRename} />
      <RowButton label="Remove" testId="mfa-credential-remove" onClick={onRemove} />
    </MethodRow>
  )
}
