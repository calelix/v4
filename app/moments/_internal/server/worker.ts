import "server-only"

const workerTimeoutMs = 8000
const isDevelopment = process.env.NODE_ENV === "development"

export function needsMomentsDevelopmentSettings() {
  return isDevelopment && !workerSettings()
}

export function fetchMomentsWorker(path: string, method = "GET") {
  return fetchWorker(requireWorkerSettings(), path, method)
}

export function requireWorkerSettings() {
  const settings = workerSettings()

  if (!settings) {
    throw new Error("Moments Worker is not configured.")
  }

  return settings
}

export function fetchWorker(settings: ReturnType<typeof requireWorkerSettings>, path: string, method = "GET") {
  return fetch(new URL(path, settings.origin), {
    method,
    headers: settings.headers,
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(workerTimeoutMs),
  })
}

function workerSettings() {
  const origin = URL.parse(process.env.MOMENTS_API_URL ?? "")
  const token = isDevelopment ? process.env.MOMENTS_API_TOKEN?.trim() : undefined

  if (origin?.protocol !== "https:") {
    return null
  }

  const hasCredentials = Boolean(origin.username || origin.password)
  const hasPath = origin.pathname !== "/"
  const hasQueryOrHash = Boolean(origin.search || origin.hash)
  const isMissingDevelopmentToken = isDevelopment && !token

  if (
    hasCredentials ||
    hasPath ||
    hasQueryOrHash ||
    isMissingDevelopmentToken
  ) {
    return null
  }

  return {
    origin,
    headers: token
      ? {
          Authorization: `Bearer ${token}`,
        }
      : undefined,
  }
}
