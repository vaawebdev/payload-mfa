import { Button } from '@payloadcms/ui'
import { useRef, type FormEvent } from 'react'
import type { MfaMethod } from '../../types.ts'
import { CodeField } from '../shared/code-field.tsx'
import { getField } from '../shared/get-field.ts'
import { TextField } from '../shared/text-field.tsx'

export type CodeFormProps = {
  method: Exclude<MfaMethod, 'passkey'>
  isPending: boolean
  failures: number
  describedBy: string
  onSubmit: (code: string) => void
}

export const CodeForm = ({ method, isPending, failures, describedBy, onSubmit }: CodeFormProps) => {
  const formRef = useRef<HTMLFormElement>(null)

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (!isPending) onSubmit(getField(event.currentTarget, 'code'))
  }

  return (
    <form ref={formRef} className="mfa-form" onSubmit={submit}>
      {method === 'recovery' ? (
        <TextField
          name="code"
          label="Recovery code"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-invalid={failures > 0}
          aria-describedby={describedBy}
          placeholder="xxxxx-xxxxx"
          minLength={10}
          autoFocus
          required
        />
      ) : (
        <CodeField
          key={failures}
          name="code"
          label="Code"
          isWrong={failures > 0}
          describedBy={describedBy}
          onComplete={() => formRef.current?.requestSubmit()}
        />
      )}
      <Button
        className="mfa-submit"
        size="large"
        type="submit"
        margin={false}
        disabled={isPending}
        extraButtonProps={{ 'data-testid': 'mfa-step-submit' }}
      >
        {isPending ? 'Checking…' : 'Continue'}
      </Button>
    </form>
  )
}
