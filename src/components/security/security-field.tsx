import type { UIFieldServerProps } from 'payload'
import { getStatus } from '../../methods/get-status.ts'
import { getSessionId } from '../../sessions/get-session-id.ts'
import { toUserKey } from '../../sessions/user-key.ts'
import type { CanResetUser } from '../../types.ts'
import { ConfirmOnEdit } from './confirm-on-edit.tsx'
import { ResetSection } from './reset-section.tsx'
import { SecuritySection } from './security-section.tsx'

export type SecurityFieldProps = UIFieldServerProps & {
  canResetUser?: CanResetUser
  rpId: string
  isRequired: boolean
  isEveryChange: boolean
}

export const SecurityField = async ({
  id,
  req,
  canResetUser,
  rpId,
  isRequired,
  isEveryChange,
}: SecurityFieldProps) => {
  const { payload, user } = req
  if (!user || user.collection !== payload.config.admin.user || !getSessionId(user)) return null
  if (!id) return <ConfirmOnEdit isEveryChange={isEveryChange} />

  const userId = String(id)
  const isOwnPage = String(user.id) === userId
  const canReset = !isOwnPage && (await canResetUser?.({ req }))

  return (
    <>
      <ConfirmOnEdit isEveryChange={isEveryChange} />
      {isOwnPage && (
        <SecuritySection
          initialStatus={await getStatus(req, toUserKey(payload, id))}
          rpId={rpId}
          isRequired={isRequired}
        />
      )}
      {canReset && <ResetSection userId={userId} isRequired={isRequired} />}
    </>
  )
}
