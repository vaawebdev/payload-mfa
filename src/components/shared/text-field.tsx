import type { InputHTMLAttributes, ReactNode } from 'react'

export type TextFieldProps = {
  label: string
  name: string
  aside?: ReactNode
} & InputHTMLAttributes<HTMLInputElement>

export const TextField = ({ label, name, aside, ...input }: TextFieldProps) => (
  <div className="mfa-field">
    <label htmlFor={`field-${name}`}>{label}</label>
    <input id={`field-${name}`} name={name} {...input} />
    {aside && <div className="mfa-field__aside">{aside}</div>}
  </div>
)
