import { Button, toast, useModal } from '@payloadcms/ui'
import { Dialog } from './dialog.tsx'
import { RECOVERY_CODES_DIALOG } from './dialogs.ts'
import { downloadText } from './download-text.ts'
import { useIgnoreEscape } from './use-ignore-escape.ts'

export type RecoveryCodesDialogProps = {
  codes: string[]
}

export const RecoveryCodesDialog = ({ codes }: RecoveryCodesDialogProps) => {
  const { closeModal, isModalOpen } = useModal()
  useIgnoreEscape(isModalOpen(RECOVERY_CODES_DIALOG))

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(codes.join('\n'))
      toast.success('Recovery codes copied')
    } catch {
      toast.error('Could not copy the codes. Download them instead.')
    }
  }

  const download = () =>
    downloadText(`${window.location.hostname}-recovery-codes.txt`, `${codes.join('\n')}\n`)

  return (
    <Dialog slug={RECOVERY_CODES_DIALOG} label="Save your recovery codes">
      <h1>Save your recovery codes</h1>
      <p>
        If you lose your other sign-in methods, each code signs you in once. We will not show them
        again.
      </p>
      <ul className="mfa-codes" data-testid="mfa-recovery-codes">
        {codes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>
      <div className="mfa-actions">
        <Button type="button" buttonStyle="secondary" margin={false} onClick={copy}>
          Copy codes
        </Button>
        <Button
          type="button"
          buttonStyle="secondary"
          margin={false}
          onClick={download}
          extraButtonProps={{ 'data-testid': 'mfa-recovery-codes-download' }}
        >
          Download
        </Button>
        <Button
          type="button"
          margin={false}
          onClick={() => closeModal(RECOVERY_CODES_DIALOG)}
          extraButtonProps={{ 'data-testid': 'mfa-recovery-codes-close' }}
        >
          I saved them
        </Button>
      </div>
    </Dialog>
  )
}
