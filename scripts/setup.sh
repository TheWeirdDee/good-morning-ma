#!/usr/bin/env bash
# Once per Sprite, from your own machine: scripts/setup.sh <org> <sprite> <timezone>
# Then connect Gemini, Deepgram and Pushover for this Sprite, fill in ~/.env on it, and run scripts/deploy.sh.
set -euo pipefail
export MSYS_NO_PATHCONV=1
org=${1:?org}; sprite=${2:?sprite}; zone=${3:-Africa/Lagos}
fly=$(command -v fly || command -v flyctl)

"$fly" sprites create -o "$org" "$sprite" || echo "using the Sprite that is already there"
"$fly" sprites exec -o "$org" -s "$sprite" -- /bin/bash -lc '
  set -e
  # The Noto fonts draw names in scripts the bundled fonts do not have.
  dpkg -s ffmpeg fonts-noto-core fonts-noto-cjk >/dev/null 2>&1 || { sudo apt-get update -qq; sudo apt-get install -y -qq --no-install-recommends ffmpeg fonts-noto-core fonts-noto-cjk; }
  umask 077
  [ -f ~/.env ] || printf "OWNER_KEY=%s\nSESSION_SECRET=%s\nPUSHOVER_USER_KEY=\n" "$(openssl rand -base64 18)" "$(openssl rand -hex 32)" > ~/.env
  # The app has to know the zone too, or it takes the morning run for one fired by hand.
  sed -i "/^SENDER_TZ=/d" ~/.env; echo "SENDER_TZ='"$zone"'" >> ~/.env
  chmod 600 ~/.env'
"$fly" sprites config update -o "$org" "$sprite" --url-auth public
"$fly" sprites automations create -o "$org" "$sprite" daily-cards \
  --cron '0 6 * * *' --timezone "$zone" --exec --after sleep_if_woken --timeout 5m \
  -- /bin/bash -lc 'cd ~/app && node dist/server/jobs/daily.js --scheduled'
"$fly" sprites network-policy set -o "$org" "$sprite" --file scripts/egress-policy.json --yes
