import { useEffect } from 'react'

const ignoreEscape = (event: KeyboardEvent) => {
  if (event.key === 'Escape') event.stopPropagation()
}

export const useIgnoreEscape = (isActive: boolean): void => {
  useEffect(() => {
    if (!isActive) return
    window.addEventListener('keydown', ignoreEscape, { capture: true })
    return () => window.removeEventListener('keydown', ignoreEscape, { capture: true })
  }, [isActive])
}
