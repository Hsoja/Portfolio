#!/usr/bin/env bash
# Copies ONLY the public files into _site/ (what GitHub Pages serves).
# Docs, tests, scripts and CI config are never published.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site
mkdir -p _site
cp index.html 404.html robots.txt _headers .nojekyll _site/
# The previous editorial site (clasico.html, styles.css, main.js, fonts/) is kept in the repo but no longer published.
mkdir -p _site/pixel-room
cp pixel-room/index.html pixel-room/style.css pixel-room/app.js _site/pixel-room/
# Hosts that read _headers (Cloudflare Pages, Netlify) need the CSP of the page as a real header.
# index.html carries inline script/style protected by sha256 hashes, so the header is generated
# from the page's own <meta> CSP (plus frame-ancestors, which only works as a header).
python3 - <<'PY'
import re, pathlib
page = pathlib.Path("index.html").read_text(encoding="utf-8")
csp = re.search(r'http-equiv="Content-Security-Policy"\s+content="([^"]+)"', page).group(1) + "; frame-ancestors 'none'"
p = pathlib.Path("_site/_headers")
p.write_text(re.sub(r"(?m)^  Content-Security-Policy: .*$", lambda m: "  Content-Security-Policy: " + csp, p.read_text(encoding="utf-8")), encoding="utf-8")
PY
echo "OK: _site/ built with $(find _site -type f | wc -l) files."
