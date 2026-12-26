#!/bin/bash
# Puts the SEREN order system on Cloudflare: double-click it on the Mac. Safe to run again; finished steps are skipped.
# You log in to Cloudflare in the browser and type the dashboard password here. Neither is shown, saved or sent anywhere else.
set -e
cd "$(dirname "$0")/.."
stop() { echo; echo "STOPPED: $1"; echo "Nothing is lost. Tell Claude what it says above, or run this file again."; exit 1; }
trap 'stop "a step did not finish"' ERR
W="npx --no-install wrangler"
NONE="00000000-0000-0000-0000-000000000000"
export WRANGLER_SEND_METRICS=false

echo "SEREN ordering: setup (about 5 minutes)"; echo
command -v node >/dev/null || stop "Node.js is not installed (get it from nodejs.org)"

echo "1 of 6  Getting the tools"
npm ci --no-audit --no-fund --loglevel=error

echo "2 of 6  Cloudflare login (your browser opens; making an account is free)"
if ! $W whoami 2>/dev/null | grep -q "Account ID"; then $W login; fi
$W whoami 2>/dev/null | grep -q "Account ID" || stop "not logged in to Cloudflare"

echo "3 of 6  Database"
if grep -q "$NONE" wrangler.toml; then
  find_db() { $W d1 list --json 2>/dev/null | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>{try{const x=JSON.parse(s.slice(s.indexOf("["))).find(d=>d.name==="seren-orders");process.stdout.write(x?x.uuid:"")}catch(e){}})'; }
  ID=$(find_db)
  if [ -z "$ID" ]; then $W d1 create seren-orders --location apac --update-config=false </dev/null; ID=$(find_db); fi
  [[ "$ID" =~ ^[0-9a-f-]{36}$ ]] || stop "the database was not made"
  node -e 'const f=require("fs");f.writeFileSync("wrangler.toml",f.readFileSync("wrangler.toml","utf8").replace(process.argv[1],process.argv[2]))' "$NONE" "$ID"
fi
CI=1 $W d1 migrations apply seren-orders --remote

echo "4 of 6  Menu prices and opening hours"
CI=1 $W d1 execute seren-orders --remote --yes --file seed-prices.sql >/dev/null
HAVE=$(CI=1 $W d1 execute seren-orders --remote --json --command "SELECT COUNT(*) AS n FROM settings WHERE key = 'store'" | node -e 'let s="";process.stdin.on("data",d=>s+=d).on("end",()=>process.stdout.write(String(JSON.parse(s.slice(s.indexOf("[")))[0].results[0].n)))')
if [ "$HAVE" = "0" ]; then
  ask() { local v; while true; do read -r -p "        $1 [$2]: " v; v=${v:-$2}; [[ "$v" =~ ^([01][0-9]|2[0-3]):[0-5][0-9]$ ]] && break; echo "        Please type it like $2" >&2; done; echo "$v"; }
  while true; do
    OPEN=$(ask "SEREN opens at (24-hour clock)" 11:00); CLOSE=$(ask "SEREN closes at" 22:00)
    [[ "$OPEN" < "$CLOSE" ]] && break; echo "        Closing time must be after opening time"
  done
  CI=1 $W d1 execute seren-orders --remote --yes --command "INSERT OR IGNORE INTO settings (key, value) VALUES ('store', '{\"acceptingOrders\":true,\"dineIn\":true,\"pickup\":true,\"delivery\":false,\"openTime\":\"$OPEN\",\"closeTime\":\"$CLOSE\"}')" >/dev/null
fi

echo "5 of 6  Going online (if it asks for a workers.dev name, type: seren)"
OUT=$(mktemp); node tools/export-catalog.mjs >/dev/null
WRANGLER_OUTPUT_FILE_PATH="$OUT" $W deploy
URL=$(grep -oE 'https://seren-orders\.[a-z0-9-]+\.workers\.dev' "$OUT" | head -1); rm -f "$OUT"
[ -n "$URL" ] || stop "no web address came back from Cloudflare"

echo "6 of 6  Dashboard password"
NAMES=$($W secret list 2>/dev/null || true)
if ! grep -q SESSION_SECRET <<<"$NAMES"; then openssl rand -hex 32 | $W secret put SESSION_SECRET >/dev/null; fi
if ! grep -q ADMIN_PASSWORD <<<"$NAMES"; then
  while true; do
    read -r -s -p "        Choose a password, 10 letters or more (it stays invisible): " P1; echo
    [ ${#P1} -ge 10 ] || { echo "        Too short"; continue; }
    read -r -s -p "        Type it once more: " P2; echo
    [ "$P1" = "$P2" ] && break; echo "        They are not the same"
  done
  printf '%s' "$P1" | $W secret put ADMIN_PASSWORD >/dev/null; unset P1 P2
fi

for i in $(seq 20); do curl -m 5 -sf "$URL/api/health" >/dev/null && break; sleep 3; done
curl -m 5 -sf "$URL/api/health" >/dev/null || stop "the address $URL does not answer yet"
echo "$URL" > .order-system-address
echo; echo "DONE. Order system: $URL"; echo "Your dashboard:   $URL/admin/"; echo "Now tell Claude: setup done"
