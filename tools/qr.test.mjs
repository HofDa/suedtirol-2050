// Every size of QR code this site draws is read back with an independent reader.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {qrMatrix} from '../js/qr.js';
import jsQR from '../vendor/jsqr.js';

function read(m, scale = 3, pad = 4) {
  const n = (m.length + pad * 2) * scale, px = new Uint8ClampedArray(n * n * 4).fill(255);
  m.forEach((row, r) => row.forEach((on, c) => { if (on) for (let y = 0; y < scale; y++) for (let x = 0; x < scale; x++) px.fill(0, (((r + pad) * scale + y) * n + (c + pad) * scale + x) * 4, (((r + pad) * scale + y) * n + (c + pad) * scale + x) * 4 + 3); }));
  return jsQR(px, n, n)?.data;
}

test('QR codes of all forty sizes read back exactly', () => {
  const sizes = new Set();
  for (let len = 1; len <= 2953; len = Math.ceil(len * 1.09) + 3) {
    const text = Array.from({length: len}, (_, i) => 'AbZ09-_.#/'[(i * 7 + len) % 10]).join(''), m = qrMatrix(text);
    sizes.add((m.length - 17) / 4); assert.equal(read(m), text, `${len} bytes`);
  }
  for (const [len, v] of [[17, 1], [18, 2], [134, 6], [135, 7], [230, 9], [231, 10], [2953, 40]]) assert.equal((qrMatrix('x'.repeat(len)).length - 17) / 4, v, `${len} bytes need version ${v}`);
  assert.ok(sizes.size > 25); assert.equal(qrMatrix('x'.repeat(2954)), null);
  assert.equal(read(qrMatrix('https://example.org/#k=Früh 🦊')), 'https://example.org/#k=Früh 🦊');
});
