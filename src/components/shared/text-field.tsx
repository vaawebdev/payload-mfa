import type { InputHTMLAttributes, ReactNode, Ref } from 'react'

export type TextFieldProps = {
  label: string
  name: string
  aside?: ReactNode
  ref?: Ref<HTMLInputElement>
} & InputHTMLAttributes<HTMLInputElement>

export const TextField = ({ label, name, aside, ...input }: TextFieldProps) => (
  <div className="mfa-field">
    <div className="mfa-field__label">
      <label htmlFor={`field-${name}`}>{label}</label>
      {aside}
    </div>
    <input id={`field-${name}`} name={name} {...input} />
  </div>
)
