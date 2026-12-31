// Shared materials of the 3D world. All of them read the same few uniforms
// (time, sun, night, and the "wave" that turns today into 2050), so the viewer
// changes the whole world by setting a handful of values.
import * as THREE from '../vendor/three.js';

export const U = {
  uWhite: {value: 0}, uTime: {value: 0}, uNight: {value: 0}, uDay: {value: 1},
  uSunDir: {value: new THREE.Vector3(.4, .7, .5).normalize()}, uSunCol: {value: new THREE.Color('#fff2db')}, uSkyCol: {value: new THREE.Color('#bfe3f5')},
  // x, z, radius of 2050 so far, strength of the glowing edge
  uWave: {value: new THREE.Vector4(0, 0, 1e6, 0)},
};

// Flat colour fields with two soft steps between shade and sun. Work on
// diffuse light only, so windows, lamps and the time transition stay luminous.
const PAINT = `
  float lightRatio = dot(reflectedLight.directDiffuse, vec3(.33)) /
                     max(.01, dot(diffuseColor.rgb, vec3(.33)));
  float midTone = smoothstep(.045, .18, lightRatio);
  float sunTone = smoothstep(.46, .64, lightRatio);
  vec3 paint = mix(vec3(.59, .69, .79), vec3(.87, .90, .91), midTone);
  paint = mix(paint, vec3(1.09, 1.045, .96), sunTone);
  // low sun: the light fields take on its colour, the shade a little of it (1 at noon)
  vec3 warm = clamp(uSunCol / max(.001, max(uSunCol.r, max(uSunCol.g, uSunCol.b))) / vec3(1., .823, .597), .25, 1.);
  paint *= mix(vec3(1.), warm, .22 + .40 * midTone + .16 * sunTone);
  outgoingLight = mix(outgoingLight, diffuseColor.rgb * paint + totalEmissiveRadiance, .74 * uDay);`;

// The same local wave controls geometry and colour at every quality level.
const ATLAS = `
float futureAt(vec2 p) {
  return smoothstep(0., 34., uWave.z - distance(p, uWave.xy));
}
vec3 atlasTint(vec3 c, float future) {
  float grey = dot(c, vec3(.25, .65, .10));
  return max(vec3(0.), mix(vec3(grey), c, .86 + .24 * future));
}`;

export const NOISE = `
float znH(vec2 p){ p = fract(p * vec2(.1031, .1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
float znN(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(znH(i), znH(i + vec2(1.0, 0.0)), f.x), mix(znH(i + vec2(0.0, 1.0)), znH(i + vec2(1.0, 1.0)), f.x), f.y); }
`;
const HEAD = `uniform float uTime, uNight, uDay, uWhite; uniform vec3 uSunDir, uSunCol, uSkyCol; uniform vec4 uWave; varying vec3 vWPos;\n`;
const RIM = `
  if (uWave.w > .001) { float wd = distance(vWPos.xz, uWave.xy) - uWave.z;
    totalEmissiveRadiance += vec3(1.0, .82, .38) * uWave.w * (exp(-abs(wd) * .045) * 1.5 + exp(-max(-wd, 0.) * .012) * step(wd, 0.) * .22); }`;

// era 'future' (+1) grows out of the ground when the wave reaches it; 'today' (-1) sinks away;
// 0 is always present. uEra.y == 0 scales from local ground origin, > 0 sinks by uEra.y metres.
// Driven by per-material uniform uEra so all era/lift variants share ONE compiled WebGL program.
const ERA_VERT = `
    if (uEra.x != 0.) {
      vec4 wo = vec4(uEra.y > 0. ? transformed : vec3(0.), 1.);
      #ifdef USE_INSTANCING
        wo = instanceMatrix * wo;
      #endif
      wo = modelMatrix * wo;
      float beh = (uWave.z - distance(wo.xz, uWave.xy)) / (70. + uWave.z * .16);
      float k = clamp(beh, 0., 1.);
      float g = uEra.x > 0.
        ? (k >= 1. ? 1. : k <= 0. ? 0. : 1. - pow(2., -9. * k) * cos(k * 9.))
        : (1. - smoothstep(0., .55, k));
      if (uEra.y > 0.) transformed.y -= (1. - g) * uEra.y;
      else transformed.y *= max(g, .0001);
    }`;

