import {
  publishedLines,
} from "./markdown"
import {
  dateFromKey,
} from "./paths"
import {
  deleteRecordIfMatches,
  replaceRecord,
} from "./records"

interface Bindings {
  BUCKET: R2Bucket
  DB: D1Database
}

const maxSyncAttempts = 3

export async function syncRecord(env: Bindings, key: string): Promise<void> {
  const date = dateFromKey(key)

  if (!date) {
    throw new Error("Invalid Diary record key.")
  }

  for (let attempt = 0; attempt < maxSyncAttempts; attempt++) {
    const file = await env.BUCKET.get(key)
    const lines = file ? publishedLines(await file.text()) : []
    const hasPublishedLines = lines.length > 0
    const version = file?.version

    if (hasPublishedLines && !(await versionMatches(env.BUCKET, key, version))) {
      continue
    }

    await replaceRecord(env.DB, date, lines)

    let isCurrent = false

    try {
      isCurrent = await versionMatches(env.BUCKET, key, version)
    } finally {
      if (hasPublishedLines && !isCurrent) {
        await deleteRecordIfMatches(env.DB, date, lines)
      }
    }

    if (isCurrent) {
      return
    }
  }

  throw new Error("Diary source changed repeatedly during sync.")
}

async function versionMatches(bucket: R2Bucket, key: string, version: string | undefined) {
  return (await bucket.head(key))?.version === version
}
