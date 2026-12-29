'use client'

import { useEffectEvent, useForm } from '@payloadcms/ui'
import { useEffect, useRef } from 'react'
import { SIGN_IN_FIELDS } from '../../constants.ts'
import '../mfa.css'
import { ConfirmDialog } from './confirm-dialog.tsx'
import { useConfirmedTask } from './use-confirmed-task.ts'

export type ConfirmOnSaveProps = {
  isEveryChange?: boolean
}

const isSaving = ({ type, target }: Event) =>
  type === 'submit' || (target instanceof Element && target.closest('#action-save') !== null)

export const ConfirmOnSave = ({ isEveryChange = false }: ConfirmOnSaveProps) => {
  const anchor = useRef<HTMLSpanElement>(null)
  const { getFields, submit } = useForm()
  const confirmedTask = useConfirmedTask()

  const needsConfirmation = () => {
    if (isEveryChange) return true
    const fields = getFields()
    if (fields.password?.value !== fields['confirm-password']?.value) return false
    return SIGN_IN_FIELDS.some(
      (name) => (fields[name]?.value || null) !== (fields[name]?.initialValue || null),
    )
  }

  const confirmFirst = useEffectEvent((event: Event) => {
    if (!isSaving(event) || !needsConfirmation()) return

    event.preventDefault()
    event.stopPropagation()
    const save = async () => {
      await submit()
    }
    void confirmedTask.confirmFirst(save, () => anchor.current?.isConnected ?? false)
  })

  useEffect(() => {
    const form = anchor.current?.closest('form')
    const onSave = (event: Event) => confirmFirst(event)
    form?.addEventListener('click', onSave, { capture: true })
    form?.addEventListener('submit', onSave, { capture: true })
    return () => {
      form?.removeEventListener('click', onSave, { capture: true })
      form?.removeEventListener('submit', onSave, { capture: true })
    }
  }, [])

  return (
    <>
      <span ref={anchor} hidden />
      <ConfirmDialog {...confirmedTask} />
    </>
  )
}
