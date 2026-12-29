#!/bin/sh
# Compile the Blood sim to WebAssembly and stage it for the page. Needs blood 0.0.26, clang and wasm-ld.
set -eu
cd "$(dirname "$0")/.."
blood=${BLOOD:-blood}
mkdir -p build
(cd sim && "$blood" check && "$blood" build realm --target wasm32-unknown-unknown --emit cdylib --release --opt 2 -o ../build/realm.wasm)
# Inlined as base64 so the page also opens straight from disk, with no server.
{ printf 'window.REALM_WASM="'; base64 -w0 build/realm.wasm 2>/dev/null || base64 -i build/realm.wasm | tr -d '\n'; printf '";\n'; } > web/realm.js
wc -c build/realm.wasm web/realm.js
