#!/bin/sh
# Render every building at each stage of being raised, burnt and ruined, and pack them for the page. Takes a few minutes.
# Needs g++, python3, Pillow and numpy.
set -eu
here=$(cd "$(dirname "$0")" && pwd); web=$here/../../web; raw=${1:-$here/../../build/buildings}; export SCALE=3
mkdir -p "$raw"; g++ -O3 -march=native -ffast-math -o "$raw/render" "$here/buildings.cpp"
{
  for n in town town1 town2 town4 barr range stable mill lumber mine chapel school monast castle wonder smith siege dock h0 h1 h2 h3 h4 h5 h6 lad0 lad1 lad2 gatex gatexo gatey gateyo tower wa0 wa1 wa2 wa3 wa4 wa5 wa6 wa7 wa8 wa9 wa10 wa11 wa12 wa13 wa14 wa15 wa16 wa17; do for c in b f; do for s in 0 1 2 3 4 5 6; do echo "$n $c $s"; done; done; done
  for s in 0 1 2 3 4; do echo "farm b $s"; done
  for s in 0 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15; do echo "flag b $s"; echo "flag f $s"; done
} | xargs -P "$(nproc)" -L 1 sh -c '"$0/render" "$1" "$2" "$3" "$0/$1.$2.$3.raw" "$SCALE"' "$raw"
python3 "$here/pack_buildings.py" "$raw" "$web"
python3 "$here/fire.py" "$web"
