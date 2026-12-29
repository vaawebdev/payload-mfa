import { SecondStep } from '../second-step/second-step.tsx'
import { ConfirmLoader } from './confirm-loader.tsx'
import { Dialog } from './dialog.tsx'
import type { ConfirmedTask } from './use-confirmed-task.ts'

export type ConfirmDialogProps = Pick<
  ConfirmedTask,
  'dialogSlug' | 'confirmStep' | 'finishConfirm' | 'cancelConfirm'
>

export const ConfirmDialog = ({
  dialogSlug,
  confirmStep,
  finishConfirm,
  cancelConfirm,
}: ConfirmDialogProps) => (
  <Dialog slug={dialogSlug} label="Confirm it is you">
    {confirmStep ? (
      <SecondStep
        key={confirmStep.token}
        step={confirmStep}
        verifyPath="/confirm/verify"
        onPassed={finishConfirm}
        onCancel={cancelConfirm}
        cancelLabel="Cancel"
        reason="This is a sensitive change, so we check that it is you."
      />
    ) : (
      <ConfirmLoader onCancel={cancelConfirm} />
    )}
  </Dialog>
)
