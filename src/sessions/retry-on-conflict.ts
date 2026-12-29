import { setTimeout as wait } from 'node:timers/promises'
import { LOCK_RETRY_MAX_MS, LOCK_RETRY_MIN_MS, LOCK_WAIT_MS } from '../constants.ts'

const POSTGRES_CONFLICTS: unknown[] = ['40001', '40P01']

const isWriteConflict = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false
  if ('code' in error && POSTGRES_CONFLICTS.includes(error.code)) return true
  if ('errorLabels' in error && Array.isArray(error.errorLabels)) {
    return error.errorLabels.includes('TransientTransactionError')
  }
  return isWriteConflict(error.cause)
}

export const retryOnConflict = async <Output>(task: () => Promise<Output>): Promise<Output> => {
  const deadline = Date.now() + LOCK_WAIT_MS
  for (;;) {
    try {
      return await task()
    } catch (error) {
      if (!isWriteConflict(error) || Date.now() > deadline) throw error
    }
    await wait(LOCK_RETRY_MIN_MS + Math.random() * (LOCK_RETRY_MAX_MS - LOCK_RETRY_MIN_MS))
  }
}
