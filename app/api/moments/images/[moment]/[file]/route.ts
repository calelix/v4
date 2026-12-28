import {
  fetchMomentsWorker,
} from "@/app/moments/_internal/photos-server"

import {
  emptyResponse,
  imageResponse,
  parseImageRequest,
} from "./_internal/request"

export function GET(request: Request, context: RouteContext<"/api/moments/images/[moment]/[file]">) {
  return readImage(request, context)
}

export function HEAD(request: Request, context: RouteContext<"/api/moments/images/[moment]/[file]">) {
  return readImage(request, context)
}

async function readImage(
  request: Request,
  {
    params,
  }: RouteContext<"/api/moments/images/[moment]/[file]">
) {
  if (process.env.NODE_ENV !== "development") {
    return emptyResponse(404)
  }

  const {
    moment,
    file,
  } = await params
  const path = parseImageRequest(request, moment, file)

  if (!path) {
    return emptyResponse(404)
  }

  try {
    return imageResponse(await fetchMomentsWorker(path, request.method))
  } catch {
    return emptyResponse(503)
  }
}
