import { createHash, generateKeyPairSync, randomBytes, sign } from 'node:crypto'
import type { AuthenticationResponseJSON, RegistrationResponseJSON } from '@simplewebauthn/server'
import { ORIGIN } from './cms'
import { encodeCbor } from './encode-cbor'

const USER_PRESENT = 0x01
const USER_VERIFIED = 0x04
const HAS_CREDENTIAL = 0x40

export type PasskeyCreation = { challenge: string }

export type PasskeyAnswerOptions = {
  isVerified?: boolean
  origin?: string
}

export type Authenticator = {
  create: (options: PasskeyCreation) => RegistrationResponseJSON
  answer: (options: { challenge: string }, how?: PasskeyAnswerOptions) => AuthenticationResponseJSON
}

const base64url = (value: Buffer) => value.toString('base64url')
const sha256 = (value: Buffer | string) => createHash('sha256').update(value).digest()

export const createAuthenticator = (): Authenticator => {
  const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
  const { x, y } = publicKey.export({ format: 'jwk' })
  const credentialId = randomBytes(16)
  const id = base64url(credentialId)

  const getAuthenticatorData = (flags: number) => {
    const syncedPasskeyCounter = Buffer.alloc(4)
    return Buffer.concat([
      sha256(new URL(ORIGIN).hostname),
      Buffer.from([flags]),
      syncedPasskeyCounter,
    ])
  }

  const getClientData = (type: string, challenge: string, origin: string) =>
    Buffer.from(JSON.stringify({ type, challenge, origin, crossOrigin: false }))

  return {
    create: ({ challenge }) => {
      const coseKey = encodeCbor(
        new Map<number, number | Buffer>([
          [1, 2],
          [3, -7],
          [-1, 1],
          [-2, Buffer.from(x!, 'base64url')],
          [-3, Buffer.from(y!, 'base64url')],
        ]),
      )
      const authData = Buffer.concat([
        getAuthenticatorData(USER_PRESENT | USER_VERIFIED | HAS_CREDENTIAL),
        Buffer.alloc(16),
        Buffer.from([0, credentialId.length]),
        credentialId,
        coseKey,
      ])
      const attestation = new Map<string, string | Buffer | Map<string, string>>([
        ['fmt', 'none'],
        ['attStmt', new Map()],
        ['authData', authData],
      ])
      return {
        id,
        rawId: id,
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: base64url(getClientData('webauthn.create', challenge, ORIGIN)),
          attestationObject: base64url(encodeCbor(attestation)),
          transports: ['internal'],
        },
      }
    },
    answer: ({ challenge }, { isVerified = true, origin = ORIGIN } = {}) => {
      const clientData = getClientData('webauthn.get', challenge, origin)
      const authData = getAuthenticatorData(USER_PRESENT | (isVerified ? USER_VERIFIED : 0))
      const signature = sign('sha256', Buffer.concat([authData, sha256(clientData)]), privateKey)
      return {
        id,
        rawId: id,
        type: 'public-key',
        clientExtensionResults: {},
        response: {
          clientDataJSON: base64url(clientData),
          authenticatorData: base64url(authData),
          signature: base64url(signature),
        },
      }
    },
  }
}
