import type { UIFieldServerProps } from 'payload'
import { ConfirmOnEdit, ResetSection, SecuritySection } from '../../exports/client.ts'
import { getStatus } from '../../methods/get-status.ts'
import { getSessionId } from '../../sessions/get-session-id.ts'
import { toUserKey } from '../../sessions/user-key.ts'
import type { CanResetUser } from '../../types.ts'

export type SecurityFieldProps = UIFieldServerProps & {
  canResetUser?: CanResetUser
  isRequired: boolean
  isEveryChange: boolean
}

export const SecurityField = async ({
  id,
  req,
  canResetUser,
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
          isRequired={isRequired}
        />
      )}
      {canReset && <ResetSection userId={userId} isRequired={isRequired} />}
    </>
  )
}
