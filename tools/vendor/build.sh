#!/bin/sh
# A fresh install keeps the QR correction out of the developer's dependencies.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
vendor="$here/../../vendor"
case ${1:-} in
  three|jsqr) names=$1 ;;
  --check) names="three jsqr" ;;
  *) echo "Usage: $0 three|jsqr|--check" >&2; exit 2 ;;
esac
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
trap 'exit 1' HUP INT TERM
cp "$here/package.json" "$here/package-lock.json" "$tmp/"
(
  cd "$tmp"
  npm ci --ignore-scripts --include=optional --no-fund --no-audit
  for name in $names; do
    case $name in
      three) cp "$here/../three-lib.js" lib.js ;;
      jsqr)
        # ISO/IEC 18004 QR version 23 uses 78 as its fourth alignment position.
        file=node_modules/jsqr/dist/jsQR.js
        grep -q '\[6, 30, 54, 74, 102\]' "$file"
        sed 's/\[6, 30, 54, 74, 102\]/[6, 30, 54, 78, 102]/' "$file" > corrected.js
        mv corrected.js "$file"
        echo 'import jsQR from "jsqr"; export default jsQR;' > lib.js
        ;;
    esac
    ./node_modules/.bin/esbuild lib.js --bundle --format=esm --minify --outfile="$name.js"
    cp "node_modules/$name/LICENSE" "$name.LICENSE"
    for file in "$name.js" "$name.LICENSE"; do
      if [ "$1" = --check ]; then
        cmp "$file" "$vendor/$file" || {
          echo "Rebuild with tools/build-$name.sh and review the resulting changes." >&2
          exit 1
        }
      else
        cp "$file" "$vendor/$file"
      fi
    done
  done
)
