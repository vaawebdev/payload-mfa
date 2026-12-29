import type { Endpoint } from 'payload'
import type { MfaOptions } from '../types.ts'
import { confirmStart } from './confirm-start.ts'
import { confirmStatus } from './confirm-status.ts'
import { confirmVerify } from './confirm-verify.ts'
import { credentialCreate } from './credential-create.ts'
import { credentialDelete } from './credential-delete.ts'
import { credentialOptions } from './credential-options.ts'
import { credentialRename } from './credential-rename.ts'
import { emailCode } from './email-code.ts'
import { login } from './login.ts'
import { loginVerify } from './login-verify.ts'
import { passkeyLogin } from './passkey-login.ts'
import { passkeyLoginOptions } from './passkey-login-options.ts'
import { recoveryCodesReplace } from './recovery-codes-replace.ts'
import { totpDelete } from './totp-delete.ts'
import { totpEnable } from './totp-enable.ts'
import { totpSetup } from './totp-setup.ts'
import { userReset } from './user-reset.ts'

export const createEndpoints = (options: MfaOptions): Endpoint[] =>
  [
    login,
    loginVerify,
    passkeyLoginOptions,
    passkeyLogin,
    emailCode,
    confirmStatus,
    confirmStart,
    confirmVerify,
    credentialOptions,
    credentialCreate,
    credentialRename,
    credentialDelete,
    totpSetup,
    totpEnable,
    totpDelete,
    recoveryCodesReplace,
    userReset,
  ].map((endpoint) => endpoint(options))
