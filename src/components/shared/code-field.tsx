import { useState } from 'react'
import { TextField } from './text-field.tsx'

const CODE_LENGTH = 6

export type CodeFieldProps = {
  name: string
  label: string
  onComplete: () => void
}

export const CodeField = ({ name, label, onComplete }: CodeFieldProps) => {
  const [code, setCode] = useState('')

  const change = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, CODE_LENGTH)
    setCode(digits)
    if (digits.length === CODE_LENGTH && digits !== code) queueMicrotask(onComplete)
  }

  return (
    <TextField
      name={name}
      label={label}
      className="mfa-code"
      value={code}
      onChange={(event) => change(event.target.value)}
      inputMode="numeric"
      autoComplete="one-time-code"
      placeholder="000000"
      autoFocus
      required
    />
  )
}
