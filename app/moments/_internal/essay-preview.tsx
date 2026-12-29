import {
  type ReactNode,
  createContext,
  useEffect,
  useId,
  useMemo,
} from "react"

import {
  useQueryClient,
} from "@tanstack/react-query"

import {
  PreviewStack,
} from "./gallery/preview-stack"
import {
  previewQueries,
  previewQueryScope,
} from "./gallery/preview-query"
import {
  usePreviewSession,
} from "./gallery/use-preview-session"
import type {
  Photo,
} from "./photos"

interface PreviewControls {
  warm: (photos: Photo[]) => void
  show: (photos: Photo[], owner: HTMLButtonElement, delay: number, onReveal: () => void) => void
  hide: (owner?: HTMLButtonElement) => void
  follow: (owner: HTMLButtonElement, x: number, y: number) => void
}

export const EssayPreviewContext = createContext<PreviewControls | null>(null)

interface EssayPreviewProviderProps {
  children: ReactNode
}

export function EssayPreviewProvider({
  children,
}: EssayPreviewProviderProps) {
  const galleryId = useId()
  const queryClient = useQueryClient()
  const {
    preview,
    attachPreview,
    session,
  } = usePreviewSession()
  const controls = useMemo<PreviewControls>(
    () => ({
      show: session.show,
      hide: session.hide,
      follow: session.follow,
      warm: (photos) => {
        for (const options of previewQueries(galleryId, photos)) {
          void queryClient.query(options).catch(console.error)
        }
      },
    }),
    [galleryId, queryClient, session]
  )

  useEffect(() => {
    return () =>
      queryClient.removeQueries({
        queryKey: previewQueryScope(galleryId),
      })
  }, [galleryId, queryClient])

  return (
    <EssayPreviewContext value={controls}>
      {children}
      {preview && (
        <PreviewStack key={preview.revision} galleryId={galleryId} photos={preview.photos} ref={attachPreview} />
      )}
    </EssayPreviewContext>
  )
}
