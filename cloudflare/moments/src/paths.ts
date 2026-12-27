const momentKeyPattern = /^(\d{4})(\d\d)(\d\d)-(\d\d)(\d\d)(\d\d)$/

export function isMomentKey(key: unknown): boolean {
  if (typeof key !== "string") {
    return false
  }

  const match = momentKeyPattern.exec(key)

  if (!match) {
    return false
  }

  const [, year, month, day, hour, minute, second] = match
  const iso = `${year}-${month}-${day}T${hour}:${minute}:${second}.000Z`
  const date = new Date(iso)
  const hasFiniteTimestamp = Number.isFinite(date.getTime())

  return hasFiniteTimestamp && date.toISOString() === iso
}

export function isPhotoFilename(name: string) {
  return Boolean(filenameType(name))
}

export function isPhotoKey(key: unknown): boolean {
  if (typeof key !== "string") {
    return false
  }

  return Boolean(imageType(key))
}

export function imageType(key: string) {
  const [momentKey, filename, extraSegment] = key.split("/")
  const hasPhotoKeyShape =
    extraSegment === undefined &&
    isMomentKey(momentKey) &&
    filename !== undefined

  if (!hasPhotoKeyShape) {
    return
  }

  return filenameType(filename)
}

export function recordId(path: unknown): string | undefined {
  if (typeof path !== "string") {
    return
  }

  const [prefix, momentKey, filename, extraSegment] = path.split("/")
  const hasRecordPathShape =
    prefix === "moments" &&
    extraSegment === undefined &&
    isMomentKey(momentKey) &&
    Boolean(filename)

  if (!hasRecordPathShape) {
    return
  }

  const isRecordFile = filename === "index.md" || isPhotoFilename(filename)

  if (isRecordFile) {
    return momentKey
  }
}

const imageMimeTypes = new Map([
  ["jpg", "image/jpeg"],
  ["jpeg", "image/jpeg"],
  ["webp", "image/webp"],
  ["avif", "image/avif"],
  ["png", "image/png"],
])

const invalidFilenamePrefixPattern = /^(?:#|\?|[a-z][\w+.-]*:)/i
const invalidFilenameCharacterPattern = /[/\\\u0000-\u001f\u007f]/

function filenameType(name: string) {
  if (invalidFilenamePrefixPattern.test(name) || invalidFilenameCharacterPattern.test(name)) {
    return
  }

  const lastDotIndex = name.lastIndexOf(".")

  if (lastDotIndex <= 0) {
    return
  }

  const extension = name.slice(lastDotIndex + 1).toLowerCase()

  return imageMimeTypes.get(extension)
}
