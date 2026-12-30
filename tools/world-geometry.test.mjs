import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.js';
import {Kit, windowGeometry} from '../js/kit.js';
import {buildingTile, faceUp, terrainTiles} from '../js/world-real.js';
import {F32, I32, makeRingScanner, tiles} from '../js/wutil.js';

test('cell-centre rasterization clips spans, preserves holes and clears reused rows', () => {
  const scan = makeRingScanner(5, 5, 2);
  const spans = rings => {
    const result = [];
    scan(rings, (start, end) => result.push([start, end]));
    return result;
  };
  const border = [-8, -4, 8, -4, 8, 4, -8, 4];
  const hole = [-1, -3, 1, -3, 1, 3, -1, 3];
  assert.deepEqual(spans([border, hole]), [[0, 4], [5, 6], [8, 9], [10, 11], [13, 14], [15, 16], [18, 19]]);
  assert.deepEqual(spans([[0, -4, 4, 0, 0, 4, -4, 0]]), [[2, 2], [6, 8], [10, 14], [16, 18]]);
  assert.deepEqual(spans([[7, 7, 9, 7, 8, 8]]), []);
});

test('indexed ribbons match flat triangles across tile boundaries and outside the lookup grid', () => {
  const pos = new F32(8), col = new F32(8), index = new I32(8);
  pos.push(-1, 1, 2, 1, 3, 4, -2, 1, 5, 3, 5, 5, 8100, 3, 0);
  for (let i = 0; i < pos.length; i++) col.push(i / 16);
  index.p6(0, 1, 2, 1, 3, 2);
  index.push(4, 3, 1);
  const expand = a => Array.from(index.a.subarray(0, index.length)).flatMap(i => Array.from(a.a.subarray(3 * i, 3 * i + 3)));
  const tri = [7, 11, 42];
  assert.deepEqual(tiles({pos, col, index, tri}, 400), tiles({pos: expand(pos), col: expand(col), tri}, 400));
});

test('terrain bands reuse indices and preserve every cell diagonal, including partial edges', () => {
  const n = 6, pos = new Float32Array(n * n * 3);
  for (let i = 0; i < n * n; i++) pos.set([i % n, i, Math.floor(i / n)], i * 3);
  const parts = terrainTiles(pos, new Uint8Array(pos.length), new Int8Array(pos.length), n, 2);
  assert.equal(parts.length, 9);
  assert.equal(parts[0].index, parts[3].index);
  assert.equal(parts[0].attributes.position, parts[1].attributes.position);
  const seen = new Set();
  for (const g of parts) {
    assert.ok(g.index.array instanceof Uint16Array);
    const ids = Array.from(g.index.array, i => g.attributes.position.getY(i));
    for (let k = 0; k < ids.length; k += 6) {
      const a = ids[k];
      assert.ok(a % n < n - 1 && a < n * (n - 1) && !seen.has(a));
      assert.deepEqual(ids.slice(k, k + 6), [a, a + n + 1, a + 1, a, a + n, a + n + 1]);
      seen.add(a);
    }
  }
  assert.equal(seen.size, (n - 1) ** 2);
});

test('indexed walls retain both windings, colour seams, sharp edges and picking order', () => {
  const a = [0, 0, 0], b = [1, 0, 0], c = [1, 1, 0], d = [0, 1, 0], e = [0, 0, 1];
  const pos = Float32Array.from([a,b,c, a,c,d, a,c,b, a,d,c, a,b,c, a,c,d, a,d,e].flat());
  const col = new Float32Array(pos.length).fill(.5);
  col[5 * 9] = .25;
  const g = buildingTile(pos.slice(), col.slice());
  assert.equal(g.attributes.position.count, 17);
  const flat = g.toNonIndexed();
  assert.deepEqual(flat.attributes.position.array, pos);
  assert.deepEqual(flat.attributes.color.array, col);
  assert.equal(flat.attributes.normal.getZ(0), 1);
  assert.equal(flat.attributes.normal.getZ(6), -1);
  assert.equal(flat.attributes.normal.getX(18), 1);
  const ray = new THREE.Raycaster(new THREE.Vector3(.2, .8, 1), new THREE.Vector3(0, 0, -1));
  assert.equal(ray.intersectObject(new THREE.Mesh(g, new THREE.MeshBasicMaterial()))[0].faceIndex, 1);
});

test('four corners per window preserve shader order and use wide indices for large tiles', () => {
  const kit = new Kit();
  kit.win1(2, 4, 5, 6, 7, 0, true, false);
  assert.deepEqual(kit.win, [4,8,7, 4,4,7, 6,8,7, 6,4,7]);
  const g = windowGeometry(Float32Array.from(kit.win));
  assert.deepEqual([...g.index.array], [0, 1, 2, 1, 3, 2]);
  assert.equal(g.attributes.normal.getZ(3), 1);
  const many = windowGeometry(new Float32Array(16385 * 12));
  assert.ok(many.index.array instanceof Uint32Array);
  assert.equal(many.index.array.at(-2), 65539);
});

test('streams and rivers drawn as ribbons face up, otherwise the water is invisible', () => {
  // left and right bank of a stream flowing east, in the corner order the ribbons use
  const o = faceUp({v: [0, 0, -1, 0, 0, 1, 5, 0, -1, 5, 0, 1], ii: [0, 2, 1, 1, 2, 3]});
  assert.equal(o.length, 18);
  for (let t = 0; t < o.length; t += 9) {
    const [a, b, c] = [0, 3, 6].map(k => new THREE.Vector3(...o.slice(t + k, t + k + 3)));
    assert.ok(b.sub(a).cross(c.sub(a)).y > 0);
  }
});
