import { useModal } from '@payloadcms/ui'
import { useState } from 'react'
import type { MfaStatus, MfaStatusOutput } from '../../types.ts'
import { RECOVERY_CODES_DIALOG } from './dialogs.ts'
import { useConfirmedTask } from './use-confirmed-task.ts'

export const useSecurity = (initialStatus: MfaStatus) => {
  const confirmedTask = useConfirmedTask()
  const { openModal } = useModal()
  const [status, setStatus] = useState(initialStatus)
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([])

  const applyOutput = (output: MfaStatusOutput) => {
    setStatus(output.status)
    if (!output.recoveryCodes) return
    setRecoveryCodes(output.recoveryCodes)
    openModal(RECOVERY_CODES_DIALOG)
  }

  return { confirmedTask, status, recoveryCodes, applyOutput }
}
