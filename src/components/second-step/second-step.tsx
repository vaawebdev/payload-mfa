import { useState } from 'react'
import type { MfaMethod, MfaStepOutput } from '../../types.ts'
import { ErrorMessage } from '../shared/error-message.tsx'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'
import { useTask } from '../shared/use-task.ts'
import { CodeForm } from './code-form.tsx'
import { METHOD_COPY } from './method-copy.ts'
import { OtherMethods } from './other-methods.tsx'
import { PasskeyForm } from './passkey-form.tsx'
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
  const [method, setMethod] = useState<MfaMethod>(methods[0])
  const { isPending, failures, error, setError, run } = useTask()

  const verify = async (answer: Record<string, unknown>) => {
    await requestMfa({ apiRoute, path: verifyPath, body: { token, method, ...answer } })
    await onPassed()
  }

  const choose = (next: MfaMethod) => {
    setError(null)
    setMethod(next)
  }

  return (
    <div className="mfa-step">
      <h1>{METHOD_COPY[method].title}</h1>
      {reason && <p>{reason}</p>}
      <p>{METHOD_COPY[method].description}</p>
      {method === 'passkey' && passkeyOptions && (
        <PasskeyForm
          options={passkeyOptions}
          isPending={isPending}
          onSubmit={(getCredential) =>
            run(async () => verify({ credential: await getCredential() }))
          }
        />
      )}
      {method !== 'passkey' && (
        <CodeForm
          key={method}
          method={method}
          isPending={isPending}
          failures={failures}
          onSubmit={(code) => run(() => verify({ code }))}
        />
      )}
      <ErrorMessage message={error} />
      {method === 'email' && resendInSeconds !== null && (
        <ResendCode token={token} waitSeconds={resendInSeconds} />
      )}
      <OtherMethods methods={methods.filter((other) => other !== method)} onChoose={choose} />
      <button type="button" className="mfa-link" onClick={onCancel} data-testid="mfa-step-cancel">
        {cancelLabel}
      </button>
    </div>
  )
}
