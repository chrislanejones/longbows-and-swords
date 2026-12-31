#!/bin/sh
# Grow and render every tree, three of each kind, three stumps, and every tree felled, and pack them for the page. Takes under a minute.
# Needs g++, python3 and Pillow.
set -eu
here=$(cd "$(dirname "$0")" && pwd); web=$here/../../web; raw=${1:-$here/../../build/trees}; export SCALE=3
mkdir -p "$raw"; g++ -O3 -march=native -ffast-math -o "$raw/render" "$here/trees.cpp"
{ for k in 0 1 2 3 4 5 6 7 8 9 10 11 12 13; do for i in 0 1 2; do echo "$k $i"; done; done; for k in 0 1 2; do echo "stump$k 0"; done; for k in 0 1 2 3 4 5 6 7 8 9 10 11 12 13; do for i in 0 1 2 3 4 5; do echo "log$k $i"; done; done; } | xargs -P "$(nproc)" -L 1 sh -c '"$0/render" "$1" "$2" "$0/$1.$2.raw" "$SCALE"' "$raw"
python3 "$here/pack_trees.py" "$raw" "$web"
