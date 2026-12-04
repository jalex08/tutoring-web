#!/usr/bin/env bash
# Change the Google Ads landing page (/tutor/, /es/tutor/): the new-student offer and its deadline, each
# topic's headline, sub, "why" heading, WhatsApp text and stat. No rebuild, no redeploy.
#
#   scripts/set-ads.sh data/ads/ads-config.json
#   scripts/set-ads.sh --create data/ads/ads-config.json   first time only: creates the secret and lets the app read it
#
# 1. Checks the file with scripts/check-ads.js --live: the config's rules (ads.js) and every promo price,
#    computed from the CURRENT site-pricing secret, against promo.expected_prices. Anything wrong: nothing is sent.
#    (If you change the prices with set-pricing.sh, update expected_prices here too: until then the server
#    shows the page without the offer, and logs why.)
# 2. Minifies it and refuses it if it's over 60 KB (Secret Manager's limit is 64 KiB).
# 3. Confirms the target is the tutoring project (jalex-hub), then adds a new version of the secret
#    `site-ads`. Nothing else in the project is touched.
# No IndexNow: the page is noindex and not in the sitemap.
#
# The page picks up the new version within ~10 minutes (server cache). It is never cached by browsers or
# proxies (Cache-Control: private, no-cache), so the offer also switches off on time at promo.ends_at.
set -euo pipefail

PROJECT="jalex-hub"   # the tutoring project. Never another one.
SECRET="site-ads"
APP_SA="jalex-hub@appspot.gserviceaccount.com"
MAX_BYTES=60000
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

CREATE=0
FILE=""
for arg in "$@"; do
  case "$arg" in
    --create) CREATE=1 ;;
    -*) echo "unknown option $arg" >&2; exit 2 ;;
    *) FILE="$arg" ;;
  esac
done
if [[ -z "$FILE" || ! -f "$FILE" ]]; then
  echo "usage: scripts/set-ads.sh [--create] data/ads/ads-config.json" >&2
  exit 2
fi

echo "== Target project"
if [[ "$(gcloud projects describe "$PROJECT" --format='value(projectId)' 2>/dev/null)" != "$PROJECT" ]]; then
  echo "Can't see project $PROJECT with the current gcloud account. Run: gcloud auth login" >&2
  exit 1
fi
ACTIVE="$(gcloud config get-value project 2>/dev/null || true)"
echo "Project: $PROJECT (the tutoring project; every command below passes --project=$PROJECT)"
if [[ -n "$ACTIVE" && "$ACTIVE" != "$PROJECT" ]]; then
  echo "Note: your gcloud default project is $ACTIVE; it's not used here."
fi

echo
echo "== Checking $FILE (prices from the live site-pricing secret)"
node "$ROOT/scripts/check-ads.js" "$FILE" --live   # exits non-zero (and lists every problem) if anything is wrong

TMP="$(mktemp -t site-ads.XXXXXX.json)"
trap 'rm -f "$TMP"' EXIT
node -e 'const fs = require("fs"); fs.writeFileSync(process.argv[2], JSON.stringify(JSON.parse(fs.readFileSync(process.argv[1], "utf8"))));' "$FILE" "$TMP"
BYTES=$(wc -c < "$TMP" | tr -d ' ')
echo "Minified: $BYTES bytes (limit $MAX_BYTES)"
if (( BYTES > MAX_BYTES )); then
  echo "Refused: $BYTES bytes is over the $MAX_BYTES-byte limit for $SECRET. Shorten the file (old changelog entries)." >&2
  exit 1
fi

echo
if ! gcloud secrets describe "$SECRET" --project="$PROJECT" >/dev/null 2>&1; then
  if (( CREATE )); then
    echo "== Creating secret $SECRET in $PROJECT"
    gcloud secrets create "$SECRET" --data-file="$TMP" --replication-policy=automatic --project="$PROJECT"
    gcloud secrets add-iam-policy-binding "$SECRET" --project="$PROJECT" \
      --member="serviceAccount:$APP_SA" --role=roles/secretmanager.secretAccessor >/dev/null
    echo "Created; the app's service account can read it."
  else
    echo "Secret $SECRET doesn't exist in $PROJECT (or you can't see it). First time: run again with --create." >&2
    exit 1
  fi
else
  if (( CREATE )); then echo "(Secret $SECRET already exists: adding a version.)"; fi
  echo "== Adding a new version of secret $SECRET in project $PROJECT"
  gcloud secrets versions add "$SECRET" --data-file="$TMP" --project="$PROJECT"
fi

echo
node -e 'const d = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8")); console.log(`Done: revision ${d.revision} (offer ${d.promo.active ? "active" : "inactive"}, ends ${d.promo.ends_at}).`);' "$FILE"
echo "The page shows it within ~10 minutes (server cache)."
echo "Check: curl -s 'https://josediaztutoring.com/tutor/?topic=calculus' | grep -o 'class=\"opill\">[^<]*'"
