import { toast, useModal } from '@payloadcms/ui'
import { useEffect, useId, useRef, useState } from 'react'
import type { MfaStepOutput } from '../../types.ts'
import { getErrorMessage } from '../shared/get-error-message.ts'
import { MfaRequestError, requestMfa } from '../shared/request-mfa.ts'
import { useApiRoute } from '../shared/use-api-route.ts'

export const useConfirmedTask = () => {
  const dialogSlug = `mfa-confirm-${useId()}`
  const apiRoute = useApiRoute()
  const { openModal, closeModal, isModalOpen } = useModal()
  const isOpen = isModalOpen(dialogSlug)
  const [confirmStep, setConfirmStep] = useState<MfaStepOutput | null>(null)
  const isRunning = useRef(false)
  const retry = useRef<(() => Promise<void>) | null>(null)

  useEffect(() => {
    if (!isOpen) retry.current = null
  }, [isOpen])

  const confirm = async (task: () => Promise<void>) => {
    retry.current = task
    setConfirmStep(null)
    openModal(dialogSlug)
    try {
      const step = await requestMfa<MfaStepOutput>({ apiRoute, path: '/confirm' })
      if (retry.current === task) setConfirmStep(step)
    } catch (error) {
      if (retry.current !== task) return
      cancelConfirm()
      toast.error(getErrorMessage(error))
    }
  }

  const run = async (task: () => Promise<void>) => {
    if (isRunning.current) return
    isRunning.current = true
    const error: unknown = await task().then(
      () => null,
      (caught: unknown) => caught,
    )
    isRunning.current = false
    if (!error) return

    const needsConfirmation = error instanceof MfaRequestError && error.code === 'confirm_required'
    if (needsConfirmation) await confirm(task)
    else toast.error(getErrorMessage(error))
  }

  const confirmFirst = async (task: () => Promise<void>, isStillWanted = () => true) => {
    if (isRunning.current) return
    isRunning.current = true
    const isConfirmed = await requestMfa<{ isConfirmed: boolean }>({
      apiRoute,
      path: '/confirm/status',
    }).then(
      (status) => status.isConfirmed,
      () => false,
    )
    isRunning.current = false
    if (!isStillWanted()) return
    await (isConfirmed ? run(task) : confirm(task))
  }

  const cancelConfirm = () => {
    closeModal(dialogSlug)
    setConfirmStep(null)
    retry.current = null
  }

  const finishConfirm = async () => {
    const task = retry.current
    cancelConfirm()
    if (task) await run(task)
  }

  return { apiRoute, dialogSlug, run, confirmFirst, confirmStep, finishConfirm, cancelConfirm }
}

export type ConfirmedTask = ReturnType<typeof useConfirmedTask>
