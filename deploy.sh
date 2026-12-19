#!/usr/bin/env bash
# Deploy the Jongensfontein Stranddienste site (jongensinfo.co.za).
#
#   ./deploy.sh                 save your changes to GitHub; Netlify then builds and publishes
#   ./deploy.sh "my message"    same, with your own commit message
#   ./deploy.sh --direct        upload straight to Netlify with the Netlify CLI (skips GitHub)
#
# Add DRY_RUN=1 in front to see what would happen without doing it:  DRY_RUN=1 ./deploy.sh
set -euo pipefail

SITE_ID="31898db9-e6df-4e56-8b92-8dc340c388c4"   # Netlify project "jongensinfo"
cd "$(dirname "$0")"

run() { if [ -n "${DRY_RUN:-}" ]; then echo "[dry run] $*"; else "$@"; fi; }

if [ "${1:-}" = "--direct" ]; then
  command -v node >/dev/null || { echo "Node.js is needed: https://nodejs.org"; exit 1; }
  echo "Building the photo list..."
  node build-gallery.js
  echo "Collecting the site files..."
  rm -rf .deploy && mkdir .deploy
  cp ./*.html style.css emblem.png .deploy/
  cp -r fotos .deploy/fotos && rm -f .deploy/fotos/LEES-MY.txt
  echo "Uploading to Netlify (log in when asked the first time)..."
  run npx --yes netlify-cli deploy --prod --dir=.deploy --site "$SITE_ID"
  rm -rf .deploy
  echo "Done: https://jongensinfo.co.za"
  exit 0
fi

MESSAGE="${1:-Update site}"
git rev-parse --is-inside-work-tree >/dev/null 2>&1 || { echo "Run this inside the jongensinfo folder."; exit 1; }
echo "Fetching the latest from GitHub (photos you uploaded there are kept)..."
run git pull --rebase --autostash origin main
run git add -A
if git diff --cached --quiet 2>/dev/null && [ -z "${DRY_RUN:-}" ]; then
  echo "No changes to save."
else
  run git commit -m "$MESSAGE"
fi
run git push origin main
echo "Pushed. Netlify builds and publishes in about a minute: https://jongensinfo.co.za"
