import { useId, useState } from 'react'
import type { MfaMethod, MfaStepOutput } from '../../types.ts'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'
import { METHOD_COPY } from './method-copy.ts'
import { MethodForm } from './method-form.tsx'
import { OtherMethods } from './other-methods.tsx'
import { ResendCode } from './resend-code.tsx'

export type SecondStepProps = {
  step: MfaStepOutput
  verifyPath: '/confirm/verify' | '/login/verify'
  onPassed: () => Promise<void>
  onCancel: () => void
  cancelLabel: string
  reason?: string
}

export const SecondStep = ({
  step,
  verifyPath,
  onPassed,
  onCancel,
  cancelLabel,
  reason,
}: SecondStepProps) => {
  const { token, methods, passkeyOptions, resendInSeconds } = step
  const apiRoute = useApiRoute()
  const descriptionId = useId()
  const [method, setMethod] = useState<MfaMethod>(methods[0])

  const verify = async (answer: Record<string, unknown>) => {
    await requestMfa({ apiRoute, path: verifyPath, body: { token, method, ...answer } })
    await onPassed()
  }

  return (
    <div className="mfa-step">
      <h1>{METHOD_COPY[method].title}</h1>
      {reason && <p>{reason}</p>}
      <p id={descriptionId}>{METHOD_COPY[method].description}</p>
      <MethodForm
        key={method}
        method={method}
        passkeyOptions={passkeyOptions}
        describedBy={descriptionId}
        onAnswer={verify}
      />
      {method === 'email' && resendInSeconds !== null && (
        <ResendCode token={token} waitSeconds={resendInSeconds} />
      )}
      <OtherMethods methods={methods.filter((other) => other !== method)} onChoose={setMethod} />
      <button type="button" className="mfa-link" onClick={onCancel} data-testid="mfa-step-cancel">
        {cancelLabel}
      </button>
    </div>
  )
}
