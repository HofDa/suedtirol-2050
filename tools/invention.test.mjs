import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {buildInvention, motionPose} from '../js/invention.js';
import {checkPlan} from '../js/plan.js';
import {packWorld, readWorld} from '../js/teilen.js';

const bundle = JSON.parse(await readFile(new URL('../demo/meran-welt.json', import.meta.url)));
const flower = bundle.plan.places.find(p => p.id === 'p2');
const part = flower.parts[0];

test('the Meran invention retains its design, anchor and speakers through sharing', async () => {
  const saved = await readWorld(await packWorld(bundle));
  const {plan, errors} = checkPlan(saved.plan);
  assert.deepEqual(errors, []);
  assert.deepEqual(plan.places.find(p => p.id === flower.id), checkPlan(bundle.plan).plan.places.find(p => p.id === flower.id));
  assert.deepEqual(plan.places.find(p => p.id === flower.id).motions, flower.motions);
  const {kit, radius} = buildInvention(flower.parts, 1, flower.motions);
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

const moving = (motions, changes = {}) => ({...part, form: 'box', geometry: [1,1,1], center: [0,1,3], rotation: [0,0,0], moves: motions.map(m => m.id), repeat: 1, ...changes});
const spin = {id: 'a', kind: 'turn', when: 'always', pivot: [0,0,0], axis: [0,1,0], amount: 360, seconds: 10};
const noon = {weather: 'sunny', day: 1, sun: {x: 1, y: 1, z: 0}, near: false, calm: false};

test('petals open when it rains and close again', () => {
  const fold = flower.motions.findIndex(m => m.id === 'petals'), pose = motionPose(flower.motions, 1);
  const angle = () => pose.uniforms.uMoveAxis.value[fold].w * 180 / Math.PI;
  assert.equal(pose.step(.1, noon), false);
  assert.equal(angle(), 0);
  for (let i = 0; i < 35; i++) pose.step(.1, {...noon, weather: 'rain'});
  assert.ok(Math.abs(angle() - 15) < .5, 'half open after half the time');
  const before = angle(); pose.step(0, noon); assert.equal(angle(), before, 'a still picture does not move it');
  for (let i = 0; i < 120; i++) pose.step(.1, {...noon, weather: 'rain'}); // the water in the basin rises for 14 seconds
  assert.ok(Math.abs(angle() - 30) < 1e-6);
  assert.equal(pose.step(.1, {...noon, weather: 'rain'}), false, 'at rest again');
  for (let i = 0; i < 80; i++) pose.step(.1, noon);
  assert.ok(Math.abs(angle()) < 1e-6);
  const {radius, top} = buildInvention(flower.parts, 1, flower.motions), shut = buildInvention(flower.parts.map(q => ({...q, moves: []})), 1);
  assert.ok(radius > 8 && radius > shut.radius && top >= shut.top, 'the open flower has its space');
});

test('continuous motions, the sun and people nearby', () => {
  const at = (m, secs, sky = {}) => { const pose = motionPose([m], 2, .5); for (let i = 0; i < secs * 10; i++) pose.step(.1, {...noon, ...sky}); return pose.uniforms.uMoveAxis.value[0].w; };
  assert.ok(Math.abs(at(spin, 2.5) - Math.PI / 2) < 1e-6);
  assert.ok(Math.abs(at({...spin, kind: 'float', amount: 1, seconds: 4}, 1) - 2) < 1e-6, 'metres grow with the place');
  assert.ok(Math.abs(at({...spin, kind: 'swing', amount: 10, seconds: 4}, 3) + Math.PI / 18) < 1e-6);
  assert.ok(Math.abs(at({...spin, kind: 'follow_sun'}, 9) - (Math.PI / 2 - .5)) < 1e-6, 'its front faces the sun');
  assert.equal(at({...spin, when: 'night'}, 5), 0);
  assert.equal(at({...spin, kind: 'slide', amount: 3, seconds: 1, when: 'near'}, 5), 0);
  assert.equal(at({...spin, kind: 'slide', amount: 3, seconds: 1, when: 'near'}, 5, {near: true}), 6);
  // reduced motion: nothing keeps moving, a state changes at once
  assert.equal(at(spin, 5, {calm: true}), 0);
  assert.equal(at({...spin, kind: 'fold', when: 'rain', amount: 90}, .1, {calm: true, weather: 'rain'}), Math.PI / 2);
});

test('moving parts reserve their space and carry their motions into the mesh', () => {
  const round = buildInvention([moving([spin], {center: [3,1,0]})], 1, [{...spin, pivot: [3,1,0]}]);
  assert.ok(Math.abs(round.radius - Math.hypot(3 + Math.SQRT1_2 * Math.cos(Math.PI / 4) + (Math.SQRT1_2 - .5), .5)) < .25 && round.radius > Math.hypot(3.5, .5));
  const lift = {...spin, id: 'b', kind: 'slide', when: 'night', amount: 5};
  const {move, top, kit} = buildInvention([moving([spin, lift], {repeat: 2}), {...moving([]), moves: []}], 1, [spin, lift]);
  assert.equal(top, 6.5);
  assert.equal(move.length, kit.pos.length);
  assert.deepEqual([...move.slice(0, 3)], [1, 2, 0]);
  assert.deepEqual([...move.slice(36 * 3, 36 * 3 + 3)], [1, 2, Math.fround(Math.PI)]);
  assert.deepEqual([...move.slice(-3)], [0, 0, 0]);
  assert.equal(buildInvention([part], 1).move, null);
});

test('plans without motions stay valid, impossible motions are refused', () => {
  const check = (motions, moves = []) => checkPlan({...bundle.plan, places: [{...flower, parts: [{...part, moves}], motions}]});
  const {motions, ...before} = flower, old = checkPlan({...bundle.plan, places: [{...before, parts: flower.parts.map(({moves, ...q}) => q)}]});
  assert.deepEqual([old.errors, old.plan.places[0].motions, old.plan.places[0].parts[0].moves], [[], [], []]);
  assert.ok(check([spin], ['a']).plan);
  for (const [list, moves] of [[[spin], ['b']], [[spin, spin], ['a']], [[spin], ['a','a','a']], [Array.from({length: 9}, (_, i) => ({...spin, id: 'm' + i})), []],
    [[{...spin, axis: [0,0,0]}], []], [[{...spin, seconds: 0}], []], [[{...spin, amount: 361}], []], [[{...spin, kind: 'slide', amount: 41}], []], [[{...spin, kind: 'explode'}], []], [[{...spin, script: 'x'}], []]]) {
    assert.equal(check(list, moves).plan, null, JSON.stringify(list).slice(0, 90));
  }
});
