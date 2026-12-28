const viewportSideInsetPx = 16
const previewSentenceGapPx = 15
const viewportVerticalClearancePx = 11
const maximumPreviewWidthPx = 300
const maximumPreviewHeightPx = 234
const maximumPreviewViewportRatio = 0.42
const minimumPreviewHeightPx = 50
const horizontalDriftFactor = 0.15
const verticalDriftFactor = 0.12
const maximumHorizontalDriftPx = 7
const maximumVerticalDriftPx = 5

export function locatePreview(trigger: HTMLButtonElement) {
  const rect = trigger.getBoundingClientRect()
  const sentence = trigger.closest("p")?.getBoundingClientRect() ?? rect

  const width = Math.min(maximumPreviewWidthPx, window.innerWidth - 2 * viewportSideInsetPx)
  const verticalInset = previewSentenceGapPx + viewportVerticalClearancePx
  const above = sentence.top - verticalInset
  const below = window.innerHeight - sentence.bottom - verticalInset
  const maxHeight = Math.min(maximumPreviewHeightPx, window.innerHeight * maximumPreviewViewportRatio)

  const shouldPlaceBelow = below >= maxHeight || below >= above
  const availableHeight = shouldPlaceBelow ? below : above
  const height = Math.min(maxHeight, availableHeight)

  if (height < minimumPreviewHeightPx) {
    return null
  }

  return {
    width,
    height,
    left: Math.max(
      viewportSideInsetPx,
      Math.min(rect.left + (rect.width - width) / 2, window.innerWidth - width - viewportSideInsetPx)
    ),
    top: shouldPlaceBelow ? sentence.bottom + previewSentenceGapPx : sentence.top - height - previewSentenceGapPx,
  }
}

export function previewDrift(trigger: HTMLButtonElement, x: number, y: number) {
  const rect = trigger.getBoundingClientRect()
  const offsetX = (x - rect.left - rect.width / 2) * horizontalDriftFactor
  const offsetY = (y - rect.top - rect.height / 2) * verticalDriftFactor

  return {
    x: Math.max(-maximumHorizontalDriftPx, Math.min(maximumHorizontalDriftPx, offsetX)),
    y: Math.max(-maximumVerticalDriftPx, Math.min(maximumVerticalDriftPx, offsetY)),
  }
}

export type PreviewPosition = NonNullable<ReturnType<typeof locatePreview>>
