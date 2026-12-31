// Plan data only: no scripts or external model URLs. Unit solids are shared
// across designs. The kit bakes every transformed part into one place mesh.
import * as THREE from '../vendor/three.js';
import {Kit, KIND} from './kit.js';

const solids = new Map();
function source({form, geometry}) {
  if (form === 'facets') {
    // Paper-thin surfaces must also be visible from underneath.
    const p = geometry.slice();
    for (let i = 0; i < geometry.length; i += 9) {
      for (const j of [6, 3, 0]) p.push(...geometry.slice(i + j, i + j + 3));
    }
    return {p};
  }
  if (!solids.has(form)) {
    const unit = {
      box: () => new THREE.BoxGeometry(),
      cylinder: () => new THREE.CylinderGeometry(.5, .5, 1, 20),
      cone: () => new THREE.ConeGeometry(.5, 1, 20),
      ellipsoid: () => new THREE.SphereGeometry(.5, 20, 12),
      dome: () => new THREE.SphereGeometry(.5, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 2, 1).translate(0, -.5, 0),
      ring: () => new THREE.TorusGeometry(.45, .05, 8, 32).rotateX(Math.PI / 2).scale(1, 10, 1),
      arch: () => new THREE.TorusGeometry(.45, .05, 8, 24, Math.PI).scale(1, 2, 10).translate(0, -.5, 0),
    }[form]().toNonIndexed();
    solids.set(form, {p: unit.attributes.position.array, n: unit.attributes.normal.array});
  }
  return solids.get(form);
}

export function buildInvention(parts, scale) {
  const kit = new Kit();
  for (const part of parts) {
    const [x,y,z] = part.center.map(n => n * scale);
    const [rx,ry,rz] = part.rotation.map(THREE.MathUtils.degToRad);
    const size = part.form === 'facets' ? [scale, scale, scale] : part.geometry.map(n => n * scale);
    const geo = source(part);
    kit.as(KIND[part.material], () => {
      for (let i = 0; i < part.repeat; i++) {
        kit.in(0, 0, i * Math.PI * 2 / part.repeat, () => {
          kit.add(geo, part.color, Kit.m(x, y, z, ry, rx, rz, ...size));
        }, 0);
      }
    });
  }
  // Reserve the actual horizontal space, including overhangs and rotations.
  let radius2 = 0;
  const pos = kit.pos.a;
  for (let i = 0; i < kit.pos.length; i += 3) radius2 = Math.max(radius2, pos[i] ** 2 + pos[i+2] ** 2);
  return {kit, radius: Math.max(2, Math.sqrt(radius2))};
}
