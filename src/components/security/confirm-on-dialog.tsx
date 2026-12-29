'use client'

import { useEffectEvent } from '@payloadcms/ui'
import { useEffect } from 'react'
import '../mfa.css'
import { ConfirmDialog } from './confirm-dialog.tsx'
import { useConfirmedTask } from './use-confirmed-task.ts'

const confirmedButtons = new WeakSet<HTMLElement>()

export type ConfirmOnDialogProps = {
  dialogs: string[]
}

export const ConfirmOnDialog = ({ dialogs }: ConfirmOnDialogProps) => {
  const confirmedTask = useConfirmedTask()

  const confirmFirst = useEffectEvent((event: Event) => {
    if (!(event.target instanceof Element)) return
    const button = event.target.closest<HTMLElement>('#confirm-action')
    const isProtected = dialogs.some((dialog) => button?.closest(`[id$="${dialog}"]`))
    if (!button || !isProtected || confirmedButtons.has(button)) return

    event.stopImmediatePropagation()
    const clickButton = async () => {
      confirmedButtons.add(button)
      button.click()
      confirmedButtons.delete(button)
    }
    void confirmedTask.confirmFirst(clickButton, () => button.isConnected)
  })

  useEffect(() => {
    const onClick = (event: Event) => confirmFirst(event)
    document.addEventListener('click', onClick, { capture: true })
    return () => document.removeEventListener('click', onClick, { capture: true })
  }, [])

  return <ConfirmDialog {...confirmedTask} />
}
