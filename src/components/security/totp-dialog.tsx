import type { MfaStatusOutput } from '../../types.ts'
import { Dialog } from './dialog.tsx'
import { TOTP_DIALOG } from './dialogs.ts'
import { TotpForm, type TotpSetup } from './totp-form.tsx'

export type TotpDialogProps = {
  setup: TotpSetup | null
  onAdded: (output: MfaStatusOutput) => void
}

export const TotpDialog = ({ setup, onAdded }: TotpDialogProps) => (
  <Dialog slug={TOTP_DIALOG} label="Add an authenticator app">
    {setup && <TotpForm key={setup.secret} setup={setup} onAdded={onAdded} />}
  </Dialog>
)
