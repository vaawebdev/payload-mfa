import {
  startRegistration,
  type PublicKeyCredentialCreationOptionsJSON,
} from '@simplewebauthn/browser'
import type { MfaCredentialKind, MfaStatusOutput } from '../../types.ts'
import { requestMfa } from '../shared/request-mfa.ts'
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
    return requestMfa({ apiRoute, path: '/credentials', body: { token, credential } })
  }
}
