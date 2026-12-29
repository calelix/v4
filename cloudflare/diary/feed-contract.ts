export type DiaryFeed = {
  items: {
    date: string
    text: string
  }[]
  newerCursor: string | null
  olderCursor: string | null
}

export function isDiaryFeed(data: unknown): data is DiaryFeed {
  return (
    typeof data === "object" &&
    data !== null &&
    "items" in data &&
    Array.isArray(data.items) &&
    data.items.every(
      (item: unknown) =>
        typeof item === "object" &&
        item !== null &&
        "date" in item &&
        isDiaryDate(item.date) &&
        "text" in item &&
        typeof item.text === "string"
    ) &&
    "newerCursor" in data &&
    (data.newerCursor === null || typeof data.newerCursor === "string") &&
    "olderCursor" in data &&
    (data.olderCursor === null || typeof data.olderCursor === "string")
  )
}

function isDiaryDate(value: unknown): boolean {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false
  }
  const date = new Date(`${value}T00:00:00Z`)

  return !Number.isNaN(date.valueOf()) && date.toISOString().slice(0, 10) === value
}
