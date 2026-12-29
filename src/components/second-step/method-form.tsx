import type { MfaMethod, MfaStepOutput } from '../../types.ts'
import { ErrorMessage } from '../shared/error-message.tsx'
import { useTask } from '../shared/use-task.ts'
import { CodeForm } from './code-form.tsx'
import { PasskeyForm } from './passkey-form.tsx'

export type MethodFormProps = {
  method: MfaMethod
  passkeyOptions: MfaStepOutput['passkeyOptions']
  describedBy: string
  onAnswer: (answer: Record<string, unknown>) => Promise<void>
}

export const MethodForm = ({ method, passkeyOptions, describedBy, onAnswer }: MethodFormProps) => {
  const { isPending, failures, error, run } = useTask()

  return (
    <>
      {method === 'passkey' && passkeyOptions && (
        <PasskeyForm
          options={passkeyOptions}
          isPending={isPending}
          onSubmit={(getCredential) =>
            run(async () => onAnswer({ credential: await getCredential() }))
          }
        />
      )}
      {method !== 'passkey' && (
        <CodeForm
          method={method}
          isPending={isPending}
          failures={failures}
          describedBy={describedBy}
          onSubmit={(code) => run(() => onAnswer({ code }))}
        />
      )}
      <ErrorMessage message={error} />
    </>
  )
}
