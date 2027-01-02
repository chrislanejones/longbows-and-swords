#!/bin/sh
# Render the villagers, soldiers, siege machines, ships, deer, dog, hens and wild animals, the goat with its mill, and pack them for the page. Takes about 20 minutes on 4 cores.
# Needs g++, python3 and Pillow. pack.py leaves alone any sheet whose .raw files are missing, so one animation can be redone by itself.
set -eu
here=$(cd "$(dirname "$0")" && pwd); web=$here/../../web; raw=${1:-$here/../../build/figures}; export SCALE=3.5
mkdir -p "$raw"; g++ -O3 -march=native -ffast-math -o "$raw/render" "$here/render.cpp"
{
  for s in s2b s3b s4b s5b s7b s8b s9b s24b s25b s26b s2f s3f s4f s5f s7f s8f s9f s24f s25f s26f s37b s38b s39b s37f s38f s39f s42b s43b s44b s42f s43f s44f s46b s47b s48b s46f s47f s48f s49b s49f; do echo "$s p"; for a in 0 1 14 17; do echo "$s $a"; done; done
  for v in v0b v1b v2b v3b v4b v5b v4f v5f v6f v7f; do echo "$v p"; for a in 0 1 2 3 4 5 6 7 8 9 10 11 12 13 15 16 17 18; do echo "$v $a"; done; done
  for n in stag doe; do for a in 0 1 2 3; do echo "$n $a"; done; done; for n in dog hen gator duck boar fox hare goat; do for a in 0 1 2; do echo "$n $a"; done; done; echo "goatmill 0"; for n in wreck crabs lobsters mussels; do echo "$n 0"; done; echo "balloonb 0"; echo "balloonf 0"
} | xargs -P "$(nproc)" -L 1 sh -c 'd=$0; case $1 in s3[789]*|s4[23489]*) big=4; SCALE=2.5;; *) big=10;; esac; if [ "$2" = p ]; then "$d/render" "$1" "$d/$1.p.raw" $big 0 0 1; else case $1 in balloon*) SCALE=2.5;; esac; "$d/render" "$1" "$d/$1.$2.raw" "$SCALE" "$2"; fi' "$raw"
python3 "$here/pack.py" "$raw" "$web"
