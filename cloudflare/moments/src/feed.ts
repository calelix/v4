import {
  isMomentKey,
  isPhotoKey,
} from "./paths"

type FeedKind = "posts" | "grid"
type Direction = "newer" | "older"

interface SortKey {
  published_at: string
  moment: string
  sort_position: number
}

interface Anchor extends SortKey {
  key: string
}

interface FeedRow extends Anchor {
  parts: string
  photos: string
}

interface Cursor extends SortKey {
  direction: Direction
}

export function feedKindForPath(path: string): FeedKind | undefined {
  switch (path) {
    case "/api/moments/posts":
    case "/api/moments/v2/posts": {
      return "posts"
    }
    case "/api/moments/grid":
    case "/api/moments/v2/grid": {
      return "grid"
    }
  }
}

export async function readFeed(db: D1Database, url: URL): Promise<Response> {
  const kind = feedKindForPath(url.pathname)

  if (!kind) {
    return respondError(404, "Feed not found.")
  }

  const token = url.searchParams.get("cursor")
  const moment = url.searchParams.get("moment")
  const photo = url.searchParams.get("photo")

  const hasCursor = token !== null
  const hasMoment = moment !== null
  const hasPhoto = photo !== null
  const hasAnchor = hasMoment || hasPhoto

  const hasConflictingCursor = hasCursor && hasAnchor
  const isPostPhotoWithoutMoment =
    kind === "posts" &&
    hasPhoto &&
    !hasMoment
  const hasConflictingGridAnchor =
    kind === "grid" &&
    hasMoment &&
    hasPhoto

  const isInvalidFeedRequest =
    hasConflictingCursor ||
    (hasMoment && !isMomentKey(moment)) ||
    (hasPhoto && !isPhotoKey(photo)) ||
    isPostPhotoWithoutMoment ||
    hasConflictingGridAnchor

  if (isInvalidFeedRequest) {
    return respondError(400, "Invalid feed request.")
  }

  const cursor = hasCursor ? parseCursor(token, kind) : null

  if (hasCursor && !cursor) {
    return respondError(400, "Invalid cursor.")
  }

  try {
    const anchor = hasAnchor ? await findAnchor(db, kind, moment, photo) : null

    if (hasAnchor && !anchor) {
      return respondError(404, "Feed anchor not found.")
    }

    const pageSize = kind === "grid" ? 24 : 20
    const {
      items,
      hasNewer,
      hasOlder,
    } = await readPage(db, kind, pageSize, cursor, anchor)

    const first = items[0]
    const last = items.at(-1)

    return respond({
      items: items.map(toItem),
      anchorKey: anchor?.key ?? null,
      newerCursor: first && hasNewer ? toCursor(kind, "newer", first) : null,
      olderCursor: last && hasOlder ? toCursor(kind, "older", last) : null,
    })
  } catch (error) {
    console.error("Moments feed query failed.", error)

    return respondError(503, "Feed unavailable.")
  }
}

export function visiblePhoto(db: D1Database, key: string) {
  return db
    .prepare(
      `SELECT photos.etag FROM photos JOIN posts ON posts.key = photos.post_key
       WHERE photos.key = ? AND photos.post_key = ? AND ${allPhotosPresent}`
    )
    .bind(key, key.split("/")[0])
    .first<{
      etag: string
    }>()
}

function respond(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  })
}

function respondError(status: number, error: string) {
  return respond(
    {
      error,
    },
    status
  )
}

const yearFormat = new Intl.DateTimeFormat("en", {
  year: "numeric",
  timeZone: "Asia/Seoul",
})

function toItem(row: FeedRow) {
  return {
    key: row.key,
    moment: row.moment,
    year: Number(yearFormat.format(new Date(row.published_at))),
    parts: JSON.parse(row.parts),
    photos: JSON.parse(row.photos),
  }
}

function toCursor(kind: FeedKind, direction: Direction, row: SortKey) {
  return btoa(JSON.stringify([kind, direction, row.published_at, row.moment, row.sort_position]))
}

const maxCursorLength = 256
const cursorTimestampPattern = /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\.\d{3}Z$/

function parseCursor(value: string, kind: FeedKind): Cursor | null {
  if (!value || value.length > maxCursorLength) {
    return null
  }

  try {
    const decoded: unknown = JSON.parse(atob(value))

    if (!Array.isArray(decoded) || decoded.length !== 5) {
      return null
    }

    const [cursorKind, direction, publishedAt, moment, position]: unknown[] = decoded
    const hasValidDirection = direction === "newer" || direction === "older"

    if (cursorKind !== kind || !hasValidDirection) {
      return null
    }

    const hasTimestampShape = typeof publishedAt === "string" && cursorTimestampPattern.test(publishedAt)

    if (!hasTimestampShape || new Date(publishedAt).toISOString() !== publishedAt) {
      return null
    }

    const hasValidMoment = typeof moment === "string" && isMomentKey(moment)
    const hasValidPosition =
      typeof position === "number" &&
      Number.isSafeInteger(position) &&
      position >= 0 &&
      (kind === "grid" || position === 0)

    if (!hasValidMoment || !hasValidPosition) {
      return null
    }

    return {
      direction,
      published_at: publishedAt,
      moment,
      sort_position: position,
    }
  } catch {
    return null
  }
}

