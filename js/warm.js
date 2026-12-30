// Queue the first scene and post-processing programs before building geometry.
// Rendering here would force the driver to finish linking before the CPU can
// assemble the world. The first real frame will resolve the programs instead.
import * as THREE from '../vendor/three.js';
import {mainMaterial, windowMaterial, waterMaterial, roadMaterial} from './materials.js';
import {natureMaterials} from './nature.js';
import {groundMaterial} from './world-real.js';
import {makeSky} from './sky.js';

function makeDummyScene() {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(50, 1.6, .5, 40000);
  const hemi = new THREE.HemisphereLight('#fff', '#fff', 1);
  const sun = new THREE.DirectionalLight('#fff', 3);
  sun.castShadow = true;
  const fill = new THREE.DirectionalLight('#fff', .5);
  scene.add(hemi, sun, sun.target, fill, fill.target);

  const g = new THREE.BufferGeometry();
  for (const k of ['position', 'normal', 'color', 'aToday']) g.setAttribute(k, new THREE.BufferAttribute(new Float32Array(9), 3));
  g.setAttribute('aShade', new THREE.BufferAttribute(new Float32Array(3), 1));

  const put = (mat, {many = 0, shadow = true, cast = false} = {}) => {
    const q = many ? new THREE.InstancedMesh(g, mat, 1) : new THREE.Mesh(g, mat);
    if (many > 1) q.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(3), 3);
    q.receiveShadow = shadow;
    q.castShadow = cast;
    q.frustumCulled = false;
    scene.add(q);
  };
  return {scene, camera, put};
}

export function warmToday(picture, {winter = false, half = 0, playIntro = false, weather = 'clear'} = {}) {
  const r = picture.renderer, real = half > 0;
  const {scene, camera, put} = makeDummyScene();
  const main = mainMaterial(), win = windowMaterial(false), road = roadMaterial();
  const N = natureMaterials();

  put(main, {shadow: true, cast: true});
  put(win, {shadow: false});
  put(waterMaterial(winter), {shadow: false});
  put(N.crown, {many: 2, shadow: true, cast: true});
  if (!playIntro) put(N.trunk, {many: 1, shadow: true, cast: false});
  put(new THREE.MeshLambertMaterial({vertexColors: true}), {many: 1, shadow: false});
  put(new THREE.MeshLambertMaterial({color: '#574a40', side: THREE.DoubleSide}), {shadow: false});
  put(new THREE.MeshBasicMaterial({color: '#c9c2a8'}), {many: 1, shadow: false});
  put(new THREE.ShaderMaterial({transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -7, polygonOffsetUnits: -7,
    vertexShader: 'varying vec2 vP; void main(){ vP = position.xz; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.); }',
    fragmentShader: 'varying vec2 vP; void main(){ gl_FragColor = vec4(.03, .05, .08, .5 * smoothstep(1., .35, length(vP))); }'}), {many: 1, shadow: false});
  scene.add(makeSky(weather));

  if (real) {
    put(groundMaterial(winter, half), {shadow: true});
    put(road, {shadow: true});
  }

  try {
    r.setRenderTarget(picture.rt);
    r.compile(scene, camera);
    for (const [m, t] of [[picture.mAO, picture.ao], [picture.mDown, picture.chain[0]], [picture.mUp, picture.ups[0]], [picture.mOut, null]]) {
      if (m === picture.mAO && !t) continue;
      picture.quad.material = m;
      r.setRenderTarget(t || null);
      r.compile(picture.qs, picture.qc);
    }
  } catch (e) { console.warn('warmToday', e); }
  r.setRenderTarget(null);
  r.getContext().flush();
  return scene;
}

// Trunks may first appear after the overview gives way to a street view.
export function warmFuture(picture) {
  const r = picture.renderer;
  const {scene, camera, put} = makeDummyScene();
  put(natureMaterials().trunk, {many: 1, shadow: true, cast: false});

  try {
    r.setRenderTarget(picture.rt);
    r.compile(scene, camera);
  } catch (e) { console.warn('warmFuture', e); }
  r.setRenderTarget(null);
  r.getContext().flush();
  return scene;
}
