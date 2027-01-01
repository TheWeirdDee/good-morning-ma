#!/bin/sh
# Gate check 3.10, run inside the Sprite: what can it reach?
try() { printf '%-46s ' "$1"; curl -sS -m 15 -o /dev/null -w '%{http_code} %{time_total}s\n' "$2" 2>&1; }
try geocoding 'https://geocoding-api.open-meteo.com/v1/search?name=Ibadan&count=1'
try forecast 'https://api.open-meteo.com/v1/forecast?latitude=7.38&longitude=3.91&current=temperature_2m'
try results 'https://www.thesportsdb.com/api/v1/json/123/eventslast.php?id=133604'
# This address exists only inside the Sprite, and it answers on http alone.
try gateway 'http://sprite.internal/v1/gateway/list' # NOSONAR
for host in example.com open-meteo.com api.deepgram.com api.pushover.net registry.npmjs.org github.com; do
  try "$host" "https://$host"
done
node -e 'fetch("https://api.open-meteo.com/v1/forecast?latitude=7.38&longitude=3.91&current=temperature_2m").then(r=>console.log("node fetch allowed host",r.status),e=>console.log("node fetch allowed host",e.cause?.code??e.message)); fetch("https://example.com").then(r=>console.log("node fetch example.com",r.status),e=>console.log("node fetch example.com",e.cause?.code??e.message))'
sprite-env network-policy set --file /dev/null 2>&1 | tail -2
