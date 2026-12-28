import {
  redirect,
} from "next/navigation"

import {
  anchorQuery,
  availableSelection,
  feedQueries,
  momentsUrl,
  readAddress,
} from "../navigation/address"
import type {
  MomentView,
} from "../photos"
import {
  getFeed,
  needsMomentsDevelopmentSettings,
} from "../photos-server"

export async function resolveInitialFeed(searchParams: Awaited<PageProps<"/moments">["searchParams"]>) {
  const params = toUrlSearchParams(searchParams)
  const {
    view,
    key,
    selection,
    needsNormalization,
  } = readAddress(params)

  if (needsNormalization) {
    redirect(
      momentsUrl(params, view, {
        key,
        photo: selection?.photo,
      })
    )
  }

  const needsSettings = needsMomentsDevelopmentSettings()
  const initialPage = needsSettings ? null : await loadInitialFeed(view, key).catch(() => null)
  const selectionInPage = availableSelection(initialPage, selection)

  const hasUnavailableSelection = Boolean(selection && !selectionInPage)
  const hasEssayAnchor = view === "essay" && Boolean(key)
  const needsEssayFallback = hasEssayAnchor && (!initialPage?.anchorKey || hasUnavailableSelection)

  if (initialPage && needsEssayFallback) {
    redirect(
      momentsUrl(params, view, {
        key: initialPage.anchorKey,
      })
    )
  }

  const normalizeGridFallback =
    view === "grid" &&
    Boolean(initialPage) &&
    hasUnavailableSelection
  const initialSelection = selectionInPage?.key === initialPage?.anchorKey ? selectionInPage : undefined

  return {
    initialView: view,
    initialPage,
    initialSelection,
    normalizeGridFallback,
    needsSettings,
  }
}

function toUrlSearchParams(searchParams: Awaited<PageProps<"/moments">["searchParams"]>) {
  const params = new URLSearchParams()

  for (const [name, value] of Object.entries(searchParams)) {
    if (value === undefined) {
      continue
    }

    for (const entry of Array.isArray(value) ? value : [value]) {
      params.append(name, entry)
    }
  }

  return params
}

async function loadInitialFeed(view: MomentView, key: string | null) {
  for (const query of feedQueries(view, anchorQuery(view, key))) {
    const {
      data: page,
    } = await getFeed(view, query)

    if (page) {
      return page
    }
  }

  return null
}
