export const MFA_CREDENTIALS = 'mfa-credentials'
export const MFA_RECOVERY_CODES = 'mfa-recovery-codes'
export const MFA_CHALLENGES = 'mfa-challenges'
export const MFA_ACCOUNTS = 'mfa-accounts'

export const PACKAGE_PATH = '@vaawebdev/payload-mfa'
export const COMPONENT_PATHS = [
  `${PACKAGE_PATH}/rsc#SignInView`,
  `${PACKAGE_PATH}/rsc#SecurityField`,
  `${PACKAGE_PATH}/client#ConfirmOnDialog`,
  `${PACKAGE_PATH}/client#ConfirmOnEdit`,
]

export const MINUTE_MS = 60_000

export const CHALLENGE_TTL_MS = 10 * MINUTE_MS
export const CHALLENGE_MAX_ATTEMPTS = 5

export const MAX_FAILURES = 10
export const LOCK_MS = 60 * MINUTE_MS

export const CHANGE_AND_UNDO = [1, -1]
export const LOCK_WAIT_MS = 10_000
export const NOTICE_WAIT_MS = 3000
export const LOCK_RETRY_MIN_MS = 10
export const LOCK_RETRY_MAX_MS = 100

export const CONFIRMATION_TTL_MS = 10 * MINUTE_MS

export const EMAIL_CODE_MINUTES = 10
export const EMAIL_CODE_COOLDOWN_MS = MINUTE_MS

export const TOTP_PERIOD_SECONDS = 30
export const TOTP_SECRET_BYTES = 20

export const RECOVERY_CODE_COUNT = 10
export const RECOVERY_CODE_LENGTH = 10
export const RECOVERY_CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'

export const NOT_YOU_ADVICE =
  'If this was not you, change your password and check your sign-in methods.'

export const MAX_CREDENTIALS = 10
export const CREDENTIAL_NAME_MAX_LENGTH = 64

export const PASSWORD_RESET_CONTEXT = 'mfaPasswordReset'
export const SIGNING_IN_CONTEXT = 'mfaSigningIn'
export const SECOND_STEP_PASSED_CONTEXT = 'mfaSecondStepPassed'
export const SIGN_IN_FIELDS = ['email', 'password', 'enableAPIKey', 'apiKey', '_verified']
export const RESET_LINK_FIELDS = ['resetPasswordToken', 'resetPasswordExpiration']
export const DELETE_MANY_DIALOG = 'confirm-delete-many-docs'
