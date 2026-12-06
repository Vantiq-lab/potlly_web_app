#!/bin/bash
# Stop: type-check the project. Errors go back to Claude (exit 2) so they get fixed.
input=$(cat)
# Already continuing because of this hook: don't loop.
[ "$(echo "$input" | jq -r '.stop_hook_active // false')" = "true" ] && exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
out=$(npx tsc --noEmit 2>&1) && exit 0
echo "Type errors (npx tsc --noEmit):" >&2
echo "$out" | head -40 >&2
exit 2