async function readPage(db: D1Database, kind: FeedKind, size: number, cursor: Cursor | null, anchor: SortKey | null) {
  if (cursor) {
    const isNewer = cursor.direction === "newer"
    const oppositeDirection = isNewer ? "older" : "newer"

    const [pageResult, oppositeResult] = await db.batch<
      | FeedRow
      | {
          found: number
        }
    >([
      selectPage(db, kind, cursor.direction, size + 1, cursor),
      selectPage(db, kind, oppositeDirection, 1, cursor, "exists"),
    ])

    const page = pageResult.results as FeedRow[]
    const items = page.slice(0, size)
    const hasMore = page.length > size
    const hasOpposite = oppositeResult.results.length > 0

    return {
      items: isNewer ? items.reverse() : items,
      hasNewer: isNewer ? hasMore : hasOpposite,
      hasOlder: isNewer ? hasOpposite : hasMore,
    }
  }

  if (anchor) {
    const [newerResult, olderResult] = await db.batch<FeedRow>([
      selectPage(db, kind, "newer", size, anchor),
      selectPage(db, kind, "older", size + 1, anchor, "anchor"),
    ])

    const newer = newerResult.results
    const older = olderResult.results

    const before = Math.min(newer.length, Math.max(size / 2, size - older.length))
    const after = size - before

    return {
      items: [...newer.slice(0, before).reverse(), ...older.slice(0, after)],
      hasNewer: newer.length > before,
      hasOlder: older.length > after,
    }
  }

  const {
    results,
  } = await selectPage(db, kind, "older", size + 1).all<FeedRow>()

  return {
    items: results.slice(0, size),
    hasNewer: false,
    hasOlder: results.length > size,
  }
}

const allPhotosPresent = `
  NOT EXISTS (
    SELECT 1 FROM photos AS linked
    WHERE linked.post_key = posts.key
      AND (linked.etag IS NULL OR substr(linked.key, 1, length(posts.key) + 1) != posts.key || '/')
  )
`
const postsHavePhotos = "EXISTS (SELECT 1 FROM photos WHERE post_key = posts.key)"

function findAnchor(db: D1Database, kind: FeedKind, moment: string | null, photo: string | null) {
  if (kind === "grid") {
    return db
      .prepare(
        `SELECT photos.key, posts.published_at, posts.key AS moment, photos.position AS sort_position
         FROM posts JOIN photos ON photos.post_key = posts.key
         WHERE ${photo ? "photos.key" : "posts.key"} = ? AND ${allPhotosPresent}
         ORDER BY photos.position LIMIT 1`
      )
      .bind(photo ?? moment)
      .first<Anchor>()
  }

  return db
    .prepare(
      `SELECT key, published_at, key AS moment, 0 AS sort_position FROM posts
       WHERE key = ? AND ${postsHavePhotos} AND ${allPhotosPresent}`
    )
    .bind(moment)
    .first<Anchor>()
}

const gridColumns = `
  photos.key AS key, posts.key AS moment, posts.published_at, photos.position AS sort_position,
  '[]' AS parts, json_array(json_object('key', photos.key, 'etag', photos.etag)) AS photos
`
const postColumns = `
  posts.key AS key, posts.key AS moment, posts.published_at, 0 AS sort_position,
  json_extract(posts.content, '$.parts') AS parts,
  (SELECT json_group_array(json_object('key', key, 'etag', etag))
   FROM (SELECT key, etag FROM photos WHERE post_key = posts.key ORDER BY position)) AS photos
`

function selectPage(
  db: D1Database,
  kind: FeedKind,
  direction: Direction,
  size: number,
  start?: SortKey,
  mode: "page" | "anchor" | "exists" = "page"
) {
  const isGrid = kind === "grid"
  const isNewer = direction === "newer"
  const isExistenceCheck = mode === "exists"

  const feedColumns = isGrid ? gridColumns : postColumns
  const columns = isExistenceCheck ? "1 AS found" : feedColumns
  const photoJoin = isGrid ? "CROSS JOIN photos ON photos.post_key = posts.key" : ""
  const requirePhotos = isGrid ? "" : `AND ${postsHavePhotos}`

  const postOrder = isNewer ? "ASC" : "DESC"
  const positionOrder = isNewer ? "DESC" : "ASC"
  const photoOrder = isGrid ? `, photos.position ${positionOrder}` : ""
  const orderBy = isExistenceCheck
    ? ""
    : `ORDER BY posts.published_at ${postOrder}, posts.key ${postOrder}${photoOrder}`

  let boundary = ""

  if (start) {
    const postCompare = isNewer ? ">" : "<"
    const inclusive = mode === "page" ? "" : "="
    const postsKey = "(posts.published_at, posts.key)"

    if (isGrid) {
      const positionCompare = isNewer ? "<" : ">"
      boundary = `(${postsKey} ${postCompare}= (?2, ?3) AND
        (${postsKey} ${postCompare} (?2, ?3) OR photos.position ${positionCompare}${inclusive} ?4)) AND`
    } else {
      boundary = `${postsKey} ${postCompare}${inclusive} (?2, ?3) AND`
    }
  }

  const statement = db.prepare(`
    SELECT ${columns}
    FROM posts
    ${photoJoin}
    WHERE ${boundary} ${allPhotosPresent}
      ${requirePhotos}
    ${orderBy}
    LIMIT ?1
  `)

  if (!start) {
    return statement.bind(size)
  }

  const {
    published_at,
    moment,
    sort_position,
  } = start

  return isGrid ? statement.bind(size, published_at, moment, sort_position) : statement.bind(size, published_at, moment)
}
