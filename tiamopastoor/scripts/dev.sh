#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

usage() {
  cat <<'EOF'
Filtered Hugo development builds.

Usage:
  bash scripts/dev.sh [build] [scope] [value]

Scopes:
  all              Everything (default)
  home             The homepage only
  books            Book pages and the books overview
  blog             Blog posts and the blog overview
  year 2024        Only posts from one year
  page blog/2024/01/some-post
                   Only one page

Examples:
  bash scripts/dev.sh
  bash scripts/dev.sh books
  bash scripts/dev.sh build year 2023
  bash scripts/dev.sh page books/bird-of-sand
EOF
}

MODE="serve"
if [ "${1:-}" = "build" ]; then
  MODE="build"
  shift
fi

SCOPE="${1:-all}"
SEGMENT_FILE=".hugo-segments.toml"
PATTERN=""

case "$SCOPE" in
  all)
    PATTERN=""
    ;;
  home)
    PATTERN="{/}"
    ;;
  books)
    PATTERN="{/books,/books/**}"
    ;;
  blog)
    PATTERN="{/blog,/blog/**,/blog/page/**}"
    ;;
  year)
    YEAR="${2:-}"
    if [ -z "$YEAR" ]; then
      usage
      exit 1
    fi
    PATTERN="{/blog/$YEAR,/blog/$YEAR/**}"
    ;;
  page)
    PAGE="${2:-}"
    if [ -z "$PAGE" ]; then
      usage
      exit 1
    fi
    PAGE="${PAGE#/}"
    PATTERN="{/$PAGE,/$PAGE/**}"
    ;;
  *)
    usage
    exit 1
    ;;
esac

if [ -n "$PATTERN" ]; then
  cat > "$SEGMENT_FILE" <<EOF
[segments.filtered]
[[segments.filtered.includes]]
path = '$PATTERN'
EOF
  trap 'rm -f "$SEGMENT_FILE"' EXIT
  SEGMENT_ARGS=(--renderSegments filtered --config "config.toml,$SEGMENT_FILE")
  echo "Filtered build: $SCOPE ($PATTERN)"
else
  SEGMENT_ARGS=()
  echo "Full build: all pages"
fi

if [ "$MODE" = "build" ]; then
  hugo --gc --minify --buildDrafts --cleanDestinationDir --destination public-dev "${SEGMENT_ARGS[@]}"
else
  hugo server --buildDrafts --bind 127.0.0.1 "${SEGMENT_ARGS[@]}"
fi
