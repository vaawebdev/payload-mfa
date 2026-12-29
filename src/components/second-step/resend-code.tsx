import { useEffect, useState } from 'react'
import { ErrorMessage } from '../shared/error-message.tsx'
import { requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'
import { useTask } from '../shared/use-task.ts'

export type ResendCodeProps = {
  token: string
  waitSeconds: number
}

const getTimeAfter = (seconds: number) => Date.now() + seconds * 1000

export const ResendCode = ({ token, waitSeconds }: ResendCodeProps) => {
  const apiRoute = useApiRoute()
  const { isPending, error, run } = useTask()
  const [readyAt, setReadyAt] = useState(() => getTimeAfter(waitSeconds))
  const [secondsLeft, setSecondsLeft] = useState(waitSeconds)
  const [isSent, setIsSent] = useState(false)

  useEffect(() => {
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((readyAt - Date.now()) / 1000)))
    update()
    const timer = setInterval(update, 1000)
    return () => clearInterval(timer)
  }, [readyAt])

  const resend = () =>
    run(async () => {
      const { resendInSeconds } = await requestMfa<{ resendInSeconds: number }>({
        apiRoute,
        path: '/email-code',
        body: { token },
      })
      setReadyAt(getTimeAfter(resendInSeconds))
      setIsSent(true)
    })

  return (
    <>
      <button
        type="button"
        className="mfa-link"
        disabled={isPending || secondsLeft > 0}
        onClick={resend}
        data-testid="mfa-step-resend"
      >
        {secondsLeft > 0 ? `Send a new code in ${secondsLeft}s` : 'Send a new code'}
      </button>
      <p className="mfa-status" role="status">
        {isSent && 'We sent you a new code.'}
      </p>
      <ErrorMessage message={error} />
    </>
  )
}
