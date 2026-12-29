export function preloadPhoto(src: string) {
  const connection = (
    navigator as Navigator & {
      connection?: {
        saveData?: boolean
      }
    }
  ).connection

  if (connection?.saveData) {
    return undefined
  }

  const image = new Image()
  image.decoding = "async"
  image.fetchPriority = "low"
  image.src = src

  return image
}
