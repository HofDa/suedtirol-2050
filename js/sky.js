// Sky dome, sun, moon and the light of the day. lightAt(hour) returns every
// colour the scene needs; the viewer hands them to the lamps, water and haze.
import * as THREE from '../vendor/three.js';
import {NOISE} from './materials.js';

const c = (hex, k = 1) => new THREE.Color(hex).multiplyScalar(k);
const mix = (a, b, k) => a.clone().lerp(b, k);
const S = THREE.MathUtils.smoothstep;
export const MOON = new THREE.Vector3(-.42, .62, .55).normalize();

export function lightAt(h, weather) {
  const el = Math.sin(Math.PI * (h - 6.2) / 12.9) * 58 * Math.PI / 180, az = (h - 6) / 12 * Math.PI;
  const dir = new THREE.Vector3(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * .6 + .4 * Math.cos(el)).normalize();
  const day = S(el, -.06, .28), night = 1 - S(el, -.16, .05), gold = Math.max(0, 1 - Math.abs(el - .10) / .27) * (h > 4 ? 1 : 0), grey = {cloudy: .5, rain: .75, snow: .55}[weather] || 0;
  const top = mix(mix(c('#050b1e'), c('#2a78c4'), day), c('#485399'), gold * .62), hor = mix(mix(c('#101c3a'), c('#a9d2ea'), day), c('#ff9666', 1.18), gold * .78);
  top.lerp(c('#8794a0', .3 + .7 * day), grey * .85); hor.lerp(c('#c0c8cd', .25 + .75 * day), grey * .8);
  const sunCol = mix(c('#ff7d46'), c('#fff0d6'), S(el, .03, .5)).multiplyScalar(S(el, -.03, .12) * (1 - grey * .75));
  const moonlit = el < -.03;
  return {
    h, el, dir, day, night, gold, grey, top, hor, sunCol, moonlit,
    sky: mix(hor, top, .28), light: moonlit ? MOON : dir,
    sun: moonlit ? c('#7f9fe0') : mix(c('#ff864c'), c('#ffeacb'), S(el, .02, .45)), sunAmt: moonlit ? 1.05 * S(-el, .03, .2) : 3.95 * S(el, -.03, .22) * (1 - grey * .72),
    hemiSky: mix(mix(c('#6d8bdc'), c('#bcdcff'), day), c('#f0ada6'), gold * .48), hemiGround: mix(c('#4a4c66'), c('#c7b48c'), day), hemiAmt: 1.0 + .54 * day + gold * .52 + grey * .55 * day,
    fill: mix(c('#30406e'), c('#ffe3bd'), day), fillAmt: .16 + .52 * day + gold * .28,
    haze: mix(mix(c('#0b1429'), c('#a3c6df', .95), day), c('#f49b7c', .96), gold * .56).lerp(c('#b4bec4', .2 + .75 * day), grey * .7),
    exposure: 1.02 + night * .7 + gold * .2, amb: mix(c('#1b2645', .8), c('#8fa8a0', .75), day),
  };
}

export function makeSky(weather) {
  const cov = {sunny: .40, cloudy: .74, rain: .9, snow: .85}[weather] ?? .40;
  const u = {top: {value: new THREE.Color()}, hor: {value: new THREE.Color()}, sunDir: {value: new THREE.Vector3()}, sunCol: {value: new THREE.Color()}, moon: {value: MOON}, night: {value: 0}, gold: {value: 0}, uTime: {value: 0}, cov: {value: cov}};
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, depthFunc: THREE.LessEqualDepth, fog: false, uniforms: u,
    vertexShader: 'varying vec3 vDir; void main(){ vDir = position; vec4 p = projectionMatrix * mat4(mat3(modelViewMatrix)) * vec4(position * 1000., 1.); gl_Position = p.xyww; }',
    fragmentShader: `uniform vec3 top, hor, sunDir, sunCol, moon; uniform float night, gold, uTime, cov; varying vec3 vDir;${NOISE}
      float fbm(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 5; i++) { s += a * znN(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 3.7; a *= .5; } return s; }
      void main(){
        vec3 d = normalize(vDir); float y = max(d.y, 0.), s = max(dot(d, sunDir), 0.);
        vec3 c = mix(hor, top, 1. - exp(-y * 3.4));
        c += sunCol * (pow(s, 1800.) * 26. + pow(s, 160.) * .9 + pow(s, 10.) * (.16 + gold * .5) + pow(s, 3.) * gold * .16);
        if (night > .01) {
          vec2 q = d.xz / (d.y + .35) * 95., g = floor(q); float r = znH(g); vec2 o = fract(q) - .5 - (vec2(znH(g + 3.), znH(g + 9.)) - .5) * .7;
          float tw = .65 + .35 * sin(uTime * 2. + r * 90.); c += vec3(.85, .92, 1.1) * step(.93, r) * smoothstep(.11, .0, length(o)) * tw * night * smoothstep(.02, .3, d.y) * (r > .985 ? 3. : 1.1);
          float mw = znN(d.xz * 3. + d.y * 2.); c += vec3(.05, .06, .11) * pow(max(0., 1. - abs(dot(d, normalize(vec3(.7, .35, -.6)))) * 2.6), 2.) * (.5 + mw) * night;
          float mo = dot(d, moon); vec3 mc = vec3(.95, .97, 1.) * (1. - .35 * smoothstep(.45, .7, znN((d.xy - moon.xy) * 190.)));
          c = mix(c, mc * 3.2, smoothstep(.99955, .99968, mo) * night); c += vec3(.45, .55, .8) * pow(max(mo, 0.), 260.) * .5 * night;
        }
        if (d.y > .015) {
          vec2 p = d.xz / (d.y + .22) * 1.05 + vec2(uTime * .0035, uTime * .0014);
          float n = fbm(p * 1.25), k = smoothstep(.70 - cov * .42, .92 - cov * .34, n) * smoothstep(.015, .17, d.y);
          float lit = clamp(.55 + (n - fbm(p * 1.25 + normalize(sunDir.xz + 1e-3) * .13)) * 3.4, 0., 1.);
          vec3 day = mix(vec3(.50, .59, .72), vec3(1.12, 1.09, 1.03), lit), cc = mix(day, mix(vec3(.50, .32, .42), vec3(1.5, .82, .46), lit), gold * .85);
          cc = mix(cc, mix(vec3(.018, .026, .05), vec3(.06, .08, .13), lit), night); cc += sunCol * pow(s, 14.) * .5 * (1. - k * .5);
          c = mix(c, cc, k * .93);
        }
        gl_FragColor = vec4(c, 1.);
      }`}));
  m.frustumCulled = false; m.renderOrder = 1; m.userData.u = u;
  return m;
}
