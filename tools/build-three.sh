#!/bin/sh
# Rebuilds vendor/three.js: three.js 0.180 plus OrbitControls and mergeGeometries, as one ES module.
set -e
here=$(cd "$(dirname "$0")" && pwd); tmp=$(mktemp -d)
cp "$here/three-lib.js" "$tmp/lib.js"
cd "$tmp" && npm init -y >/dev/null && npm i -s three@0.180.0 esbuild >/dev/null
npx esbuild lib.js --bundle --format=esm --minify --outfile="$here/../vendor/three.js"
cp node_modules/three/LICENSE "$here/../vendor/three.LICENSE"
