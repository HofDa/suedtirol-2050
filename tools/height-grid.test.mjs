import {test} from 'node:test';
import assert from 'node:assert/strict';
import {encodeTerrain, decodeTerrain} from '../js/height-grid.js';
import {DEMOS} from '../js/orte.js';
import {SITE_HALF} from '../js/geo.js';
import {readFile} from 'node:fs/promises';

const core = {w: 3, h: 2, E0: 681000, N1: 5139000, res: 3400/399,
  data: Float32Array.of(328.66, 329.1, 0, 0.01, NaN, 3682.98)};
const wide = {w: 1, h: 3, E0: 673600, N1: 5146400, res: 55,
  data: Float32Array.of(NaN, -15.75, NaN)};

test('both grids round trip exactly, including missing pixels and fractional resolution', () => {
  const packed = encodeTerrain([core, wide]);
  assert.deepEqual(decodeTerrain(packed.buffer), {core, wide});
  assert.throws(() => decodeTerrain(packed.slice(0, -1).buffer));
  assert.throws(() => decodeTerrain(new ArrayBuffer(16)));
});

test('reject higher precision rather than silently dropping it', () => {
  assert.throws(() => encodeTerrain([core, {...wide, data: Float32Array.of(.005, 1, 2)}]));
});

test('preserve isolated sub-centimetre values in both grids without changing ordinary files', () => {
  const options = {allowFloat32: true};
  assert.deepEqual(encodeTerrain([core, wide], options), encodeTerrain([core, wide]));
  const a = {...core, data: core.data.slice()}, b = {...wide, data: wide.data.slice()};
  a.data[0] = 1945.17724609375;
  b.data[2] = 2746.8994140625;
  const packed = encodeTerrain([a, b], options);
  assert.equal(packed.length, encodeTerrain([core, wide]).length + 20);
  assert.deepEqual(decodeTerrain(packed.buffer), {core: a, wide: b});
  assert.throws(() => decodeTerrain(packed.slice(0, -8).buffer));
  new DataView(packed.buffer).setUint32(packed.length - 8, a.data.length + b.data.length);
  assert.throws(() => decodeTerrain(packed.buffer));
});

test('every server terrain preset matches its site snapshot', async () => {
  for (const demo of Object.values(DEMOS)) {
    const site = JSON.parse(await readFile(new URL('../' + demo.siteUrl, import.meta.url)));
    assert.deepEqual([site.E, site.N, site.half], [demo.E, demo.N, SITE_HALF], demo.id);
  }
});
