#!/bin/sh
# Runs tests/planner-test.html in headless Chrome and prints failures and a SUMMARY line.
DIR="$(cd "$(dirname "$0")" && pwd -W 2>/dev/null || pwd)"
PROFILE="$(mktemp -d)"
"/c/Program Files/Google/Chrome/Application/chrome.exe" --headless=new --disable-gpu --no-first-run \
  --allow-file-access-from-files --user-data-dir="$PROFILE" --virtual-time-budget=10000 --dump-dom "file:///$DIR/planner-test.html" 2>/dev/null |
  python -c "import sys,re,html; d=sys.stdin.buffer.read().decode('utf-8','replace'); m=re.search(r'<pre id=\"o\">(.*?)</pre>',d,re.S); sys.stdout.buffer.write((html.unescape(m.group(1)) if m else 'NO OUTPUT\n'+d[:500]).encode('utf-8'))"
echo
rm -rf "$PROFILE" 2>/dev/null
