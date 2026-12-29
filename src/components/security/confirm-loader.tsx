export type ConfirmLoaderProps = {
  onCancel: () => void
}

export const ConfirmLoader = ({ onCancel }: ConfirmLoaderProps) => (
  <>
    <p role="status">One moment…</p>
    <button type="button" className="mfa-link" onClick={onCancel}>
      Cancel
    </button>
  </>
)
