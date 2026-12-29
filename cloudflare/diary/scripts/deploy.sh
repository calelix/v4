#!/usr/bin/env bash
set -euo pipefail

if [[ $# -lt 1 || $# -gt 2 ]] || [[ "$1" != development && "$1" != production ]] || [[ $# -eq 2 && "$2" != --dry-run ]]; then
  echo "Usage: $0 development|production [--dry-run]." >&2
  exit 2
fi

environment=$1
config="cloudflare/diary/wrangler.$(node -p 'crypto.randomUUID()').json"
output=$(mktemp)
trap 'rm -f "$config" "$output"' EXIT

node - "$config" <<'NODE'
const fs = require("node:fs")
const { experimental_readRawConfig } = require("wrangler")
const config = experimental_readRawConfig({ config: "cloudflare/diary/wrangler.jsonc" }).rawConfig
for (const env of Object.values(config.env ?? {})) {
  if (env.queues) delete env.queues.consumers
}
if (config.queues) delete config.queues.consumers
fs.writeFileSync(process.argv[2], JSON.stringify(config))
NODE

if [[ ${2:-} == --dry-run ]]; then
  pnpm exec wrangler versions upload --config "$config" --env "$environment" --dry-run
  exit 0
fi

WRANGLER_OUTPUT_FILE_PATH="$output" pnpm exec wrangler versions upload --config "$config" --env "$environment"
version=$(jq -ers '[.[] | select(.type == "version-upload") | .version_id] | select(length == 1 and (.[0] | type == "string" and length > 0)) | .[0]' "$output")
pnpm exec wrangler versions deploy "$version@100%" --config "$config" --env "$environment" --yes
