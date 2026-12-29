import { MfaError } from '../mfa-error.ts'

export type ReadTextLimits = {
  min?: number
  max: number
  trim?: boolean
}

export const badRequest = () => new MfaError('bad_request', 'Check what you entered and try again.')

export const readObject = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw badRequest()
  return value as Record<string, unknown>
}

export const readText = (
  value: unknown,
  { min = 0, max, trim = false }: ReadTextLimits,
): string => {
  if (typeof value !== 'string') throw badRequest()
  const text = trim ? value.trim() : value
  if (text.length < min || text.length > max) throw badRequest()
  return text
}

export const readOneOf = <Option extends string>(
  value: unknown,
  options: readonly Option[],
): Option => {
  const option = options.find((candidate) => candidate === value)
  if (!option) throw badRequest()
  return option
}
