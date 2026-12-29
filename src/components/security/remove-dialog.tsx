import { ConfirmationModal } from '@payloadcms/ui'
import { REMOVE_DIALOG } from './dialogs.ts'

export type RemoveTarget = {
  name: string
  path: string
}

export type RemoveDialogProps = {
  target: RemoveTarget | null
  isLastMethod: boolean
  isRequired: boolean
  onConfirm: (target: RemoveTarget) => void
}

const getLastMethodText = (isRequired: boolean) =>
  isRequired
    ? 'After this, we will email you a code each time you sign in. Your recovery codes will stop working.'
    : 'After this, only your password protects your account. Your recovery codes will stop working.'

export const RemoveDialog = ({
  target,
  isLastMethod,
  isRequired,
  onConfirm,
}: RemoveDialogProps) => (
  <ConfirmationModal
    modalSlug={REMOVE_DIALOG}
    heading={`Remove ${target?.name ?? ''}?`}
    body={
      isLastMethod
        ? getLastMethodText(isRequired)
        : 'You will no longer be able to sign in with it.'
    }
    confirmLabel="Remove"
    onConfirm={() => {
      if (target) onConfirm(target)
    }}
  />
)
