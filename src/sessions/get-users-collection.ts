import type { Payload } from 'payload'

export const getUsersCollection = (payload: Payload) =>
  payload.collections[payload.config.admin.user as 'users'].config
