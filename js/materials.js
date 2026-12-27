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

// the same noise in space instead of in the plane: leaves must not smear along a crown
export const NOISE3 = `
float znH3(vec3 p){ p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float znN3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); vec2 e = vec2(1.0, 0.0);
  return mix(mix(mix(znH3(i), znH3(i + e.xyy), f.x), mix(znH3(i + e.yxy), znH3(i + e.xxy), f.x), f.y), mix(mix(znH3(i + e.yyx), znH3(i + e.xyx), f.x), mix(znH3(i + e.yxx), znH3(i + e.xxx), f.x), f.y), f.z); }
`;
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
export function patch(m, name, {vHead = '', vBegin = '', fHead = '', fColor = '', fEmissive = '', uniforms = {}, era = null, lift = 'scale', rim = true} = {}) {
  const eraSign = era === 'future' ? 1 : era === 'today' ? -1 : 0;
  const eraLift = lift === 'scale' ? 0 : Number(lift);
  const uEra = {value: new THREE.Vector2(eraSign, eraLift)};
  m.customProgramCacheKey = () => name;
  m.userData.patch = {name, opts: {vHead, vBegin, fHead, fColor, fEmissive, uniforms, lift, rim}};
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U, uniforms, {uEra});
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>\n${HEAD}uniform vec2 uEra;\n${vHead}`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${vBegin}${ERA_VERT}
        { vec4 wq = vec4(transformed, 1.);
          #ifdef USE_INSTANCING
            wq = instanceMatrix * wq;
          #endif
          vWPos = (modelMatrix * wq).xyz; }`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>\n${HEAD}${NOISE}${fHead}`)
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

// ---------- walls, roofs, wood, everything solid ----------
// One material for every solid thing. The vertex colour also carries what the
// surface is made of (KIND in kit.js, added to the blue channel): built things
// get plaster, roof tiles or solar cells by slope and colour; glass mirrors the
// sky and is lit from inside at night; water moves; wood has boards; paving
// joints; a meadow its flowers; lamps glow in the dark.
export function mainMaterial() {
  return patch(new THREE.MeshLambertMaterial({vertexColors: true}), 'main', {
    lift: 90,
    vHead: 'varying vec3 vLoc, vNor;', vBegin: 'vLoc = position; vNor = normal;',
    fHead: `varying vec3 vLoc, vNor;
      float wv2(vec2 p){ return znN(p * .55 + vec2(0., uTime * .5)) * .55 + znN(p * 1.7 + vec2(uTime * .6, -uTime * .8)) * .45; }`,
    fColor: `
      vec3 dpx = dFdx(vLoc), dpy = dFdy(vLoc), fN = normalize(vNor + 1e-6);
      float px = max(length(dpx), length(dpy)), slope = abs(fN.y);
      vec3 selfGlow = vec3(0.);
      float sort = floor(diffuseColor.b * .5 + .01); diffuseColor.b -= sort * 2.; // see KIND
      if (sort < .5) { // built: plaster, tiles, solar cells
        bool isSolar = diffuseColor.b > diffuseColor.r * 3.2 && diffuseColor.b < .2;
        if (px < .55) {
          float near = 1. - smoothstep(.18, .55, px);
          if (isSolar) {
            vec2 t = slope > .97 ? vec2(1., 0.) : normalize(vec2(-fN.z, fN.x) + 1e-4); vec2 sc = vec2(dot(vLoc.xz, t), vLoc.y * 1.6 + dot(vLoc.xz, vec2(-t.y, t.x)));
            vec2 cell = abs(fract(sc / vec2(.95, 1.55)) - .5); if (slope > .97) cell = abs(fract(vLoc.xz / vec2(.95, 1.55)) - .5);
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.30, .36, .43), (smoothstep(.465, .485, cell.x) + smoothstep(.475, .49, cell.y)) * .5 * (1. - smoothstep(.02, .10, px)));
          } else if (slope > .3 && slope < .955) {
            vec2 t = normalize(vec2(-fN.z, fN.x)); float along = dot(vLoc.xz, t), row = vLoc.y / .29;
            float r0 = floor(row), f = fract(row), c0 = fract(along / .33 + mod(r0, 2.) * .5);
            float tone = znH(vec2(floor(along / .33 + mod(r0, 2.) * .5), r0)) - .5;
            float barrel = sin(c0 * 3.14159) * .10;
            diffuseColor.rgb *= 1. + near * (tone * .23 + (f - .5) * .22 + barrel - smoothstep(.39, .5, abs(c0 - .5)) * .19 - smoothstep(.86, 1., f) * .14);
          } else if (slope <= .3) {
            float stucco = (znN(vec2(dot(vLoc.xz, vec2(.8, .6)), vLoc.y) * 1.9) - .5) * .10 + (znN(vLoc.xz * 7.5 + vLoc.y * 9.) - .5) * .055;
            // Subtle architectural storey string-course & warm ground-bounce relief
            float band = smoothstep(.965, .995, fract(vLoc.y / 3.05)) * .065;
            diffuseColor.rgb *= 1. + near * (stucco - band);
          }
        }
        float g = znN(vLoc.xz * .21 + vLoc.y * .3) - .5; diffuseColor.rgb *= 1. + g * .09;
        if (diffuseColor.g > diffuseColor.r * 1.15 && diffuseColor.g > diffuseColor.b * 1.5 && slope > .9) diffuseColor.rgb *= .82 + .36 * (znN(vLoc.xz * .55) * .5 + znN(vLoc.xz * 2.7) * .5);
        if (isSolar) {
          vec3 V = normalize(cameraPosition - vWPos), nn = normalize(cross(dFdx(vWPos), dFdy(vWPos))); nn = nn.y < 0. ? -nn : nn; float fr = pow(1. - max(dot(V, nn), 0.), 3.);
          selfGlow = uSkyCol * (.05 + fr * .5) * (.15 + .85 * uDay) + uSunCol * pow(max(dot(reflect(-V, nn), uSunDir), 0.), 60.) * 1.0 * uDay;
        }
      } else if (sort < 2.5) { // plain: as it is; natural: mottled
        if (sort > 1.5) { float n = znN(vLoc.xz * 1.1 + vLoc.y * 1.7) * .6 + znN(vLoc.zy * 2.9 + vLoc.x * 1.3) * .4; diffuseColor.rgb *= .74 + n * .52; }
      } else if (sort < 3.5) { // glass: panes that lean a little differently, sky in them, light behind them at night
        vec3 nn = normalize(cross(dFdx(vWPos), dFdy(vWPos))), V = normalize(cameraPosition - vWPos); if (dot(nn, V) < 0.) nn = -nn;
        vec2 t = slope > .97 ? vec2(1., 0.) : normalize(vec2(-fN.z, fN.x) + 1e-4), pane = floor(vec2(dot(vLoc.xz, t) / 1.6, vLoc.y / 1.55 + 40.)); float h1 = znH(pane + 3.), h2 = znH(pane + 17.);
        vec3 nj = normalize(nn + (vec3(h1, h2, h1 * h2) - .4) * .07); vec3 R = reflect(-V, nj); float fr = .16 + .84 * pow(1. - max(dot(V, nj), 0.), 3.);
        vec3 sky = mix(uSkyCol, uSkyCol * vec3(.45, .66, .95), clamp(R.y * 1.4, 0., 1.)); sky = mix(vec3(.13, .16, .12) * (.2 + uDay), sky, smoothstep(-.12, .16, R.y + (h1 - .5) * .08));
        float light = smoothstep(.5, .75, diffuseColor.g); // pale glass lets more through
        selfGlow = sky * fr * (.2 + .8 * uDay) * .85 + uSunCol * pow(max(dot(R, uSunDir), 0.), 220.) * 5. * uDay + mix(vec3(1., .66, .32), vec3(1., .82, .55), h2) * uNight * step(.28, h1) * (.45 + .5 * h2);
        diffuseColor.rgb *= mix(mix(.30, .42, h1), .74, light) * (1. - fr * .5);
      } else if (sort < 4.5) { // water in ponds, basins and channels
        vec2 p = vWPos.xz; if (slope < .55) p = vec2(dot(vWPos.xz, normalize(vec2(-fN.z, fN.x) + 1e-4)) * 2.4, vWPos.y * .22 + uTime * 1.5); // falling water
        float w0 = wv2(p), k = 1. - smoothstep(.1, .6, px); vec3 n = normalize(vec3((w0 - wv2(p + vec2(.22, 0.))) * 1.1 * k, 1., (w0 - wv2(p + vec2(0., .22))) * 1.1 * k)), V = normalize(cameraPosition - vWPos), R = reflect(-V, n);
        float fr = .05 + .95 * pow(1. - max(dot(V, n), 0.), 4.); vec3 sky = mix(uSkyCol, uSkyCol * vec3(.42, .62, .95), clamp(R.y * 1.3, 0., 1.));
        diffuseColor.rgb *= mix(.62, .98, w0) * (1. - fr * .7); selfGlow = sky * fr * (.2 + .8 * uDay) * .85 + uSunCol * pow(max(dot(R, uSunDir), 0.), 150.) * 5. * uDay + vec3(.8, .95, 1.) * smoothstep(.70, .84, w0) * .12 * (.12 + uDay) * k; if (slope < .55) { selfGlow *= .3; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, .97), smoothstep(.45, .75, w0) * .8); }
      } else if (sort < 5.5) { // timber: upright boards on walls, planks on decks
        vec2 t = normalize(vec2(-fN.z, fN.x) + 1e-4); vec2 b = slope > .7 ? vec2(vLoc.z, vLoc.x) : vec2(dot(vLoc.xz, t), vLoc.y);
        float bd = floor(b.x / .24), near = 1. - smoothstep(.05, .22, px), gap = smoothstep(.40, .5, abs(fract(b.x / .24) - .5));
        diffuseColor.rgb *= 1. + (znH(vec2(bd, 7.)) - .5) * .20 * (1. - smoothstep(.15, .6, px)) + near * ((znN(vec2(b.x * 22., b.y * 1.3 + bd * 5.)) - .5) * .20 - gap * .30);
        diffuseColor.rgb *= 1. + (znN(vLoc.xz * .3 + vLoc.y * .4) - .5) * .14;
      } else if (sort < 6.5) selfGlow = diffuseColor.rgb * (.10 * uDay + 2.6 * uNight); // lamps and signs
      else if (sort < 7.5) { // South Tyrolean porphyry & granite paving stones
        if (slope > .7) {
          vec2 c = vLoc.xz / vec2(.88, .58); float row = floor(c.y); c.x += mod(row, 2.) * .5;
          vec2 id = floor(c), f = abs(fract(c) - .5); float near = 1. - smoothstep(.04, .32, px);
          float h1 = znH(id), h2 = znH(id + 19.7);
          vec3 tint = mix(vec3(1.04, .98, .95), vec3(.96, 1.0, 1.03), h2);
          diffuseColor.rgb *= mix(vec3(1.), tint, .45 * (1. - smoothstep(.2, .75, px)));
          diffuseColor.rgb *= 1. + (h1 - .5) * .18 * (1. - smoothstep(.2, .75, px)) - near * max(smoothstep(.445, .49, f.x), smoothstep(.42, .485, f.y)) * .28;
        }
        diffuseColor.rgb *= 1. + (znN(vLoc.xz * .35) - .5) * .12;
      } else { // meadow: grass with drifts of flowers
        vec2 P = vLoc.xz; float big = znN(P * .13), fine = znN(P * 1.3) * .5 + znN(P * 4.1) * .5; diffuseColor.rgb *= .74 + .30 * fine + .22 * big;
        vec2 q = P / .62, id = floor(q); float h = znH(id + 5.), h2 = znH(id + 31.); vec2 c = fract(q) - .5 - (vec2(znH(id + 11.), h2) - .5) * .5; float drift = znN(P * .22 + 9.);
        vec3 fc = h2 < .3 ? vec3(.93, .90, .82) : drift < .42 ? vec3(.90, .55, .08) : drift < .62 ? vec3(.74, .16, .36) : vec3(.40, .22, .66);
        float dotA = (1. - smoothstep(.13, .20, length(c))) * step(.52, h), far = smoothstep(.12, .5, px); diffuseColor.rgb = mix(diffuseColor.rgb, fc, slope > .5 ? mix(dotA, .16, far) : 0.);
      }
      if (uWhite > 0. && (sort < .5 || (sort > 1.5 && sort < 2.5) || sort > 7.5)) { // snow lies on whatever faces up
        float hold = smoothstep(.30, .62, fN.y + (znN(vLoc.xz * .5) - .5) * .5) * (diffuseColor.b > diffuseColor.r * 2.4 ? 0. : .94);
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.84, .88, .93) * (.95 + .08 * znN(vLoc.xz * 1.3)), hold); }`,
    fEmissive: 'totalEmissiveRadiance += selfGlow;',
  });
}

// ---------- windows ----------
// A window is one indexed quad (see windowGeometry). Frame, cross bar, glass,
// shutters and the light inside are drawn by the shader, so 60 000 windows stay cheap.
export function windowMaterial(shutters = false) {
  return patch(new THREE.MeshLambertMaterial({color: '#ffffff', side: THREE.DoubleSide}), 'window', {
    lift: 90,
    uniforms: {uShut: {value: shutters ? 1 : 0}},
    vHead: 'varying vec2 vQ; flat varying float vSeed;',
    vBegin: `{ int c = gl_VertexID % 4; vQ = vec2(float(c / 2), 1. - float(c % 2));
      vSeed = fract(sin(float(gl_VertexID / 4) * 12.9898 + dot(floor(position.xz * .2), vec2(4.13, 7.77))) * 43758.5453); }`,
    fHead: 'varying vec2 vQ; flat varying float vSeed; uniform float uShut;',
    fColor: `
      vec3 glow = vec3(0.);
      { vec2 q = vQ; float fw = fwidth(q.x) + fwidth(q.y), far = smoothstep(.22, .75, fw);
        bool open = true;
        if (uShut > .5) {
          float sx = abs(q.x - .5) * 2.;
          if (sx > .54) { // wooden shutters, some green, some brown
            float hue = fract(vSeed * 7.31 + floor(vWPos.x * .035) * .37 + floor(vWPos.z * .035) * .61);
            vec3 wood = hue < .45 ? vec3(.045, .115, .062) : hue < .8 ? vec3(.17, .075, .035) : vec3(.10, .13, .16);
            float slat = smoothstep(.25, .5, abs(fract(q.y * 9.) - .5)) * (1. - far);
            diffuseColor.rgb = wood * (1. - slat * .35); open = false;
            if (sx > .97 || sx < .57) diffuseColor.rgb *= .7;
          }
          q.x = (q.x - .5) / .54 + .5;
        } else {
          q = (q - .5) / vec2(.84, .88) + .5; // painted architectural plaster surround + stone sill
          if (min(min(q.x, 1. - q.x), min(q.y, 1. - q.y)) < 0.) {
            open = false;
            float isSill = step(q.y, 0.), isTop = step(1., q.y);
            diffuseColor.rgb = vec3(.77, .73, .65) * (isSill > .5 ? 1.14 - smoothstep(-.06, -.12, q.y) * .25 : isTop > .5 ? 1.05 : .97);
          }
        }
        if (open) {
          vec2 e = min(q, 1. - q);
          float frame = max(1. - smoothstep(.062, .088, e.x), 1. - smoothstep(.048, .07, e.y));
          float bar = max(1. - smoothstep(.022, .038, abs(q.x - .5)), (1. - smoothstep(.018, .033, abs(q.y - .62))));
          float w = max(frame, bar) * (1. - far * .75);
          vec3 V = normalize(cameraPosition - vWPos); float fr = .22 + .78 * pow(1. - abs(V.y) * .58 - .18, 2.);
          // Subtle interior room depth, linen drapes or half-blinds per window seed
          float s2 = fract(vSeed * 5.17), s3 = fract(vSeed * 13.7);
          float blind = s2 > .64 ? step(1. - (.18 + s3 * .28), q.y) : 0.;
          float drape = s2 < .42 ? (1. - smoothstep(.08, .28 + s3 * .10, e.x)) : 0.;
          vec3 roomDay = mix(vec3(.028, .038, .048), vec3(.14, .12, .10), smoothstep(.15, .85, 1. - q.y) * .45 + s3 * .25);
          roomDay = mix(roomDay, vec3(.52, .49, .43), max(blind * .75, drape * .58) * (1. - far));
          vec3 skyRef = mix(uSkyCol * .42, uSkyCol * .72, clamp(q.y * .7 + .2, 0., 1.));
          vec3 glass = mix(roomDay, skyRef, clamp(fr * (.32 + .46 * q.y) + (vSeed - .5) * .14, 0., .82) * (.12 + .88 * uDay));
          // Deep masonry lintel & side-jamb reveal shadow so windows sit recessed inside the wall
          float reveal = 1. - (.48 * smoothstep(.84, .99, q.y) + .24 * (1. - smoothstep(.0, .14, q.x))) * (1. - far);
          float on = step(1. - uNight * .64, fract(vSeed * 3.7 + .11));
          vec3 lamp = mix(vec3(1., .58, .22), s3 > .86 ? vec3(.82, .90, 1.) : vec3(1., .80, .50), fract(vSeed * 11.3));
          float curtain = (.72 + .28 * smoothstep(.05, .48, abs(q.x - .5))) * (1. - blind * .45);
          diffuseColor.rgb = mix(glass * reveal, vec3(.83, .80, .73), w);
          glow = lamp * on * uNight * (1. - w * .88) * curtain * (.75 + .65 * (1. - abs(q.y - .42)));
        }
      }`,
    fEmissive: 'totalEmissiveRadiance += glow;',
  });
}

// ---------- water ----------
export function waterMaterial(winter) {
  return patch(new THREE.MeshLambertMaterial({color: winter ? '#6e9eb3' : '#388e99', transparent: true, opacity: .92, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1}), 'water', {
    rim: true,
    fHead: 'float wv(vec2 p){ return znN(p * .17 + vec2(0., uTime * .34)) * .48 + znN(p * .49 + vec2(uTime * .26, -uTime * .58)) * .32 + znN(p * 1.45 + vec2(-uTime * .52, uTime * .64)) * .20; }',
    fColor: `
      vec3 wGlow = vec3(0.);
      { vec2 wp = vWPos.xz; float d = distance(cameraPosition, vWPos), k = 1. - smoothstep(160., 950., d);
        float w0 = wv(wp), wx = wv(wp + vec2(.42, 0.)), wz = wv(wp + vec2(0., .42));
        vec3 n = normalize(vec3((w0 - wx) * 1.45 * (k + .14), 1., (w0 - wz) * 1.45 * (k + .14)));
        vec3 V = normalize(cameraPosition - vWPos), R = reflect(-V, n);
        float fr = .04 + .96 * pow(1. - max(dot(V, n), 0.), 3.8);
        // Glacial Alpine river depth variation + sunlit riffle crests
        vec3 deepCol = diffuseColor.rgb * vec3(.76, .92, .98);
        vec3 shallowCol = diffuseColor.rgb * vec3(1.14, 1.22, 1.15);
        diffuseColor.rgb = mix(deepCol, shallowCol, smoothstep(.22, .78, w0) * (.35 + .65 * k));
        float riffle = smoothstep(.71, .89, w0) * k;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86, .95, .96), riffle * .32);
        vec3 sky = mix(uSkyCol * .95, uSkyCol * vec3(.40, .62, .96), clamp(R.y * 1.35, 0., 1.));
        wGlow = sky * fr * (.24 + .76 * uDay) * .88 + uSunCol * pow(max(dot(R, uSunDir), 0.), 190.) * 7.5 * uDay
          + vec3(.88, .97, 1.) * riffle * .14 * (.15 + uDay) + vec3(1., .72, .38) * uNight * smoothstep(.62, .8, w0) * .035;
        diffuseColor.rgb *= 1. - fr * .68;
        diffuseColor.a = mix(diffuseColor.a, 1., max(fr, riffle * .4)); }`,
    fEmissive: 'totalEmissiveRadiance += wGlow;',
  });
}

// ---------- streets ----------
export function roadMaterial() {
  return patch(new THREE.MeshLambertMaterial({vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2}), 'road', {
    lift: 4,
    fColor: `
      { float d = distance(cameraPosition, vWPos), near = 1. - smoothstep(30., 140., d);
        diffuseColor.rgb *= 1. + (znN(vWPos.xz * .33) - .5) * .10;
        if (near > 0.) {
          float warm = diffuseColor.r - diffuseColor.b; // light warm colours are paved, grey is asphalt
          if (warm > .08 && diffuseColor.g > .4) { vec2 c = vWPos.xz / vec2(.62, .42); c.x += step(1., mod(c.y, 2.)) * .5; vec2 f = abs(fract(c) - .5);
            diffuseColor.rgb *= 1. + near * ((znH(floor(c)) - .5) * .16 - max(smoothstep(.42, .49, f.x), smoothstep(.40, .49, f.y)) * .16); }
          else diffuseColor.rgb *= 1. + near * (znN(vWPos.xz * 7.) - .5) * .14;
        } }`,
  });
}
