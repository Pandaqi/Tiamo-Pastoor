#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

DESTINATION="${DESTINATION:-public}"
SKIP_SEARCH="${SKIP_SEARCH:-0}"
PAGEFIND_VERSION="${PAGEFIND_VERSION:-1.6.0}"

if [ "$SKIP_SEARCH" != "1" ] && ! hugo config 2>/dev/null | sed -n '/\[params.features\]/,/^\[/p' | grep -Eq '^[[:space:]]*search[[:space:]]*=[[:space:]]*true'; then
  SKIP_SEARCH=1
fi

hugo --gc --minify --cleanDestinationDir --destination "$DESTINATION" "$@"

if [ "$SKIP_SEARCH" = "1" ]; then
  rm -rf "$DESTINATION/search" "$DESTINATION/pagefind"
  exit 0
fi

if command -v pagefind >/dev/null 2>&1; then
  pagefind --site "$DESTINATION"
elif command -v bunx >/dev/null 2>&1; then
  bunx "pagefind@${PAGEFIND_VERSION}" --site "$DESTINATION"
elif command -v npx >/dev/null 2>&1; then
  npx --yes "pagefind@${PAGEFIND_VERSION}" --site "$DESTINATION"
else
  echo "Pagefind is required for search. Install Node.js or run SKIP_SEARCH=1 bash scripts/build.sh." >&2
  exit 1
fi
