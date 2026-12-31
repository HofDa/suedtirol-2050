import {test} from 'node:test';
import assert from 'node:assert/strict';
import {linesFor, postcardLink, postcardFov, photoWidth, photoHeight} from '../js/postkarte.js';
import {qrMatrix} from '../js/qr.js';

test('postcard QR codes contain only a public world address', () => {
  const base = 'https://example.org/2050/welt.html?k=secret&lokal=1#plan=private';
  const world = postcardLink({klasse:'abcd1234'}, base);
  assert.equal(world, 'https://example.org/2050/welt.html?klasse=abcd1234');
  assert.ok(qrMatrix(world));
  assert.equal(postcardLink({demo:'meran'}, base), 'https://example.org/2050/welt.html?ort=meran&zukunft=1');
  for (const draft of [{}, {klasse:'../abc'}, {klasse:'abcd', edited:true}, {demo:'meran', edited:true}]) {
    assert.equal(postcardLink(draft, base), '');
  }
});

test('postcard messages preserve paragraphs and wrap long words', () => {
  assert.deepEqual(linesFor('Hallo ihr\n\nSchulgarten', s => s.length <= 6), ['Hallo','ihr','','Schulg','arten']);
});

test('print camera preserves the centred crop on portrait and wide screens', () => {
  const tangent = fov => Math.tan(fov * Math.PI / 360);
  for (const aspect of [375 / 760, 1280 / 860, 21 / 9]) {
    const fov = aspect < 1 ? 62 : 50;
    const projected = tangent(postcardFov(fov, aspect));
    const expected = Math.min(tangent(fov), tangent(fov) * aspect * photoHeight / photoWidth);
    assert.ok(Math.abs(projected - expected) < 1e-10);
  }
});
