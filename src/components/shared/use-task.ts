import { useState } from 'react'
import { getErrorMessage } from './get-error-message.ts'

export const useTask = () => {
  const [isPending, setIsPending] = useState(false)
  const [failures, setFailures] = useState(0)
  const [error, setError] = useState<string | null>(null)

  const run = async (task: () => Promise<void>) => {
    setIsPending(true)
    setError(null)
    try {
      await task()
    } catch (caught) {
      setError(getErrorMessage(caught))
      setFailures((count) => count + 1)
    }
    setIsPending(false)
  }

  return { isPending, failures, error, setError, run }
}
