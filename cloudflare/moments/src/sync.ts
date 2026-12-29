import {
  parseMoment,
} from "./markdown"
import {
  isMomentKey,
} from "./paths"
import {
  deleteRecord,
  getRecord,
  saveRecord,
  type RecordData,
} from "./records"

type ValidationIssue = "invalid-markdown" | "missing-image" | "invalid-image"
type Versions = Map<string, string | undefined>

interface Bindings {
  BUCKET: R2Bucket
  DB: D1Database
}

const MAX_SYNC_ATTEMPTS = 3

export async function syncRecord(env: Bindings, id: string): Promise<ValidationIssue[]> {
  if (!isMomentKey(id)) {
    throw new Error("Invalid Moments record ID.")
  }

  for (let attempt = 0; attempt < MAX_SYNC_ATTEMPTS; attempt++) {
    const {
      issues,
      versions,
      changed,
    } = await syncOnce(env, id)

    const isSyncComplete = !changed || (await versionsMatch(env.BUCKET, versions))

    if (isSyncComplete) {
      return [...issues]
    }
  }

  throw new Error(`R2 objects changed repeatedly while syncing ${id}.`)
}

async function syncOnce(
  {
    BUCKET: bucket,
    DB: db,
  }: Bindings,
  id: string
) {
  const path = `moments/${id}/index.md`
  const [file, saved] = await Promise.all([bucket.get(path), getRecord(db, id)])

  const issues = new Set<ValidationIssue>()
  const versions: Versions = new Map([[path, file?.version]])

  if (!file) {
    if (saved) {
      await deleteRecord(db, id)
    }

    return {
      issues,
      versions,
      changed: Boolean(saved),
    }
  }

  const inspectPhotos = createPhotoInspector(bucket, versions, issues)
  const record = await buildRecord(id, file, saved, inspectPhotos, issues)
  const shouldSave = record !== undefined && !sameRecord(saved, record)

  if (shouldSave) {
    await saveRecord(db, id, record)
  }

  return {
    issues,
    versions,
    changed: shouldSave,
  }
}

function createPhotoInspector(bucket: R2Bucket, versions: Versions, issues: Set<ValidationIssue>) {
  const etags = new Map<string, string | null>()

  return async function inspectPhotos(keys: string[]) {
    const photos: RecordData["photos"] = []

    for (const key of keys) {
      const hasCachedEtag = etags.has(key)

      if (!hasCachedEtag) {
        const photoPath = `moments/${key}`
        const photo = await bucket.head(photoPath)

        versions.set(photoPath, photo?.version)

        const hasPhotoContent = photo !== null && photo.size > 0
        etags.set(key, hasPhotoContent ? photo.etag : null)

        if (!photo) {
          issues.add("missing-image")
        } else if (photo.size === 0) {
          issues.add("invalid-image")
        }
      }

      photos.push({
        key,
        etag: etags.get(key) ?? null,
      })
    }

    return photos
  }
}

async function buildRecord(
  id: string,
  file: R2ObjectBody,
  saved: RecordData | undefined,
  inspectPhotos: ReturnType<typeof createPhotoInspector>,
  issues: Set<ValidationIssue>
): Promise<RecordData | undefined> {
  const source = await file.text()
  const parsed = parseSource(source, issues)
  const candidates = await inspectPhotos(parsed?.files.map((name) => `${id}/${name}`) ?? [])
  const canUseParsedRecord = parsed !== undefined && candidates.every((photo) => photo.etag !== null)

  if (canUseParsedRecord) {
    const parts = parsed.parts.map((part) => {
      if (!part.files) {
        return part
      }

      return {
        ...part,
        files: part.files.map((name) => `${id}/${name}`),
      }
    })

    return {
      publishedAt: parsed.publishedAt,
      content: JSON.stringify({
        parts,
      }),
      etag: file.etag,
      photos: candidates,
    }
  }

  if (!saved) {
    return
  }

  return {
    ...saved,
    photos: await inspectPhotos(saved.photos.map((photo) => photo.key)),
  }
}

function parseSource(source: string, issues: Set<ValidationIssue>) {
  try {
    return parseMoment(source)
  } catch {
    issues.add("invalid-markdown")
  }
}

function sameRecord(saved: RecordData | undefined, record: RecordData) {
  if (!saved) {
    return false
  }

  const hasSameEtagAndPhotoCount = saved.etag === record.etag && saved.photos.length === record.photos.length

  if (!hasSameEtagAndPhotoCount) {
    return false
  }

  return saved.photos.every((savedPhoto, index) => {
    const photo = record.photos[index]

    return savedPhoto.key === photo.key && savedPhoto.etag === photo.etag
  })
}

async function versionsMatch(bucket: R2Bucket, versions: Versions) {
  for (const [path, version] of versions) {
    const currentVersion = (await bucket.head(path))?.version

    if (currentVersion !== version) {
      return false
    }
  }

  return true
}
