#!/usr/bin/env bash
# Puts the current commit on the Sprite: scripts/deploy.sh <org> <sprite> <public url>
set -euo pipefail
export MSYS_NO_PATHCONV=1
org=${1:?org}; sprite=${2:?sprite}; url=${3:?public url}
fly=$(command -v fly || command -v flyctl)
cd "$(dirname "$0")/.."
[ -z "$(git status --porcelain)" ] || { echo "commit first: the Sprite runs a commit, not your working copy"; exit 1; }
sha=$(git rev-parse HEAD)
policy() { "$fly" sprites network-policy set -o "$org" "$sprite" --file "$1" --yes; }
run() { "$fly" sprites exec -o "$org" -s "$sprite" -- /bin/bash -lc "$1"; }

work=$(mktemp -d .deploy.XXXX)
trap 'policy scripts/egress-policy.json; rm -rf "$work"' EXIT
git archive --format=tar.gz -o "$work/app.tgz" "$sha"
"$fly" sprites file push -o "$org" -s "$sprite" "$work/app.tgz" /tmp/app.tgz

# npm is closed to the Sprite, except while it installs.
policy scripts/egress-build.json
run "set -e
  rm -rf ~/next && mkdir ~/next && tar -xzf /tmp/app.tgz -C ~/next && cd ~/next
  npm ci --ignore-scripts --no-audit --no-fund
  npm run build
  printf %s '$sha' > COMMIT
  grep -v '^PUBLIC_URL=\|^DATA_DIR=' ~/.env > .env.new || true
  (umask 077; { cat .env.new; echo 'PUBLIC_URL=$url'; echo \"DATA_DIR=\$HOME/data\"; } > .env); rm .env.new; chmod 600 .env
  rm -rf ~/last; [ ! -d ~/app ] || mv ~/app ~/last; mv ~/next ~/app"
policy scripts/egress-policy.json
"$fly" sprites services register -o "$org" -s "$sprite" http --port 8080 --protocol http --stop-grace 10s \
  -- /bin/bash -lc 'cd ~/app && exec node dist/server/main.js'
"$fly" sprites services restart -o "$org" -s "$sprite" http
for _ in $(seq 20); do curl -fsS "$url/api/health" 2>/dev/null && break; sleep 1; done
curl -fsS "$url/api/proof" | grep -q "\"commit\":\"$sha\"" || { echo "the site is not running $sha"; exit 1; }
echo "live: $sha"
