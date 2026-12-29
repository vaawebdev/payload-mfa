import { APIError, type Endpoint, type PayloadRequest } from 'payload'
import { MfaError } from '../mfa-error.ts'
import { assertSameOrigin } from '../sessions/assert-same-origin.ts'
import type { MfaOptions } from '../types.ts'

export type EndpointInput<Body> = {
  req: PayloadRequest
  options: MfaOptions
  body: Body
}

export type EndpointDefinition<Body> = {
  method: 'delete' | 'patch' | 'post'
  path: `/mfa/${string}`
  readBody?: (body: unknown) => Body
  run: (input: EndpointInput<Body>) => Promise<unknown>
}

const toErrorResponse = (error: unknown): Response => {
  if (error instanceof MfaError) {
    return Response.json({ ...error.data, message: error.message }, { status: error.status })
  }
  if (!(error instanceof APIError) || error.status >= 500) throw error
  return Response.json({ code: null, message: error.message }, { status: error.status })
}

export const createEndpoint =
  <Body = undefined>({ method, path, readBody, run }: EndpointDefinition<Body>) =>
  (options: MfaOptions): Endpoint => ({
    method,
    path,
    handler: async (req) => {
      try {
        assertSameOrigin(req, options)
        const body = readBody ? readBody(await req.json?.().catch(() => null)) : (undefined as Body)
        const result = await run({ req, options, body })
        return result instanceof Response ? result : Response.json(result)
      } catch (error) {
        return toErrorResponse(error)
      }
    },
  })
