import {
  readFileSync,
} from "node:fs"
import {
  DatabaseSync,
} from "node:sqlite"

type Value = string | number | null

class Statement {
  private values: Value[] = []
  private named?: Record<string, Value>

  constructor(
    private database: DatabaseSync,
    private sql: string
  ) {}

  bind(...values: Value[]) {
    this.values = values
    if (this.sql.includes("?1")) {
      this.named = Object.fromEntries(values.map((value, index) => [`?${index + 1}`, value]))
    }

    return this
  }

  async first() {
    const statement = this.database.prepare(this.sql)

    return (this.named ? statement.get(this.named) : statement.get(...this.values)) ?? null
  }

  async all() {
    const statement = this.database.prepare(this.sql)

    return {
      results: this.named ? statement.all(this.named) : statement.all(...this.values),
    }
  }

  async run() {
    const statement = this.database.prepare(this.sql)

    if (statement.columns().length) {
      return {
        results: this.named ? statement.all(this.named) : statement.all(...this.values),
      }
    }

    if (this.named) {
      statement.run(this.named)
    } else {
      statement.run(...this.values)
    }

    return {
      results: [],
    }
  }
}

export function createTestDatabase() {
  const sqlite = new DatabaseSync(":memory:")
  sqlite.exec(readFileSync("cloudflare/moments/schema.sql", "utf8"))

  const db = {
    prepare: (sql: string) => new Statement(sqlite, sql),
    batch: async (statements: Statement[]) => {
      sqlite.exec("BEGIN")
      try {
        const results = []

        for (const statement of statements) {
          results.push(await statement.run())
        }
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
