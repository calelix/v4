import {
  useCallback,
  useRef,
} from "react"

export type RegisterPhotoButton = (photoKey: string, button: HTMLButtonElement) => () => void

export function usePhotoButtonFocus() {
  const focusPhotoKey = useRef<string | undefined>(undefined)
  const photoButtons = useRef<Map<string, HTMLButtonElement>>(undefined)
  const registerPhotoButton = useCallback<RegisterPhotoButton>((photoKey, button) => {
    if (!photoButtons.current) {
      photoButtons.current = new Map()
    }
    const buttons = photoButtons.current
    buttons.set(photoKey, button)

    return () => {
      if (buttons.get(photoKey) === button) {
        buttons.delete(photoKey)
      }
    }
  }, [])

  const finalFocus = () => {
    const key = focusPhotoKey.current

    return (key && photoButtons.current?.get(key)) || true
  }

  return {
    rememberButton: (key: string | undefined) => {
      focusPhotoKey.current = key
    },
    finalFocus,
    registerPhotoButton,
  }
}
