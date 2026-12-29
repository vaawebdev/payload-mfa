import type { ReactNode } from 'react'

export type MethodRowProps = {
  title: string
  description: string
  testId: string
  children: ReactNode
}

export const MethodRow = ({ title, description, testId, children }: MethodRowProps) => (
  <li className="mfa-row" data-testid={testId}>
    <div>
      <strong>{title}</strong>
      <span>{description}</span>
    </div>
    <div className="mfa-row__actions">{children}</div>
  </li>
)
