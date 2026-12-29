export type ErrorMessageProps = {
  message: string | null
}

export const ErrorMessage = ({ message }: ErrorMessageProps) => (
  <p className="mfa-error" role="alert" data-testid="mfa-error">
    {message}
  </p>
)
