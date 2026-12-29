import {
  spawnSync,
} from "node:child_process"
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import {
  tmpdir,
} from "node:os"
import {
  join,
} from "node:path"

import {
  afterEach,
  describe,
  expect,
  it,
} from "vitest"

const dirs: string[] = []

afterEach(() => {
  for (const dir of dirs.splice(0)) {
    rmSync(dir, {
      recursive: true,
      force: true,
    })
  }
})

function run(environment: string, mode = "success", dryRun = false) {
  const dir = mkdtempSync(join(tmpdir(), "diary-deploy-test-"))
  dirs.push(dir)
  writeFileSync(
    join(dir, "pnpm"),
    `#!/bin/bash
set -eu
printf '%s\\n' "$*" >> "$TEST_DIR/calls"
if [[ "$*" == *"versions upload"* ]]; then
  while [[ $# -gt 0 ]]; do
    if [[ "$1" == --config ]]; then cp "$2" "$TEST_DIR/config.json"; break; fi
    shift
  done
  if [[ "$TEST_MODE" == fail ]]; then exit 1; fi
  if [[ -n "\${WRANGLER_OUTPUT_FILE_PATH:-}" ]]; then
    case "$TEST_MODE" in
      success) printf '%s\\n' '{"type":"version-upload","version_id":"test-version"}' > "$WRANGLER_OUTPUT_FILE_PATH" ;;
      null) printf '%s\\n' '{"type":"version-upload","version_id":null}' > "$WRANGLER_OUTPUT_FILE_PATH" ;;
      missing) printf '%s\\n' '{"type":"other"}' > "$WRANGLER_OUTPUT_FILE_PATH" ;;
    esac
  fi
fi
`,
    {
      mode: 0o755,
    }
  )
  const result = spawnSync(
    "bash",
    ["cloudflare/diary/scripts/deploy.sh", environment, ...(dryRun ? ["--dry-run"] : [])],
    {
      encoding: "utf8",
      env: {
        ...process.env,
        PATH: `${dir}:${process.env.PATH}`,
        TEST_DIR: dir,
        TEST_MODE: mode,
      },
    }
  )

  return {
    result,
    calls: readFileSync(join(dir, "calls"), "utf8"),
    config: JSON.parse(readFileSync(join(dir, "config.json"), "utf8")),
  }
}

describe("diary deploy script", () => {
  it.each(["development", "production"])("uploads and deploys the exact version for %s", (environment) => {
    const {
      result,
      calls,
      config,
    } = run(environment)
    expect(result.status).toBe(0)
    expect(calls).toContain(`versions deploy test-version@100%`)
    expect(calls).toContain(`--env ${environment}`)
    for (const name of ["development", "production"]) {
      expect(config.env[name].queues.consumers).toBeUndefined()
      expect(config.env[name].r2_buckets[0].binding).toBe("BUCKET")
      expect(config.env[name].d1_databases[0].binding).toBe("DB")
      expect(config.env[name].vars.ENVIRONMENT).toBe(name)
    }
  })

  it.each(["fail", "missing", "null"])("does not deploy on %s upload output", (mode) => {
    const {
      result,
      calls,
    } = run("development", mode)
    expect(result.status).not.toBe(0)
    expect(calls).not.toContain("versions deploy")
  })

  it.each(["development", "production"])("does not deploy a %s dry run", (environment) => {
    const {
      result,
      calls,
    } = run(environment, "success", true)
    expect(result.status).toBe(0)
    expect(calls).toContain("--dry-run")
    expect(calls).not.toContain("versions deploy")
  })
})
