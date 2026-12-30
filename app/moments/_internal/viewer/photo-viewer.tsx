import {
  type KeyboardEvent,
  type MouseEvent,
} from "react"

import {
  RiCloseLine,
} from "@remixicon/react"

import {
  RequestStatus,
} from "@/components/request-status"
import {
  Button,
} from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogTitle,
} from "@/components/ui/dialog"

import type {
  Photo,
  RequestState,
} from "../photos"

import {
  ViewerCanvas,
} from "./viewer-canvas"
import type {
  findViewerNavigation,
} from "./photo-neighbors"
import {
  ViewerNavigation,
} from "./viewer-navigation"

interface PhotoViewerProps {
  photo?: Photo
  navigation: ReturnType<typeof findViewerNavigation>
  label?: string
  status?: RequestState
  finalFocus?: () => HTMLElement | true
  onPrevious?: () => void
  onNext?: () => void
  onClose: () => void
  onRetry: () => void
}

export function PhotoViewer({
  photo,
  navigation,
  label,
  status,
  finalFocus,
  onPrevious,
  onNext,
  onClose,
  onRetry,
}: PhotoViewerProps) {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const isPreviousKey = event.key === "ArrowLeft"
    const isNextKey = event.key === "ArrowRight"

    if (!isPreviousKey && !isNextKey) {
      return
    }

    event.preventDefault()
    const navigate = isPreviousKey ? onPrevious : onNext
    navigate?.()
  }

  const handlePaddingClick = (event: MouseEvent<HTMLDivElement>) => {
    if (event.target === event.currentTarget) {
      onClose()
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open) {
      onClose()
    }
  }

  return (
    <Dialog open={Boolean(photo)} onOpenChange={handleOpenChange}>
      <DialogContent
        finalFocus={finalFocus}
        showCloseButton={false}
        className="top-0 left-0 block h-dvh w-full max-w-none translate-x-0 translate-y-0 overscroll-contain bg-background p-0 text-foreground ring-0 sm:max-w-none data-open:animate-none data-closed:animate-none"
        onKeyDown={handleKeyDown}
      >
        <DialogTitle className="sr-only">{label ? label + " 사진 크게 보기" : "사진 크게 보기"}</DialogTitle>
        {photo && (
          <div className="flex h-full flex-col p-3" onClick={handlePaddingClick}>
            <DialogClose
              render={
                <Button
                  variant="ghost"
                  size="icon"
                  className="grid size-11 shrink-0 place-items-center self-end rounded-sm focus-visible:outline-2 aria-disabled:opacity-40"
                />
              }
              aria-label="닫기"
            >
              <RiCloseLine aria-hidden="true" className="size-6" />
            </DialogClose>
            <ViewerCanvas
              photo={photo}
              navigation={navigation}
              onPrevious={onPrevious}
              onNext={onNext}
              onClose={onClose}
            />
            <div className="grid shrink-0 justify-items-center gap-3 pt-2 text-center text-sm">
              <ViewerNavigation onPrevious={onPrevious} onNext={onNext} />
              <RequestStatus status={status} errorMessage="사진을 불러오지 못했습니다." onRetry={onRetry} />
            </div>
          </div>
        )}
      </DialogContent>
    </Dialog>
  )
}
