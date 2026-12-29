import { Modal, useModal } from '@payloadcms/ui'
import type { ReactNode } from 'react'

export type DialogProps = {
  slug: string
  label: string
  children: ReactNode
}

export const Dialog = ({ slug, label, children }: DialogProps) => {
  const { isModalOpen } = useModal()

  return (
    <Modal slug={slug} aria-label={label} className="mfa-dialog" closeOnBlur={false}>
      {isModalOpen(slug) && <div className="mfa-dialog__card mfa-step">{children}</div>}
    </Modal>
  )
}
