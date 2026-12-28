const noStore = {
  "Cache-Control": "no-store",
}
const imageContentTypes = new Set(["image/jpeg", "image/png", "image/webp", "image/avif"])

export function parseImageRequest(request: Request, moment: string, file: string) {
  const invalidPath =
    !/^\d{8}-\d{6}$/.test(moment) ||
    /[/\\]/.test(file) ||
    !/\.(?:jpe?g|png|webp|avif)$/i.test(file)

  if (invalidPath) {
    return null
  }

  const version = new URL(request.url).searchParams.get("v")

  if (!version) {
    return null
  }

  return `/moments/${moment}/${encodeURIComponent(file)}?${new URLSearchParams({
    v: version,
  })}`
}

export function imageResponse(upstream: Response) {
  if (upstream.status === 404) {
    return emptyResponse(404)
  }

  const contentType = upstream.headers.get("Content-Type")

  if (
    !upstream.ok ||
    !contentType ||
    !imageContentTypes.has(contentType)
  ) {
    return emptyResponse(502)
  }

  return new Response(upstream.body, {
    headers: {
      ...noStore,
      "Content-Type": contentType,
      "X-Content-Type-Options": "nosniff",
    },
  })
}

export function emptyResponse(status: number) {
  return new Response(null, {
    status,
    headers: noStore,
  })
}
