#!/bin/sh
# sh tools/pack.sh out.zip   builds the game and zips what a player needs
set -e
OUT=$(realpath "$1"); cd "$(dirname "$0")/.."; node build.mjs
T=$(mktemp -d); mkdir "$T/momos-town"
cp index.html sw.js manifest.webmanifest icon-192.png icon-512.png dist-files/* "$T/momos-town/"
rm -f "$OUT"; (cd "$T" && zip -qrX "$OUT" momos-town); rm -r "$T"; echo "$OUT"
