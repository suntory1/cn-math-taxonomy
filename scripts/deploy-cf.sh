#!/usr/bin/env bash
# Deploy this fork to your own Cloudflare Pages project.
# Requires: CLOUDFLARE_API_TOKEN (and usually CLOUDFLARE_ACCOUNT_ID), npx/wrangler.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
DIST="${TMPDIR:-/tmp}/cn-math-pages-dist.$$"
ACCOUNT_ID="${CLOUDFLARE_ACCOUNT_ID:?Set your own CLOUDFLARE_ACCOUNT_ID}"
PROJECT_NAME="${CLOUDFLARE_PROJECT_NAME:?Set your own CLOUDFLARE_PROJECT_NAME}"
export CLOUDFLARE_ACCOUNT_ID="$ACCOUNT_ID"
# wrangler 4.86.0 getCacheFolder() reads WRANGLER_CACHE_DIR, then falls back to
# <nearest node_modules>/.cache/wrangler (here that is /node_modules/.cache/wrangler).
# XDG_CACHE_HOME is not consulted for that path.
if [[ -n "${WRANGLER_CACHE_DIR:-}" ]]; then
  if ! mkdir -p "$WRANGLER_CACHE_DIR" 2>/dev/null || [[ ! -w "$WRANGLER_CACHE_DIR" ]]; then
    WRANGLER_CACHE_DIR="${TMPDIR:-/tmp}/cn-math-wrangler-cache"
    mkdir -p "$WRANGLER_CACHE_DIR"
  fi
else
  WRANGLER_CACHE_DIR="${TMPDIR:-/tmp}/cn-math-wrangler-cache"
  mkdir -p "$WRANGLER_CACHE_DIR"
fi
export WRANGLER_CACHE_DIR
node "$ROOT/scripts/build-site.mjs"
mkdir -p "$DIST"
cp -a "$ROOT/dist/." "$DIST/"

echo "Deploying $(du -sh "$DIST" | awk '{print $1}') from $DIST ..."
# Upload often succeeds even if wrangler then trips on a local cache path; check exit and pages.dev.
set +e
npx --yes wrangler@4.86.0 pages deploy "$DIST" \
  --project-name "$PROJECT_NAME" \
  --branch "${CLOUDFLARE_BRANCH:-main}" \
  --commit-dirty=true
rc=$?
set -e
rm -rf "$DIST"
if [[ $rc -ne 0 ]]; then
  echo "wrangler exited $rc — if files uploaded, check your Cloudflare Pages dashboard before retrying." >&2
  exit "$rc"
fi
echo "Done. Project: $PROJECT_NAME"
