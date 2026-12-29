import { ConfirmationModal } from '@payloadcms/ui'
import { REPLACE_CODES_DIALOG } from './dialogs.ts'

export type ReplaceCodesDialogProps = {
  onConfirm: () => void
}

export const ReplaceCodesDialog = ({ onConfirm }: ReplaceCodesDialogProps) => (
  <ConfirmationModal
    modalSlug={REPLACE_CODES_DIALOG}
    heading="Get new recovery codes?"
    body="Your current recovery codes will stop working right away."
    confirmLabel="Get new codes"
    onConfirm={onConfirm}
  />
)
