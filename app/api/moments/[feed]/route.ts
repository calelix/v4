import {
  getFeed,
} from "@/app/moments/_internal/photos-server"

import {
  feedResponse,
  parseFeedRequest,
} from "./_internal/request"

export async function GET(
  request: Request,
  {
    params,
  }: RouteContext<"/api/moments/[feed]">
) {
  const {
    feed,
  } = await params
  const parsed = parseFeedRequest(request, feed)

  if (!parsed) {
    return feedResponse(
      {
        error: "Feed not found.",
      },
      404
    )
  }

  try {
    const {
      data,
      status,
    } = await getFeed(parsed.view, parsed.query)

    return feedResponse(
      data ?? {
        error: "Feed request rejected.",
      },
      status
    )
  } catch {
    return feedResponse(
      {
        error: "Unable to load feed.",
      },
      503
    )
  }
}
