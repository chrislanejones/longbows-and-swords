#!/bin/sh
# Build and render the land: ground, rocks, gold, cliffs, bushes, small plants and birds, and pack them for the page.
# Takes about three minutes on 4 cores. Needs g++, python3 and Pillow. Pass a work folder, and "things" to skip the ground.
set -eu
here=$(cd "$(dirname "$0")" && pwd); web=$here/../../web; raw=${1:-$here/../../build/land}; export SCALE=3
mkdir -p "$raw"; g++ -O3 -march=native -ffast-math -w -o "$raw/render" "$here/land.cpp"
{ [ "${2:-}" = things ] || for k in 0 1 2 3 4 5 6 7; do echo "ground$k 0 2"; done
  for i in 0 1 2; do echo "bush $i 3"; echo "gold $i 3"; echo "stone $i 3"; echo "rock $i 3"; echo "fern $i 3"; echo "reed $i 3"; done
  for i in 0 1 2 3; do echo "tuft $i 3"; echo "flower $i 3"; done; for i in 0 1 2 3 4 5; do echo "crag $i 3"; done
  for k in 0 1 2 3; do for i in $(seq 0 63); do echo "bird$k $i 3"; done; done; } | xargs -P "$(nproc)" -L 1 sh -c '"$0/render" "$1" "$2" "$0/$1.$2.raw" "$3"' "$raw"
python3 "$here/pack_land.py" "$raw" "$web"
