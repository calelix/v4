export interface RecordData {
  publishedAt: string
  content: string
  etag: string
  photos: Photo[]
}

interface Photo {
  key: string
  etag: string | null
}

interface RecordRow extends Omit<RecordData, "photos"> {
  photoKey: string | null
  photoEtag: string | null
}

export async function getRecord(db: D1Database, id: string): Promise<RecordData | undefined> {
  const {
    results,
  } = await db
    .prepare(
      `SELECT posts.published_at AS publishedAt, posts.content, posts.etag,
              photos.key AS photoKey, photos.etag AS photoEtag
       FROM posts LEFT JOIN photos ON photos.post_key = posts.key
       WHERE posts.key = ? ORDER BY photos.position`
    )
    .bind(id)
    .all<RecordRow>()

  return toRecord(results)
}

export async function saveRecord(db: D1Database, id: string, record: RecordData) {
  const upsertPost = db
    .prepare(
      `INSERT INTO posts (key, published_at, content, etag) VALUES (?, ?, ?, ?)
       ON CONFLICT (key) DO UPDATE
       SET published_at = excluded.published_at, content = excluded.content, etag = excluded.etag`
    )
    .bind(id, record.publishedAt, record.content, record.etag)

  const deletePhotos = db.prepare("DELETE FROM photos WHERE post_key = ?").bind(id)

  const insertPhotos = db
    .prepare(
      `INSERT INTO photos (post_key, key, position, etag)
       SELECT ?, json_extract(value, '$.key'), key, json_extract(value, '$.etag') FROM json_each(?)`
    )
    .bind(id, JSON.stringify(record.photos))

  await db.batch([upsertPost, deletePhotos, insertPhotos])
}

export async function deleteRecord(db: D1Database, id: string) {
  await db.prepare("DELETE FROM posts WHERE key = ?").bind(id).run()
}

function toRecord(rows: RecordRow[]): RecordData | undefined {
  const firstRow = rows[0]

  if (!firstRow) {
    return
  }

  const photos: Photo[] = []

  for (const row of rows) {
    const key = row.photoKey
    const hasPhoto = key !== null

    if (hasPhoto) {
      photos.push({
        key,
        etag: row.photoEtag,
      })
    }
  }

  return {
    publishedAt: firstRow.publishedAt,
    content: firstRow.content,
    etag: firstRow.etag,
    photos,
  }
}
