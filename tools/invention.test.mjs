import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildInvention} from '../js/invention.js';
import {checkPlan} from '../js/plan.js';
import {packWorld, readWorld} from '../js/teilen.js';

const bundle = JSON.parse(await readFile(new URL('../demo/meran-welt.json', import.meta.url)));
const flower = bundle.plan.places.find(p => p.id === 'p2');
const part = flower.parts[0];

test('the Meran invention retains its design, anchor and speakers through sharing', async () => {
  const saved = await readWorld(await packWorld(bundle));
  const {plan, errors} = checkPlan(saved.plan);
  assert.deepEqual(errors, []);
  assert.deepEqual(plan.places.find(p => p.id === flower.id), flower);
  const {kit, radius} = buildInvention(flower.parts, 1);
  assert.ok(radius > 8 && radius < 9 && kit.maxY > 10);
  assert.ok(kit.geometry().attributes.position.array.every(Number.isFinite));
});

test('rotated and repeated pieces reserve their actual footprint at place scale', () => {
  const {kit, radius} = buildInvention([{...part, form:'box', center:[0,1,3], geometry:[4,2,1], rotation:[0,90,0], repeat:4}], 2);
  assert.ok(Math.abs(radius - Math.sqrt(101)) < .001);
  assert.equal(kit.maxY, 4);
  const points = kit.geometry().attributes.position;
  assert.equal(points.count, 4 * 36);
  for (const axis of ['getX','getZ']) {
    const coords = Array.from({length:points.count}, (_,i) => points[axis](i));
    assert.deepEqual([Math.min(...coords),Math.max(...coords)], [-10,10]);
  }
});

test('every primitive renders and freeform triangles have two sides', () => {
  for (const form of ['box','cylinder','cone','ellipsoid','dome','ring','arch','facets']) {
    const geometry = form === 'facets' ? [0,0,0, 1,0,0, 0,1,1] : [1,2,3];
    const {kit} = buildInvention([{...part,form,geometry}],1);
    const mesh = kit.geometry();
    assert.ok(mesh.attributes.position.array.every(Number.isFinite), form);
    if (form === 'facets') assert.equal(mesh.attributes.position.count, 6);
  }
});

test('reject invalid designs, excessive copies and non-design places with parts', () => {
  const check = changes => checkPlan({...bundle.plan, places:[{...flower,...changes}]});
  for (const changes of [{center:[1,2]}, {rotation:[0,0,361]}, {geometry:[1,-1,1]}, {geometry:[Infinity,1,1]},
    {form:'facets', geometry:[1,2,3]}, {color:'red'}, {repeat:25}, {form:'code'}, {url:'x'}]) {
    assert.equal(check({parts:[{...part,...changes}]}).plan, null);
  }
  assert.equal(check({type:'park'}).plan, null);
  assert.equal(check({parts:Array(65).fill(part)}).plan, null);
  assert.equal(check({count:6,parts:Array(10).fill({...part,repeat:24})}).plan, null);
  assert.ok(check({parts:[]}).plan);
});
