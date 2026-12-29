import type { TypedUser } from 'payload'

export const getSessionId = (user: TypedUser): string | null => {
  const sessionId: unknown = Reflect.get(user, '_sid')
  return typeof sessionId === 'string' ? sessionId : null
}
