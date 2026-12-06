#!/usr/bin/env bash
# Builds the folder that OpenTofu zips and uploads to Lambda:
# the compiled application plus its production dependencies only.
set -euo pipefail

cd "$(dirname "$0")/.."

OUTPUT=build/lambda

npm run build
rm -rf "$OUTPUT"
mkdir -p "$OUTPUT"
cp -r dist "$OUTPUT/dist"
cp package.json package-lock.json "$OUTPUT/"
npm ci --omit=dev --ignore-scripts --prefix "$OUTPUT"

# Source maps, type declarations and docs are not needed at runtime.
find "$OUTPUT/node_modules" -type f \( -name '*.map' -o -name '*.d.ts' -o -name '*.d.mts' -o -name '*.d.cts' -o -name '*.md' \) -delete

echo "Lambda package ready in backend/$OUTPUT ($(du -sh "$OUTPUT" | cut -f1) unzipped)"
