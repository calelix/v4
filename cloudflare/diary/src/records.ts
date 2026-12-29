export async function replaceRecord(db: D1Database, date: string, lines: string[]) {
  const deleteEntries = db.prepare("DELETE FROM entries WHERE date = ?").bind(date)
  const insertEntries = db
    .prepare(
      `INSERT INTO entries (date, position, text)
       SELECT ?, key, value FROM json_each(?)`
    )
    .bind(date, JSON.stringify(lines))

  await db.batch([deleteEntries, insertEntries])
}

export async function deleteRecordIfMatches(db: D1Database, date: string, lines: string[]) {
  await db
    .prepare(
      `DELETE FROM entries WHERE date = ? AND (
        SELECT json_group_array(text) FROM (
          SELECT text FROM entries WHERE date = ? ORDER BY position
        )
      ) = ?`
    )
    .bind(date, date, JSON.stringify(lines))
    .run()
}
