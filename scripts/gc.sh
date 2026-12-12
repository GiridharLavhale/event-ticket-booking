#!/usr/bin/env bash
# Commit helper that appends the mandatory AI co-author trailer.
# Usage: scripts/gc.sh "type: subject" "how the AI helped (optional)"
set -euo pipefail
subject="$1"
note="${2:-}"
args=(-m "$subject")
[ -n "$note" ] && args+=(-m "$note")
args+=(-m "Co-authored-by: Claude <noreply@anthropic.com>")
git commit "${args[@]}"
