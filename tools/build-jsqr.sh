#!/bin/sh
# Rebuilds vendor/jsqr.js: jsQR 1.4.0 as one ES module. Only loaded where the browser cannot read QR codes itself.
set -e
here=$(cd "$(dirname "$0")" && pwd); tmp=$(mktemp -d)
cd "$tmp" && npm init -y >/dev/null && npm i -s jsqr@1.4.0 esbuild >/dev/null
# version 23 has a typo in jsQR 1.4.0: ISO/IEC 18004 puts the alignment patterns at 6, 30, 54, 78, 102
grep -q '\[6, 30, 54, 74, 102\]' node_modules/jsqr/dist/jsQR.js
sed -i 's/\[6, 30, 54, 74, 102\]/[6, 30, 54, 78, 102]/' node_modules/jsqr/dist/jsQR.js
echo 'import jsQR from "jsqr"; export default jsQR;' > lib.js
npx esbuild lib.js --bundle --format=esm --minify --outfile="$here/../vendor/jsqr.js"
cp node_modules/jsqr/LICENSE "$here/../vendor/jsqr.LICENSE"
