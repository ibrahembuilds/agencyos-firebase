#!/bin/sh
# Hands the container's settings to the app, so one image works for every installation.
set -eu

url="${VITE_SUPABASE_URL:-}"
key="${VITE_SUPABASE_PUBLISHABLE_KEY:-${VITE_SUPABASE_ANON_KEY:-}}"

fail() {
  echo "AgencyOS: $1" >&2
  exit 1
}

[ -n "$url" ] && [ -n "$key" ] || fail "Set VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY."

case "$url$key" in
  *[!A-Za-z0-9._:/-]*) fail "The Supabase URL or key contains an unexpected character." ;;
esac

# Everything in this file reaches every visitor. A secret key would give them all data.
role=$(echo "$key" | cut -s -d. -f2 | tr '_-' '/+' | base64 -d 2>/dev/null || true)
case "$key$role" in
  sb_secret_* | *service_role*) fail "That is the secret key. Use the publishable key instead." ;;
esac

cat > /tmp/config.js <<EOF
window.AGENCYOS_CONFIG = {
  VITE_SUPABASE_URL: "$url",
  VITE_SUPABASE_PUBLISHABLE_KEY: "$key",
};
EOF
