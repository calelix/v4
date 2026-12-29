import {
  readFileSync,
} from "node:fs"
import {
  DatabaseSync,
} from "node:sqlite"

type Value = string | number | null

class Statement {
  private values: Value[] = []

  constructor(
    private database: DatabaseSync,
    private sql: string
  ) {}

  bind(...values: Value[]) {
    this.values = values

    return this
  }

  async all() {
    return {
      results: this.database.prepare(this.sql).all(...this.values),
    }
  }

  run() {
    this.database.prepare(this.sql).run(...this.values)

    return {
      results: [],
    }
  }
}

export function createTestDatabase() {
  const sqlite = new DatabaseSync(":memory:")
  sqlite.exec(readFileSync("cloudflare/diary/schema.sql", "utf8"))

  const db = {
    prepare: (sql: string) => new Statement(sqlite, sql),
    batch: async (statements: Statement[]) => {
      sqlite.exec("BEGIN")

      try {
        const results = statements.map((statement) => statement.run())
        sqlite.exec("COMMIT")

        return results
      } catch (error) {
        sqlite.exec("ROLLBACK")
        throw error
      }
    },
  } as unknown as D1Database

  return {
    db,
    sqlite,
  }
}
