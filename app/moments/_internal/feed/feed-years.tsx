import type {
  ReactNode,
  Ref,
} from "react"

import {
  EssayGallery,
} from "../essay-gallery"
import {
  EssayPreviewProvider,
} from "../essay-preview"
import type {
  Selection,
} from "../navigation/moments-navigation"
import {
  GridPhoto,
} from "../gallery/photo-grid"
import type {
  FeedItem,
  FeedSnapshot,
  MomentView,
  Photo,
} from "../photos"
import {
  momentRowId,
} from "../scroll/use-feed-scroll"
import type {
  RegisterPhotoButton,
} from "../viewer/use-photo-button-focus"

const eagerPhotoCount = 3

interface PhotoActions {
  onOpen: (selection: Selection) => void
  registerPhotoButton: RegisterPhotoButton
}

interface FeedYearsProps extends FeedSnapshot, PhotoActions {
  ref: Ref<HTMLDivElement>
}

export function FeedYears({
  page,
  view,
  ref,
  onOpen,
  registerPhotoButton,
}: FeedYearsProps) {
  const items = page?.items ?? []
  const eagerKeys =
    view === "grid" && !page?.newerCursor
      ? new Set(
          items.slice(0, eagerPhotoCount).map(
            ({
              key,
            }) => key
          )
        )
      : undefined

  return (
    <EssayPreviewProvider>
      <div
        ref={ref}
        className="mt-6 grid gap-8 [clip-path:inset(var(--moments-group-clip)_-8px_-8px)] sm:mt-8 sm:gap-10"
      >
        {groupByYear(items).map((group) => (
          <FeedYear key={group.year} year={group.year} view={view}>
            {group.items.map((item) => (
              <FeedRow
                key={item.key}
                item={item}
                view={view}
                eager={eagerKeys?.has(item.key) ?? false}
                onOpen={onOpen}
                registerPhotoButton={registerPhotoButton}
              />
            ))}
          </FeedYear>
        ))}
      </div>
    </EssayPreviewProvider>
  )
}

interface FeedYearProps {
  year: number
  view: MomentView
  children: ReactNode
}

function FeedYear({
  year,
  view,
  children,
}: FeedYearProps) {
  const headingId = `moments-year-${year}`

  return (
    <section aria-labelledby={headingId}>
      <h2
        id={headingId}
        className="sticky top-[var(--moments-header,3.5rem)] z-10 font-sans font-normal! text-muted-foreground!"
      >
        {year}
      </h2>
      <ul
        className={`[clip-path:inset(var(--moments-list-clip)_-8px_-8px)] ${
          view === "grid" ? "mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-4" : "grid gap-2"
        }`}
      >
        {children}
      </ul>
    </section>
  )
}

interface FeedRowProps extends PhotoActions {
  item: FeedItem
  view: MomentView
  eager: boolean
}

function FeedRow({
  item,
  view,
  eager,
  onOpen,
  registerPhotoButton,
}: FeedRowProps) {
  const id = momentRowId(item.key)
  const openPhoto = (photo: Photo) =>
    onOpen({
      key: item.key,
      photo: photo.key,
    })

  if (view === "essay") {
    return (
      <li id={id} className="min-h-11 py-3">
        <EssayGallery item={item} onOpen={openPhoto} registerPhotoButton={registerPhotoButton} />
      </li>
    )
  }

  const cover = item.photos[0]

  return cover ? (
    <li id={id}>
      <GridPhoto photo={cover} eager={eager} onOpen={openPhoto} registerPhotoButton={registerPhotoButton} />
    </li>
  ) : null
}

function groupByYear(items: FeedItem[]) {
  const groups: {
    year: number
    items: FeedItem[]
  }[] = []

  for (const item of items) {
    const last = groups.at(-1)

    if (last?.year === item.year) {
      last.items.push(item)
    } else {
      groups.push({
        year: item.year,
        items: [item],
      })
    }
  }

  return groups
}
