export type SecurityIntroProps = {
  hasMethod: boolean
  isRequired: boolean
}

const getText = ({ hasMethod, isRequired }: SecurityIntroProps) => {
  if (hasMethod) {
    return 'A passkey signs you in on its own. Everything else confirms it is you after your password.'
  }
  if (isRequired) {
    return 'We email you a code each time you sign in. Add a passkey to sign in with one click instead.'
  }
  return 'You sign in with only your password. Add a passkey to protect your account.'
}

export const SecurityIntro = (props: SecurityIntroProps) => <p>{getText(props)}</p>