// adds world position, shared uniforms and custom code to a built-in material
export function patch(m, name, {vHead = '', vNormal = '', vBegin = '', fHead = '', fColor = '', fEmissive = '', uniforms = {}, era = null, lift = 'scale', rim = true} = {}) {
  const eraSign = era === 'future' ? 1 : era === 'today' ? -1 : 0;
  const eraLift = lift === 'scale' ? 0 : Number(lift);
  const uEra = {value: new THREE.Vector2(eraSign, eraLift)};
  m.customProgramCacheKey = () => name;
  m.userData.patch = {name, opts: {vHead, vNormal, vBegin, fHead, fColor, fEmissive, uniforms, lift, rim}};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uniforms, {uEra});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}uniform vec2 uEra;\n${vHead}`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>\n${vNormal}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vBegin}${ERA_VERT}
        { vec4 wq = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
          #endif
          vWPos = (modelMatrix * wq).xyz; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}${NOISE}${ATLAS}${fHead}`)
      .replace('#include <opaque_fragment>', m.isMeshLambertMaterial ? `${PAINT}\n#include <opaque_fragment>` : '#include <opaque_fragment>')
      .replace('#include <color_fragment>', `#include <color_fragment>\n${fColor}`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n${fEmissive}${rim ? RIM : ''}`);
  };
  return m;
}
// the same material for things that exist only today or only in 2050
const variants = new Map();
export function eraMat(m, era, lift = 'scale') {
  if (!m.userData.patch || !era) return m;
  const key = m.uuid + era + lift;
  if (!variants.has(key)) {
    const c = m.clone(); c.userData = {...m.userData};
    const {name, opts} = m.userData.patch;
    patch(c, name, {...opts, era, lift});
    variants.set(key, c);
  }
  return variants.get(key);
}

// ---------- moving parts of an invention ----------
// One mesh holds all parts. Every corner knows its two motions and how far its
// copy is turned; the viewer only sets one angle or distance per motion.
const MOVE = `
  attribute vec3 aMove; uniform vec4 uMovePivot[8], uMoveAxis[8];
  vec3 moveOne(vec3 p, float n, float solid) {
    if (n < .5) return p;
    vec4 P = uMovePivot[int(n - .5)], A = uMoveAxis[int(n - .5)];
    float c = cos(aMove.z), s = sin(aMove.z);
    vec3 pivot = vec3(P.x * c + P.z * s, P.y, P.z * c - P.x * s) * solid, axis = vec3(A.x * c + A.z * s, A.y, A.z * c - A.x * s);
    if (P.w > 1.5) return p + axis * A.w * solid;
    float a = A.w - (P.w > .5 ? aMove.z : 0.);
    p -= pivot;
    return pivot + p * cos(a) + cross(axis, p) * sin(a) + axis * dot(axis, p) * (1. - cos(a));
  }
  vec3 moveAll(vec3 p, float solid) { return moveOne(moveOne(p, aMove.x, solid), aMove.y, solid); }
`;
export function moveMat(m, uniforms) {
  const c = m.clone(), {name, opts} = m.userData.patch;
  return patch(c, name + '-move', {...opts, uniforms: {...opts.uniforms, ...uniforms}, vHead: opts.vHead + MOVE,
    vNormal: 'objectNormal = moveAll(objectNormal, 0.);', vBegin: opts.vBegin + ' transformed = moveAll(transformed, 1.);'});
}
// the same movement for the shadow
export const moveShadow = uniforms => new THREE.ShaderMaterial({uniforms,
  vertexShader: `${MOVE} void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(moveAll(position, 1.), 1.); }`,
  fragmentShader: '#include <packing>\nvoid main() { gl_FragColor = packDepthToRGBA(gl_FragCoord.z); }'});

// ---------- walls, roofs, wood, everything solid ----------
// The colour tags are shared with Kit and the batched real buildings.
// Keep architectural features legible at walking distance without tile grain.
export function mainMaterial() {
  return patch(new THREE.MeshLambertMaterial({vertexColors: true}), 'main', {
    lift: 90,
    vHead: 'varying vec3 vLoc, vNor;', vBegin: 'vLoc = position; vNor = normal;',
    fHead: 'varying vec3 vLoc, vNor;',
    fColor: `
      vec3 selfGlow = vec3(0.);
      float sort = floor(diffuseColor.b * .5 + .01);
      diffuseColor.b -= sort * 2.;
      float future = futureAt(vWPos.xz);
      float px = max(length(dFdx(vLoc)), length(dFdy(vLoc)));
      float detail = 1. - smoothstep(.035, .20, px);
      vec3 face = normalize(vNor + 1e-6);
      float slope = abs(face.y);
      vec2 axis = normalize(vec2(-face.z, face.x) + 1e-5);
      vec2 panel = vec2(dot(vLoc.xz, axis), vLoc.y);
      vec2 surface = slope > .97 ? vLoc.xz : panel;
      if (sort < .5) {
        bool solar = diffuseColor.b > diffuseColor.r * 3.2 && diffuseColor.b < .2;
        if (solar) {
          vec2 cell = abs(fract(surface / vec2(1., 1.25)) - .5);
          float seam = smoothstep(.46, .49, max(cell.x, cell.y));
          diffuseColor.rgb = mix(vec3(.046, .146, .225), vec3(.48, .74, .78), .62 * seam * detail);
        }
      } else if (sort > 2.5 && sort < 3.5) {
        float on = step(1. - .68 * uNight, znH(floor(surface / 1.7)));
        diffuseColor.rgb = mix(vec3(.09, .23, .29), vec3(.29, .57, .63), diffuseColor.g);
        selfGlow = vec3(1., .63, .28) * on * uNight;
      } else if (sort > 3.5 && sort < 4.5) {
        diffuseColor.rgb = vec3(.085, .54, .58);
      } else if (sort > 4.5 && sort < 5.5) {
        float plank = abs(fract(surface.x / .36) - .5);
        diffuseColor.rgb *= 1. - smoothstep(.435, .495, plank) * .17 * detail;
      } else if (sort > 5.5 && sort < 6.5) {
        selfGlow = diffuseColor.rgb * (.10 * uDay + 2.6 * uNight);
      } else if (sort > 8.5) {
        vec2 block = panel / vec2(.94, .46);
        block.x += mod(floor(block.y), 2.) * .5;
        vec2 seam = abs(fract(block) - .5);
        diffuseColor.rgb *= .93 - .17 * smoothstep(.445, .49, max(seam.x, seam.y)) * detail;
      }
      diffuseColor.rgb = atlasTint(diffuseColor.rgb, future);
      if (uWhite > 0. && (sort < .5 || (sort > 1.5 && sort < 2.5) || sort > 7.5)) {
        float snow = smoothstep(.28, .52, face.y) * step(diffuseColor.b, diffuseColor.r * 2.4);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.87, .93, .97), snow * uWhite);
      }`,
    fEmissive: 'totalEmissiveRadiance += selfGlow;',
  });
}

export function windowMaterial(shutters = false) {
  return patch(new THREE.MeshLambertMaterial({color: '#ffffff', side: THREE.DoubleSide}), 'window', {
    lift: 90,
    uniforms: {uShut: {value: shutters ? 1 : 0}},
    vHead: 'varying vec2 vQ; flat varying float vSeed;',
    vBegin: `{ int c = gl_VertexID % 4; vQ = vec2(float(c / 2), 1. - float(c % 2));
      vSeed = fract(sin(float(gl_VertexID / 4) * 12.9898 + .73) * 43758.5453); }`,
    fHead: 'varying vec2 vQ; flat varying float vSeed; uniform float uShut;',
    fColor: `
      vec3 glow = vec3(0.);
      { vec2 q = vQ; float fw = fwidth(q.x) + fwidth(q.y), far = smoothstep(.22, .75, fw);
        bool open = true;
        if (uShut > .5) {
          float sx = abs(q.x - .5) * 2.;
          if (sx > .54) { // wooden shutters, some green, some brown
            float hue = fract(vSeed * 7.31);
            vec3 wood = hue < .54 ? vec3(.045, .215, .185) : hue < .8 ? vec3(.36, .144, .086) : vec3(.083, .176, .24);
            diffuseColor.rgb = wood; open = false;
            float rail = abs(abs(q.y - .5) - .38);
            if (sx > .97 || sx < .57 || rail < .033) diffuseColor.rgb = wood * .79;
            if (rail < .014 && sx > .78) diffuseColor.rgb = mix(vec3(.029, .034, .032), diffuseColor.rgb, far);
          }
          q.x = (q.x - .5) / .54 + .5;
        } else {
          q = (q - .5) / vec2(.84, .88) + .5; // painted architectural plaster surround + stone sill
          if (min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)) < 0.) {
            open = false;
            float isSill = step(q.y, 0.), isTop = step(1., q.y);
            diffuseColor.rgb = vec3(.77, .73, .65) * (isSill > .5 ? .89 + smoothstep(-.12, -.06, q.y) * .25 : isTop > .5 ? 1.05 : .97);
          }
        }
        if (open) {
          vec2 e = min(q, 1. - q);
          float frame = 1. - smoothstep(.055, .087, min(e.x, e.y));
          float bar = 1. - smoothstep(.024, .044, min(abs(q.x - .5), abs(q.y - .62)));
          float w = max(frame, bar) * (1. - far * .86);
          float on = step(1. - uNight * .64, fract(vSeed * 3.7 + .11));
          vec3 glass = mix(vec3(.069, .155, .195), vec3(.126, .246, .285), vSeed);
          glass *= .78 + .22 * smoothstep(.59, .66, q.y);
          diffuseColor.rgb = mix(glass, vec3(.88, .85, .72), w);
          glow = vec3(1., .65, .27) * on * uNight * (1. - w * .91);
        }
      }`,
    fEmissive: 'totalEmissiveRadiance += glow;',
  });
}

// ---------- water ----------
export function waterMaterial(winter) {
  return patch(new THREE.MeshLambertMaterial({color: winter ? '#89bcca' : '#50bdbb', polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}), 'water', {
    fColor: `
      // Short strokes like a map symbol, sparse enough to leave the water calm.
      vec2 p = vWPos.xz / vec2(8., 4.);
      float near = 1. - smoothstep(70., 250., distance(cameraPosition, vWPos));
      vec2 id = floor(p);
      float seed = znH(id);
      vec2 q = fract(p) - .5;
      q.x += .13 * sin(uTime * .56 + seed * 12.);
      q.y += seed * .59 - .295;
      float ripple = 1. - smoothstep(.017, .045, length(vec2(max(0., abs(q.x) - .15), q.y)));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76, .97, .94), ripple * near * step(.67, seed) * .66);`,
  });
}

// ---------- streets ----------
export function roadMaterial() {
  return patch(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), 'road', {
    lift: 4,
    vHead: 'varying vec2 vStrip;',
    vBegin: `float widthCode = floor(color.b * .5 + .01);
      vColor.b -= widthCode * 2.;
      vStrip = vec2(widthCode, abs(widthCode)) * .05;`,
    fHead: 'varying vec2 vStrip;',
    fColor: `
      {
        float edge = vStrip.y - abs(vStrip.x);
        float aa = clamp(fwidth(edge), .012, .18);
        float fade = 1. - smoothstep(.06, .18, aa);
        if (vStrip.y > .5) {
          bool cycle = diffuseColor.r - diffuseColor.g > .18;
          float width = cycle ? .084 : .19;
          float kerb = 1. - smoothstep(width - aa, width + aa, edge);
          vec3 border = cycle ? vec3(.91, .84, .70) : vec3(.52, .54, .50);
          diffuseColor.rgb = mix(diffuseColor.rgb, border, kerb * fade * .88);
        }
        diffuseColor.rgb = atlasTint(diffuseColor.rgb, futureAt(vWPos.xz));
      }`,
  });
}
