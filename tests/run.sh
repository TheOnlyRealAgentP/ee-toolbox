#!/bin/sh
# Usage: sh tests/run.sh "tools-a.js,tools-b.js" [checks-file.js] [v]
#   arg 1: tool files under js/ (comma separated)
#   arg 2: optional checks file under tests/
#   arg 3: pass "v" to print every output value
# Needs Chrome. Prints errors, warnings, failed checks, and a SUMMARY line.
DIR="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
PROFILE="$(mktemp -d)"
URL="file:///$DIR/smoke.html?f=$1"
[ -n "$2" ] && URL="$URL&c=$2"
[ -n "$3" ] && URL="$URL&v=1"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --no-first-run \
  --allow-file-access-from-files --user-data-dir="$PROFILE" --virtual-time-budget=20000 --dump-dom "$URL" 2>/dev/null |
  python -c "import sys,re,html; d=sys.stdin.buffer.read().decode('utf-8','replace'); m=re.search(r'<pre id=\"o\">(.*?)</pre>',d,re.S); sys.stdout.buffer.write((html.unescape(m.group(1)) if m else 'NO OUTPUT\n'+d[:500]).encode('utf-8'))"
echo
rm -rf "$PROFILE" 2>/dev/null
