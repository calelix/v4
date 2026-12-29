import {
  dateFromKey,
} from "./paths"

type Row = {
  date: string
  position: number
  text: string
}
type Cursor = {
  direction: "newer" | "older"
  date: string
  position: number
}

export async function readFeed(db: D1Database, url: URL): Promise<Response> {
  const pageSize = 20
  const token = url.searchParams.get("cursor")
  const cursor = token === null ? null : parseCursor(token)

  if (
    url.pathname !== "/diary" &&
    token !== null &&
    !cursor
  ) {
    return respond(
      {
        error: "Invalid cursor.",
      },
      400
    )
  }
  try {
    if (url.pathname === "/diary") {
      const {
        results,
      } = await db.prepare("SELECT date, text FROM entries ORDER BY date DESC, position DESC").all()

      return respond(results)
    }
    const newer = cursor?.direction === "newer"
    const statement = cursor
      ? db
          .prepare(
            `SELECT date, position, text FROM entries WHERE (date, position) ${newer ? ">" : "<"} (?, ?) ORDER BY date ${newer ? "ASC" : "DESC"}, position ${newer ? "ASC" : "DESC"} LIMIT ${pageSize + 1}`
          )
          .bind(cursor.date, cursor.position)
      : db.prepare(`SELECT date, position, text FROM entries ORDER BY date DESC, position DESC LIMIT ${pageSize + 1}`)
    const {
      results,
    } = await statement.all<Row>()
    const items = results.slice(0, pageSize)

    if (newer) {
      items.reverse()
    }
    const first = items[0]
    const last = items.at(-1)
    const hasMore = results.length > pageSize
    const hasOpposite = cursor
      ? Boolean(
          (
            await db
              .prepare(`SELECT 1 FROM entries WHERE (date, position) ${newer ? "<=" : ">="} (?, ?) LIMIT 1`)
              .bind(cursor.date, cursor.position)
              .all()
          ).results.length
        )
      : false
    const hasNewerEntries = newer ? hasMore : hasOpposite
    const hasOlderEntries = newer ? hasOpposite : hasMore

    return respond({
      items: items.map(
        ({
          date,
          text,
        }) => ({
          date,
          text,
        })
      ),
      newerCursor: first && hasNewerEntries ? toCursor("newer", first) : null,
      olderCursor: last && hasOlderEntries ? toCursor("older", last) : null,
    })
  } catch (error) {
    console.error("Diary feed query failed.", error)

    return respond(
      {
        error: "Feed unavailable.",
      },
      503
    )
  }
}

function respond(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: {
      "Cache-Control": "no-store",
    },
  })
}

function parseCursor(token: string): Cursor | null {
  try {
    if (!token || token.length > 256) {
      return null
    }
    const value: unknown = JSON.parse(atob(token))

    if (!Array.isArray(value) || value.length !== 3) {
      return null
    }
    const [direction, date, position]: unknown[] = value

    if (direction !== "newer" && direction !== "older") {
      return null
    }
    if (typeof date !== "string" || dateFromKey(date.replaceAll("-", "/") + ".md") !== date) {
      return null
    }
    if (
      typeof position !== "number" ||
      !Number.isSafeInteger(position) ||
      position < 0
    ) {
      return null
    }

    return {
      direction,
      date,
      position,
    }
  } catch {
    return null
  }
}

function toCursor(direction: Cursor["direction"], row: Row) {
  return btoa(JSON.stringify([direction, row.date, row.position]))
}
