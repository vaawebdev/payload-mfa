import type { Payload } from 'payload'
import type { UserKey } from '../types.ts'

export const toUserKey = (payload: Payload, id: number | string): UserKey =>
  `${payload.config.admin.user}:${id}`

export const readUserId = (payload: Payload, userKey: UserKey): string | null => {
  const collection = `${payload.config.admin.user}:`
  return userKey.startsWith(collection) ? userKey.slice(collection.length) : null
}
