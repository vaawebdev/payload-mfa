import { Button } from '@payloadcms/ui'

export type RowButtonProps = {
  label: string
  testId: string
  onClick: () => void
}

export const RowButton = ({ label, testId, onClick }: RowButtonProps) => (
  <Button
    type="button"
    buttonStyle="secondary"
    margin={false}
    onClick={onClick}
    extraButtonProps={{ 'data-testid': testId }}
  >
    {label}
  </Button>
)
