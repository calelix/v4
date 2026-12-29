const workerOrigin = "https://moments.test"
const originalFetch = globalThis.fetch

const records = [
  {
    key: "20260103-120000",
    year: 2026,
    word: "아침 바다",
    files: ["morning.png"],
  },
  {
    key: "20250203-120000",
    year: 2025,
    word: "겨울 바다",
    files: ["wave.png", "sunset.png"],
  },
  {
    key: "20240102-120000",
    year: 2024,
    word: "숲길",
    files: ["trail.png"],
  },
]

const posts = records.map((record) => {
  const photos = record.files.map((file) => ({
    key: `${record.key}/${file}`,
    etag: file.replace(/\.png$/, ""),
  }))

  return {
    key: record.key,
    moment: record.key,
    year: record.year,
    parts: [
      {
        text: record.word,
        files: photos.map((photo) => photo.key),
      },
    ],
    photos,
  }
})
const grid = posts.flatMap((post) =>
  post.photos.map((photo) => ({
    key: photo.key,
    moment: post.moment,
    year: post.year,
    parts: [],
    photos: [photo],
  }))
)
const latestGrid = grid.slice(0, 3)
const olderGrid = grid.slice(3)

const feeds = new Map([
  ["/api/moments/posts", posts],
  ["/api/moments/grid", grid],
])

function errorResponse(status: number, error: string) {
  return Response.json(
    {
      error,
    },
    {
      status,
    }
  )
}

globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)

  if (url.origin !== workerOrigin) {
    return originalFetch(input, init)
  }

  const method = init?.method ?? (input instanceof Request ? input.method : "GET")

  if (method.toUpperCase() !== "GET") {
    return errorResponse(405, "Method not allowed.")
  }

  const feed = feeds.get(url.pathname)

  if (!feed) {
    return errorResponse(404, "Feed not found.")
  }

  const moment = url.searchParams.get("moment")
  const photo = url.searchParams.get("photo")
  const cursor = url.searchParams.get("cursor")
  const isGrid = feed === grid
  const invalidCursor =
    cursor !== null &&
    (!isGrid ||
      (cursor !== "newer" && cursor !== "older") ||
      Boolean(moment || photo))

  const invalidRequest =
    invalidCursor ||
    (!isGrid &&
      photo &&
      !moment) ||
    (isGrid &&
      moment &&
      photo)

  if (invalidRequest) {
    return errorResponse(400, "Invalid feed request.")
  }

  let anchor

  if (isGrid && photo) {
    anchor = feed.find((item) => item.key === photo)
  } else if (moment) {
    anchor = feed.find((item) => item.moment === moment)
  }
  if ((moment || photo) && !anchor) {
    return errorResponse(404, "Feed anchor not found.")
  }

  const anchorKey = anchor?.key ?? null
  const isOlderGridPage = isGrid && (cursor === "older" || olderGrid.some((item) => item.key === anchorKey))
  let items = feed

  if (isGrid) {
    items = isOlderGridPage ? olderGrid : latestGrid
  }

  return Response.json({
    items,
    anchorKey,
    newerCursor: isOlderGridPage ? "newer" : null,
    olderCursor: isGrid && !isOlderGridPage ? "older" : null,
  })
}

export {}
