import type { Payload } from 'payload'

export const logEmailFailure = (payload: Payload, error: unknown, message: string): void => {
  const { name, code } = Object(error)
  payload.logger.error({ name, code }, message)
}
