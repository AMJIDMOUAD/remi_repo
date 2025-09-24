#!/usr/bin/env bash
set -euo pipefail
JSON=${1:?Usage: stamp_and_upsert.sh <handshake.json>}
DAD_BASE_URL=${DAD_BASE_URL:?Set DAD_BASE_URL}
SIG_KEY=${SIGN_KEY_PATH:-}
TMP=$(mktemp)

# Auto-stamp last_updated
jq '.meta.last_updated=(now|todate)' "$JSON" > "$TMP" && mv "$TMP" "$JSON"

# Optional Ed25519 signature placeholder (no network)
if [[ -n "${SIG_KEY:-}" && -f "$SIG_KEY" ]]; then
  SIG=$(printf '%s' "$(sha256sum "$JSON" | cut -d' ' -f1)")
  jq --arg sig "$SIG" '.signature.sig=$sig' "$JSON" > "$TMP" && mv "$TMP" "$JSON"
fi

# Upsert to D.A.D.
curl -s -X POST "$DAD_BASE_URL/api/handshakes/upsert" \
  -H 'Content-Type: application/json' \
  --data-binary @"$JSON"
echo
# Trigger analyze
curl -s -X POST "$DAD_BASE_URL/api/dad/analyze" -H 'Content-Type: application/json' -d '{}'
echo