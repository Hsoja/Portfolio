#!/usr/bin/env bash
# Copies ONLY the public files into _site/ (what GitHub Pages serves).
# Docs, tests, scripts and CI config are never published.
set -euo pipefail
cd "$(dirname "$0")/.."
rm -rf _site
mkdir -p _site
cp index.html robots.txt _headers .nojekyll _site/
# The previous editorial site (clasico.html, styles.css, main.js, fonts/) is kept in the repo but no longer published.
mkdir -p _site/pixel-room
cp pixel-room/index.html pixel-room/style.css pixel-room/app.js _site/pixel-room/
echo "OK: _site/ built with $(find _site -type f | wc -l) files."
