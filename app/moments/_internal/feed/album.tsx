import {
  RiArticleLine,
  RiGridLine,
} from "@remixicon/react"

import {
  Button,
} from "@/components/ui/button"
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

import type {
  MomentView,
} from "../photos"

const views = ["essay", "grid"] as const

interface AlbumProps {
  disabled?: boolean
  view: MomentView
  onViewChange: (view: MomentView) => void
}

export function Album({
  disabled,
  view,
  onViewChange,
}: AlbumProps) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4">
      <h1 className="font-emphasis">사진첩</h1>
      <TooltipProvider delay={300}>
        <div className="-my-2 flex gap-1 text-sm" role="group" aria-label="사진첩 보기 방식">
          {views.map((value) => (
            <ViewButton
              key={value}
              value={value}
              selected={view === value}
              disabled={disabled}
              onSelect={onViewChange}
            />
          ))}
        </div>
      </TooltipProvider>
    </header>
  )
}

interface ViewButtonProps {
  value: MomentView
  selected: boolean
  disabled?: boolean
  onSelect: (view: MomentView) => void
}

function ViewButton({
  value,
  selected,
  disabled,
  onSelect,
}: ViewButtonProps) {
  const isGrid = value === "grid"
  const label = isGrid ? "사진으로 보기" : "글로 보기"
  const selectView = () => onSelect(value)

  return (
    <Tooltip>
      <TooltipTrigger
        render={
          <Button variant="ghost" size="icon" className="size-11 text-muted-foreground aria-pressed:text-foreground" />
        }
        type="button"
        disabled={disabled}
        aria-label={label}
        aria-pressed={selected}
        onClick={selectView}
      >
        {isGrid ? (
          <RiGridLine aria-hidden="true" className="size-4.5" />
        ) : (
          <RiArticleLine aria-hidden="true" className="size-4.5" />
        )}
      </TooltipTrigger>
      <TooltipContent className="rounded-sm bg-foreground/90 [&>div[aria-hidden=true]]:hidden">{label}</TooltipContent>
    </Tooltip>
  )
}
