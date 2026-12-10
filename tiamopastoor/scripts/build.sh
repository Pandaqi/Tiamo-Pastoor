#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "${BASH_SOURCE[0]}")/.."

DESTINATION="${DESTINATION:-public}"

hugo --gc --minify --cleanDestinationDir --destination "$DESTINATION" "$@"
