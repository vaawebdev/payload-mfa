'use client'

import { useDocumentInfo } from '@payloadcms/ui'
import { ConfirmOnDialog } from './confirm-on-dialog.tsx'
import { ConfirmOnSave, type ConfirmOnSaveProps } from './confirm-on-save.tsx'

const DIALOGS = ['delete', 'generate-confirmation', 'revoke-api-key']

export const ConfirmOnEdit = ({ isEveryChange }: ConfirmOnSaveProps) => {
  const { id } = useDocumentInfo()

  return (
    <>
      <ConfirmOnSave isEveryChange={isEveryChange} />
      {id && <ConfirmOnDialog dialogs={DIALOGS.map((dialog) => `${dialog}-${id}`)} />}
    </>
  )
}
