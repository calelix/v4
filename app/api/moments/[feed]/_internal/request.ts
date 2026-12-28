import type {
  MomentView,
} from "@/app/moments/_internal/photos"

export function parseFeedRequest(request: Request, feed: string) {
  if (feed !== "posts" && feed !== "grid") {
    return null
  }

  const view: MomentView = feed === "grid" ? "grid" : "essay"

  return {
    view,
    query: new URL(request.url).searchParams,
  }
}

export function feedResponse(data: unknown, status: number) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  })
}
