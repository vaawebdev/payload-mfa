import { Button, useModal } from '@payloadcms/ui'
import type { FormEvent } from 'react'
import { CREDENTIAL_NAME_MAX_LENGTH } from '../../constants.ts'
import type { MfaStatusCredential, MfaStatusOutput } from '../../types.ts'
import { ErrorMessage } from '../shared/error-message.tsx'
import { getField } from '../shared/get-field.ts'
import { requestMfa } from '../shared/request-mfa.ts'
import { TextField } from '../shared/text-field.tsx'
import { useApiRoute } from '../shared/use-api-route.ts'
import { useTask } from '../shared/use-task.ts'
import { RENAME_DIALOG } from './dialogs.ts'

export type RenameFormProps = {
  credential: MfaStatusCredential
  onRenamed: (output: MfaStatusOutput) => void
}

export const RenameForm = ({ credential, onRenamed }: RenameFormProps) => {
  const apiRoute = useApiRoute()
  const { closeModal } = useModal()
  const { isPending, error, run } = useTask()

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    const name = getField(event.currentTarget, 'credentialName')
    void run(async () => {
      const output = await requestMfa<MfaStatusOutput>({
        apiRoute,
        method: 'PATCH',
        path: `/credentials/${credential.id}`,
        body: { name },
      })
      closeModal(RENAME_DIALOG)
      onRenamed(output)
    })
  }

  return (
    <form className="mfa-form" onSubmit={submit}>
      <h1>Rename</h1>
      <TextField
        name="credentialName"
        label="Name"
        defaultValue={credential.name}
        maxLength={CREDENTIAL_NAME_MAX_LENGTH}
        autoComplete="off"
        autoFocus
        required
      />
      <ErrorMessage message={error} />
      <div className="mfa-actions">
        <Button
          type="button"
          buttonStyle="secondary"
          margin={false}
          onClick={() => closeModal(RENAME_DIALOG)}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          margin={false}
          disabled={isPending}
          extraButtonProps={{ 'data-testid': 'mfa-rename-submit' }}
        >
          Save
        </Button>
      </div>
    </form>
  )
}
