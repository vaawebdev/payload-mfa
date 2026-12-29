import { Button, Link, useConfig } from '@payloadcms/ui'
import { formatAdminURL } from 'payload/shared'
import type { FormEvent } from 'react'
import { getField } from '../shared/get-field.ts'
import { TextField } from '../shared/text-field.tsx'

export type Prefill = {
  email?: string
  password?: string
}

export type PasswordFormProps = {
  prefill?: Prefill
  isPending: boolean
  onSubmit: (credentials: { email: string; password: string }) => void
}

export const PasswordForm = ({ prefill, isPending, onSubmit }: PasswordFormProps) => {
  const { config } = useConfig()
  const forgotUrl = formatAdminURL({
    adminRoute: config.routes.admin,
    path: config.admin.routes.forgot,
  })

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    const form = event.currentTarget
    onSubmit({ email: getField(form, 'email'), password: getField(form, 'password') })
  }

  return (
    <form className="mfa-form" method="post" onSubmit={submit}>
      <TextField
        name="email"
        label="Email"
        type="email"
        autoComplete="username webauthn"
        defaultValue={prefill?.email}
        autoFocus
        required
      />
      <TextField
        name="password"
        label="Password"
        type="password"
        autoComplete="current-password"
        defaultValue={prefill?.password}
        required
        aside={
          <Link href={forgotUrl} prefetch={false}>
            Forgot password?
          </Link>
        }
      />
      <Button
        className="mfa-submit"
        size="large"
        type="submit"
        margin={false}
        disabled={isPending}
        extraButtonProps={{ 'data-testid': 'sign-in-submit' }}
      >
        Sign in
      </Button>
    </form>
  )
}
