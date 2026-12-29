import type { MfaStatusCredential, MfaStatusOutput } from '../../types.ts'
import { Dialog } from './dialog.tsx'
import { RENAME_DIALOG } from './dialogs.ts'
import { RenameForm } from './rename-form.tsx'

export type RenameDialogProps = {
  credential: MfaStatusCredential | null
  onRenamed: (output: MfaStatusOutput) => void
}

export const RenameDialog = ({ credential, onRenamed }: RenameDialogProps) => (
  <Dialog slug={RENAME_DIALOG} label="Rename">
    {credential && <RenameForm key={credential.id} credential={credential} onRenamed={onRenamed} />}
  </Dialog>
)
