export function dateFromKey(key: unknown): string | null {
  if (typeof key !== "string") {
    return null
  }

  const match = /^(\d{4})\/(\d{2})\/(\d{2})\.md$/.exec(key)

  if (!match) {
    return null
  }
  const date = `${match[1]}-${match[2]}-${match[3]}`
  const parsed = new Date(`${date}T00:00:00Z`)

  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date ? date : null
}
