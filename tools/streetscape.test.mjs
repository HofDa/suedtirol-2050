import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from '../vendor/three.js';
import {streetLights, thinForest, treePosition} from '../js/streetscape.js';
import {SegIndex} from '../js/wutil.js';
import {makeForest} from '../js/nature.js';

test('lamp spacing survives resampling, overlapping ways, gaps and junctions', () => {
  const way = xs => ({car: true, w: 6, pts: xs.map(x => ({x, z: 0}))});
  const run = roads => streetLights(roads, (x, z) => Math.abs(x - 45) > 4 && z < 0, (x, z) => x + z, 90);
  const straight = way([0, 120]), pieces = way([0, 9, 13, 13, 27, 38, 62, 117, 120]);
  const lamps = run([straight]);
  assert.deepEqual(run([pieces, way([120, 0])]), lamps);
  assert.deepEqual(lamps.map(l => l.x), [13, 77, 109]);
  for (const l of lamps) {
    assert.equal(l.y, l.x + l.z);
    assert.ok(l.z < -3 && l.dz === 1 && l.dx === 0);
  }
  assert.deepEqual(run([{...pieces, bridge: true}, {...straight, car: false}, {...straight, c: 'motorway'}]), []);
  assert.equal(streetLights([straight], () => true, () => 0, 1).length, 1);
});

test('road clearance accounts for the wider road even when a path is closer', () => {
  const index = new SegIndex();
  index.add({x: -50, z: 0}, {x: 50, z: 0}, {w: 8});
  index.add({x: 0, z: -50}, {x: 0, z: 50}, {w: 1.6});
  const pin = Object.freeze({x: 2, z: 3});
  assert.equal(index.nearest(2, 3).d, 2);
  assert.equal(index.nearest(2, 3, true).d, -1);
  const free = (x, z) => index.nearest(x, z, true).d >= 1.65;
  const trunk = treePosition(pin, free);
  assert.ok(free(trunk.x, trunk.z));
  assert.ok(Math.hypot(trunk.x - pin.x, trunk.z - pin.z) <= 3.01);
  assert.deepEqual(treePosition(trunk, free), trunk);
  assert.equal(treePosition(pin, () => false), null);
});

test('landmark crowns and branches share one transform and stay finite through level changes', () => {
  const profiles = new Set();
  for (const species of ['lime', 'oak', 'cedar', 'araucaria', 'sequoia', 'cypress', 'spruce']) {
    const kind = ['lime', 'oak'].includes(species) ? 'big' : 'pine';
    const tree = {kind, species, grand: true, x: -3, z: 5, s: 1.75};
    const forest = makeForest([tree], () => 2, 'summer');
    const visible = () => forest.children.filter(m => m.visible);
    for (const z of [40, 130, 450, 15]) {
      forest.userData.update(new THREE.Vector3(0, 3, z), .6);
      if (z === 450) { assert.equal(visible().length, 1); continue; }
      assert.equal(visible().length, 2);
      const trunk = visible().find(m => !m.instanceColor);
      const crown = visible().find(m => m.instanceColor);
      profiles.add(crown.geometry);
      assert.deepEqual(crown.instanceMatrix.array, trunk.instanceMatrix.array);
      for (const m of [crown, trunk]) {
        for (const a of Object.values(m.geometry.attributes)) assert.ok(a.array.every(Number.isFinite));
        m.geometry.computeBoundingBox();
      }
      assert.ok(trunk.geometry.boundingBox.min.y < 0);
      assert.ok(trunk.geometry.boundingBox.max.y > crown.geometry.boundingBox.min.y);
    }
  }
  assert.equal(profiles.size, 7);
});

test('ordinary trees simplify their trunks at distance and regain branches up close', () => {
  for (const kind of ['pine', 'leaf', 'big', 'fruit', 'willow']) {
    const forest = makeForest([{kind, x: 0, z: 0}], () => 0, 'winter');
    const trunk = z => {
      forest.userData.update(new THREE.Vector3(0, 3, z), .6);
      return forest.children.find(m => m.visible && !m.instanceColor).geometry;
    };
    const close = trunk(5), middle = trunk(150);
    assert.ok(close.attributes.position.count > middle.attributes.position.count);
    assert.ok(close.attributes.position.array.every(Number.isFinite));
    assert.equal(trunk(5), close);
  }
});

test('a forest over budget stays complete near the start and thins evenly further out', () => {
  const woods = [];
  for (let z = -1500; z <= 1500; z += 25) for (let x = -1500; x <= 1500; x += 25) woods.push({x, z, s: 1});
  assert.equal(thinForest(woods, woods.length), woods);
  const kept = thinForest(woods, 6000), near = t => Math.hypot(t.x, t.z) < 800;
  assert.ok(kept.length <= 6000 && kept.length > 5990);
  assert.equal(kept.filter(near).length, woods.filter(near).length);
  const outside = kept.filter(t => !near(t)), north = outside.filter(t => t.z < 0).length;
  assert.ok(Math.abs(north / outside.length - .5) < .03, 'north and south alike');
  assert.ok(outside.every(t => t.s > 1 && t.s <= 1.4));
  assert.ok(thinForest(woods, 500).length <= 500);
  assert.deepEqual(thinForest(woods, 0), []);
});
