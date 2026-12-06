#!/bin/bash
# PostToolUse (Edit|Write): run prettier on the file Claude just changed.
# Unsupported file types are skipped; formatting problems never block the edit.
file=$(jq -r '.tool_input.file_path // empty')
[ -n "$file" ] && [ -f "$file" ] || exit 0
cd "$CLAUDE_PROJECT_DIR" || exit 0
bunx prettier --write --ignore-unknown --log-level silent "$file" >/dev/null 2>&1 || true
exit 0
