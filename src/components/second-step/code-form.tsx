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
  onSubmit: (code: string) => void
}

export const CodeForm = ({ method, isPending, failures, onSubmit }: CodeFormProps) => {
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
