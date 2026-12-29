import { Button, useModal } from '@payloadcms/ui'
import { QRCodeSVG } from 'qrcode.react'
import { useId, useRef, type FormEvent } from 'react'
import type { MfaStatusOutput } from '../../types.ts'
import { CodeField } from '../shared/code-field.tsx'
import { ErrorMessage } from '../shared/error-message.tsx'
import { getField } from '../shared/get-field.ts'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'
import { useTask } from '../shared/use-task.ts'
import { TOTP_DIALOG } from './dialogs.ts'

export type TotpSetup = {
  token: string
  secret: string
  url: string
}

export type TotpFormProps = {
  setup: TotpSetup
  onAdded: (output: MfaStatusOutput) => void
}

export const TotpForm = ({ setup, onAdded }: TotpFormProps) => {
  const apiRoute = useApiRoute()
  const { closeModal } = useModal()
  const { isPending, failures, error, run } = useTask()
  const descriptionId = useId()
  const formRef = useRef<HTMLFormElement>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const code = getField(event.currentTarget, 'code')
    if (isPending) return
    void run(async () => {
      const output = await requestMfa<MfaStatusOutput>({
        apiRoute,
        path: '/totp',
        body: { token: setup.token, code },
      })
      closeModal(TOTP_DIALOG)
      onAdded(output)
    })
  }

  return (
    <form ref={formRef} className="mfa-form" onSubmit={submit}>
      <h1>Add an authenticator app</h1>
      <p id={descriptionId}>
        Scan the QR code with your app, or enter the key by hand. Then enter the 6-digit code.
      </p>
      <div className="mfa-qr">
        <QRCodeSVG value={setup.url} size={176} marginSize={3} />
      </div>
      <code className="mfa-secret" data-testid="mfa-totp-secret">
        {setup.secret}
      </code>
      <CodeField
        key={failures}
        name="code"
        label="Code"
        isWrong={failures > 0}
        describedBy={descriptionId}
        onComplete={() => formRef.current?.requestSubmit()}
      />
      <ErrorMessage message={error} />
      <div className="mfa-actions">
        <Button
          type="button"
          buttonStyle="secondary"
          margin={false}
          onClick={() => closeModal(TOTP_DIALOG)}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          margin={false}
          disabled={isPending}
          extraButtonProps={{ 'data-testid': 'mfa-totp-submit' }}
        >
          Add app
        </Button>
      </div>
    </form>
  )
}
