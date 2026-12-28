import type {
  FeedPage,
  MomentView,
} from "../photos"

export interface Selection {
  key: string
  photo: string
}

export interface MomentTarget {
  key?: string | null
  photo?: string
}

const managedParams = new Set(["view", "moment", "photo"])

export function momentsUrl(current: URLSearchParams, view: MomentView, target?: MomentTarget) {
  const params = new URLSearchParams()
  const isGrid = view === "grid"

  if (isGrid) {
    params.set("view", "grid")
  } else if (target?.key) {
    params.set("moment", target.key)
  }

  const photo = target?.photo
  const canSelectPhoto = isGrid || Boolean(target?.key)

  if (photo && canSelectPhoto) {
    params.set("photo", photo)
  }

  for (const [name, value] of current) {
    if (!managedParams.has(name)) {
      params.append(name, value)
    }
  }

  return params.size ? `/moments?${params}` : "/moments"
}

export function readAddress(params: URLSearchParams) {
  const view: MomentView = singleParam(params, "view") === "grid" ? "grid" : "essay"
  const isGrid = view === "grid"
  const moment = isGrid ? null : singleParam(params, "moment")
  const canSelectPhoto = isGrid || Boolean(moment)
  const photo = canSelectPhoto ? singleParam(params, "photo") : null
  const key = isGrid ? photo : moment

  const selection =
    key && photo
      ? {
          key,
          photo,
        }
      : undefined

  const hasInvalidView = !isGrid && params.has("view")
  const hasInvalidMoment = moment === null && params.has("moment")
  const hasInvalidPhoto = photo === null && params.has("photo")
  const needsNormalization =
    hasInvalidView ||
    hasInvalidMoment ||
    hasInvalidPhoto

  return {
    view,
    key,
    selection,
    needsNormalization,
  }
}

export function availableSelection(page: FeedPage | null, selection: Selection | undefined) {
  if (!selection) {
    return
  }

  const item = page?.items.find((item) => item.key === selection.key)
  const hasSelectedPhoto = item?.photos.some((photo) => photo.key === selection.photo)

  if (hasSelectedPhoto) {
    return selection
  }
}

export function feedQueries(view: MomentView, params: URLSearchParams) {
  const photo = view === "grid" ? params.get("photo") : null
  const moment = photo ? gridFallbackMoment(photo) : undefined
  const queries = [params]

  if (moment) {
    queries.push(
      new URLSearchParams({
        moment,
      })
    )
  }

  const hasAnchor = params.has("moment") || params.has("photo")

  if (hasAnchor) {
    queries.push(new URLSearchParams())
  }

  return queries
}

export function anchorQuery(view: MomentView, key?: string | null) {
  const params = new URLSearchParams()

  if (key) {
    const name = view === "grid" ? "photo" : "moment"
    params.set(name, key)
  }

  return params
}

function singleParam(params: URLSearchParams, name: string) {
  const values = params.getAll(name)

  return values.length === 1 && values[0] ? values[0] : null
}

function gridFallbackMoment(photo: string) {
  const [moment, filename, extra] = photo.split("/")
  const hasMomentShape = /^\d{8}-\d{6}$/.test(moment)
  const hasPhotoPath = Boolean(filename) && extra === undefined

  return hasMomentShape && hasPhotoPath ? moment : undefined
}
