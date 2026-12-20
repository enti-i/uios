#!/usr/bin/env bash
# Run from a checkout. Only the built-in wallpapers are replaced.
set -euo pipefail
cd "$(dirname "$0")/.."
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
compiler=${CXX:-g++}
image=magick
if ! command -v "$image" >/dev/null; then image=convert; fi
"$compiler" -std=c++17 -O3 tools/wallpapers.cpp -o "$tmp/walls"
for scene in Flow Aurora Ember; do
  "$tmp/walls" "$scene" 7680 | "$image" ppm:- -resize 3840x2160 -sampling-factor 4:4:4 -quality 96 "$tmp/$scene.jpg"
done
install -m644 "$tmp"/{Flow,Aurora,Ember}.jpg web/
install -m644 "$tmp/Flow.jpg" login/
python3 tools/preview.py
