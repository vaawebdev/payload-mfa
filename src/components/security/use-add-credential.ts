import {
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from '@simplewebauthn/browser'
import type { MfaCredentialKind, MfaStatusOutput } from '../../types.ts'
import { MfaRequestError, requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'

type Registration = {
  token: string
  registrationOptions: PublicKeyCredentialCreationOptionsJSON
}

export const useAddCredential = () => {
  const apiRoute = useApiRoute()

  return async (kind: MfaCredentialKind): Promise<MfaStatusOutput> => {
    const { token, registrationOptions } = await requestMfa<Registration>({
      apiRoute,
      path: '/credentials/options',
      body: { kind },
    })
    const credential = await startRegistration({ optionsJSON: registrationOptions })
    return requestMfa<MfaStatusOutput>({
      apiRoute,
      path: '/credentials',
      body: { token, credential },
    }).catch((error: unknown) => {
      if (error instanceof MfaRequestError && error.code) throw error
      throw new MfaRequestError(
        'No answer from the server. Reload the page to check if it was added.',
        null,
      )
    })
  }
}
