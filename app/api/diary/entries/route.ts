import {
  getDiaryFeed,
} from "@/app/diary/_internal/feed"

export async function GET(request: Request) {
  const cursors = new URL(request.url).searchParams.getAll("cursor")
  const cursor = cursors[0]
  const headers = {
    "Cache-Control": "no-store",
  }

  if (cursors.length !== 1 || !cursor?.trim()) {
    return Response.json(
      {
        error: "Invalid cursor.",
      },
      {
        status: 400,
        headers,
      }
    )
  }

  const feed = await getDiaryFeed(cursor)

  if (feed) {
    return Response.json(feed, {
      headers,
    })
  }

  return Response.json(
    {
      error: "Unable to load feed.",
    },
    {
      status: 503,
      headers,
    }
  )
}
