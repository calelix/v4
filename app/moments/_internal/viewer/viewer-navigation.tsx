import {
  RiArrowLeftSLine,
  RiArrowRightSLine,
} from "@remixicon/react"

import {
  Button,
} from "@/components/ui/button"

const viewerIconButtonClass =
  "grid size-11 shrink-0 place-items-center rounded-sm focus-visible:outline-2 aria-disabled:opacity-40"

interface ViewerNavigationProps {
  onPrevious?: () => void
  onNext?: () => void
}

export function ViewerNavigation({
  onPrevious,
  onNext,
}: ViewerNavigationProps) {
  return (
    <div className="flex items-center justify-center gap-4">
      <Button
        variant="ghost"
        size="icon"
        type="button"
        className={viewerIconButtonClass}
        aria-label="이전 사진"
        aria-disabled={!onPrevious}
        onClick={onPrevious}
      >
        <RiArrowLeftSLine aria-hidden="true" className="size-6" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        type="button"
        className={viewerIconButtonClass}
        aria-label="다음 사진"
        aria-disabled={!onNext}
        onClick={onNext}
      >
        <RiArrowRightSLine aria-hidden="true" className="size-6" />
      </Button>
    </div>
  )
}
