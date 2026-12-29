import type { MfaMethod } from '../../types.ts'
import { METHOD_COPY } from './method-copy.ts'

export type OtherMethodsProps = {
  methods: MfaMethod[]
  onChoose: (method: MfaMethod) => void
}

export const OtherMethods = ({ methods, onChoose }: OtherMethodsProps) => {
  if (methods.length === 0) return null

  return (
    <div className="mfa-others">
      <p>Use another way</p>
      {methods.map((method) => (
        <button
          key={method}
          type="button"
          className="mfa-link"
          onClick={() => onChoose(method)}
          data-testid={`mfa-step-use-${method}`}
        >
          {METHOD_COPY[method].choose}
        </button>
      ))}
    </div>
  )
}
