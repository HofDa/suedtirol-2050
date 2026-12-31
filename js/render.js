// The picture: renders the scene into a float buffer, then adds contact shadows
// (ambient occlusion), haze, glow and a soft film look. Watches the frame time
// and steps the quality up or down, so old school laptops stay smooth.
import * as THREE from '../vendor/three.js';

const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }';
const LIN = `uniform sampler2D tDepth; uniform vec2 uNF; uniform vec2 uTan;
  float linZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return uNF.x * uNF.y / (uNF.y - d * (uNF.y - uNF.x)); }
  vec3 vpos(vec2 uv, float z){ return vec3((uv * 2. - 1.) * uTan * z, -z); }`;

// quality steps: pixel ratio, multisampling, contact shadow samples, glow, shadow map, detail (trees, grass)
export const TIERS = [
  {pr: .7, msaa: 0, ao: 0, bloom: 3, shadow: 1024, detail: .55, grass: 0},
  {pr: .85, msaa: 2, ao: 0, bloom: 3, shadow: 1536, detail: .7, grass: .35},
  {pr: 1, msaa: 2, ao: 7, bloom: 4, shadow: 2048, detail: 1, grass: .6},
  {pr: 1.35, msaa: 4, ao: 10, bloom: 5, shadow: 2048, detail: 1.25, grass: 1},
  {pr: 2, msaa: 4, ao: 14, bloom: 5, shadow: 4096, detail: 1.6, grass: 1},
];

export class Picture {
  constructor(canvas, {tier = 2, fixed = false} = {}) {
    const r = this.renderer = new THREE.WebGLRenderer({canvas, antialias: false, powerPreference: 'high-performance', stencil: false, depth: false});
    r.debug.checkShaderErrors = false;
    r.toneMapping = THREE.NoToneMapping; r.info.autoReset = false;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.shadowMap.autoUpdate = false;
    this.fixed = fixed; this.tier = tier; this.good = 0; this.onTier = () => {};
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.qs = new THREE.Scene(); this.qs.add(this.quad); this.qc = new THREE.Camera();
    this.look = {exposure: 1, hazeCol: new THREE.Color(), sunCol: new THREE.Color(), sunView: new THREE.Vector3(), haze: 1, night: 0, bloom: .6, sat: .97, sunDir: new THREE.Vector3(0, 1, 0), blur: 0};
    const S = (frag, uniforms, defines = {}) => new THREE.ShaderMaterial({vertexShader: VERT, fragmentShader: frag, uniforms, defines, depthTest: false, depthWrite: false, toneMapped: false});
    const depthU = {tDepth: {value: null}, uNF: {value: new THREE.Vector2()}, uTan: {value: new THREE.Vector2()}};
    this.depthU = depthU;
    this.mAO = S(`varying vec2 vUv; ${LIN} uniform vec2 uPx; uniform float uProj;
      void main(){
        vec2 uv = (floor(gl_FragCoord.xy) * 2. + .5) * uPx; // exact pixel centres, or flat ground gets bands
        float z = linZ(uv); if (z > uNF.y * .9) { gl_FragColor = vec4(1.); return; }
        vec3 P = vpos(uv, z);
        vec2 dx = vec2(uPx.x, 0.), dy = vec2(0., uPx.y);
        float zl = linZ(uv - dx), zr = linZ(uv + dx), zu = linZ(uv + dy), zd = linZ(uv - dy);
        vec3 Dx = abs(zl - z) < abs(zr - z) ? P - vpos(uv - dx, zl) : vpos(uv + dx, zr) - P;
        vec3 Dy = abs(zd - z) < abs(zu - z) ? P - vpos(uv - dy, zd) : vpos(uv + dy, zu) - P;
        vec3 N = normalize(cross(Dx, Dy));
        float R = clamp(z * .035, 1.1, 14.), pr = min(R * uProj / z, 64.);
        float rot = 6.2831 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
        float ao = 0.;
        for (int i = 0; i < SAMPLES; i++) {
          float a = (float(i) + .5) / float(SAMPLES), t = rot + a * 6.2831 * 2.4;
          vec2 o = vec2(cos(t), sin(t)) * pr * mix(.12, 1., a) * uPx;
          vec2 q = (floor((uv + o) / uPx) + .5) * uPx; if (q.x < 0. || q.y < 0. || q.x > 1. || q.y > 1.) continue;
          vec3 v = vpos(q, linZ(q)) - P; float d2 = dot(v, v), f = max(0., 1. - d2 / (R * R));
          ao += f * f * max(0., dot(v, N) - .02 * R * .3 - z * .0012) / (sqrt(d2) + .05 * R);
        }
        ao = clamp(1. - ao * 2.7 / float(SAMPLES), 0., 1.);
        gl_FragColor = vec4(ao, clamp(z / 4000., 0., 1.), 0., 1.);
      }`, {...depthU, uPx: {value: new THREE.Vector2()}, uProj: {value: 1}}, {SAMPLES: 8});
    this.mDown = S(`varying vec2 vUv; uniform sampler2D tSrc; uniform vec2 uPx; uniform float uCut;
      vec3 s(vec2 o){ vec3 c = min(texture2D(tSrc, vUv + o * uPx).rgb, vec3(24.)); if (uCut > 0.) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(uCut, uCut * 2.2, l); } return c; }
      void main(){ gl_FragColor = vec4((s(vec2(-1., -1.)) + s(vec2(1., -1.)) + s(vec2(-1., 1.)) + s(vec2(1., 1.))) * .25, 1.); }`, {tSrc: {value: null}, uPx: {value: new THREE.Vector2()}, uCut: {value: 0}});
    this.mUp = S(`varying vec2 vUv; uniform sampler2D tSrc, tAdd; uniform vec2 uPx;
      void main(){ vec3 c = texture2D(tSrc, vUv).rgb * 4.;
        c += (texture2D(tSrc, vUv + vec2(uPx.x, 0.)).rgb + texture2D(tSrc, vUv - vec2(uPx.x, 0.)).rgb + texture2D(tSrc, vUv + vec2(0., uPx.y)).rgb + texture2D(tSrc, vUv - vec2(0., uPx.y)).rgb) * 2.;
        c += texture2D(tSrc, vUv + uPx).rgb + texture2D(tSrc, vUv - uPx).rgb + texture2D(tSrc, vUv + vec2(uPx.x, -uPx.y)).rgb + texture2D(tSrc, vUv + vec2(-uPx.x, uPx.y)).rgb;
        gl_FragColor = vec4(c / 16. * 1.05 + texture2D(tAdd, vUv).rgb, 1.); }`, {tSrc: {value: null}, tAdd: {value: null}, uPx: {value: new THREE.Vector2()}});
    this.mOut = S(`varying vec2 vUv; uniform sampler2D tColor, tAO, tBloom; ${LIN}
      uniform vec2 uAoPx; uniform mat3 uCam; uniform float uCamY, uExp, uHaze, uNight, uBloom, uSat, uTime; uniform vec3 uHazeCol, uSunCol, uSunDir;
      // Fast 5-tap depth-aware bilateral AO filter (replaces 16-tap exp loop: +FPS & crisp contact shadows)
      float aoAt(vec2 uv, float z){
        float invZ = 1. / (z * .022 + .28);
        vec2 a0 = texture2D(tAO, uv).xy;
        float w0 = 1.4 / (1. + abs(a0.y * 4000. - z) * invZ);
        float s = a0.x * w0, w = w0;
        vec2 o1 = vec2(.75, .25) * uAoPx, o2 = vec2(-.25, .75) * uAoPx;
        vec2 a1 = texture2D(tAO, uv + o1).xy; float k1 = 1. / (1. + abs(a1.y * 4000. - z) * invZ); s += a1.x * k1; w += k1;
        vec2 a2 = texture2D(tAO, uv - o1).xy; float k2 = 1. / (1. + abs(a2.y * 4000. - z) * invZ); s += a2.x * k2; w += k2;
        vec2 a3 = texture2D(tAO, uv + o2).xy; float k3 = 1. / (1. + abs(a3.y * 4000. - z) * invZ); s += a3.x * k3; w += k3;
        vec2 a4 = texture2D(tAO, uv - o2).xy; float k4 = 1. / (1. + abs(a4.y * 4000. - z) * invZ); s += a4.x * k4; w += k4;
        return s / max(w, 1e-4);
      }
      // Khronos "neutral" curve: keeps the colours the materials have, only rolls off the highlights
      vec3 tone(vec3 c){ float x = min(c.r, min(c.g, c.b)), o = x < .08 ? x - 6.25 * x * x : .04; c -= o; float p = max(c.r, max(c.g, c.b)), s = .76; if (p < s) return c;
        float d = 1. - s, np = 1. - d * d / (p + d - s); c *= np / p; float g = 1. - 1. / (.15 * (p - np) + 1.); return mix(c, vec3(np), g); }
      void main(){
        vec3 c = texture2D(tColor, vUv).rgb; float d0 = texture2D(tDepth, vUv).x;
        if (d0 < 1.) {
          float z = linZ(vUv); vec3 P = vpos(vUv, z);
          #ifdef AO
            float ao = aoAt(vUv, z);
            // Sky-tinted outdoor contact occlusion: cool Alpine sky fill in crevices instead of muddy grey
            vec3 skyFill = mix(vec3(.24, .32, .44), clamp(uHazeCol * .65, vec3(.14), vec3(.52)), .45);
            vec3 aoCol = mix(skyFill, vec3(1.), ao);
            c *= mix(aoCol, vec3(1.), .24 + ao * .22);
          #endif
          vec3 dir = uCam * normalize(P); float dist = length(P), y = uCamY + dir.y * dist;
          float dens = 0.000142 * uHaze * mix(1.55, .52, clamp(y / 950., 0., 1.));
          float f = 1. - exp(-pow(max(dist - 135., 0.) * dens, 1.16));
          float s = max(dot(dir, uSunDir), 0.);
          c = mix(c, uHazeCol + uSunCol * (pow(s, 5.5) * .32 + pow(s, 36.) * .26), f);
        }
        c += texture2D(tBloom, vUv).rgb * uBloom;
        // Keep the map equally bright at the edges of the screen.
        c *= uExp; c = tone(c);
        float l = dot(c, vec3(.2126, .7152, .0722)); c = max(mix(vec3(l), c, uSat), 0.);
        c = mix(c, c * c * (3. - 2. * c), .08);
        c += vec3(.016, .024, .031) * (1. - uNight);
        c = mix(c * 12.92, 1.055 * pow(max(c, vec3(1e-5)), vec3(1. / 2.4)) - .055, step(.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.;
        gl_FragColor = vec4(c, 1.);
      }`, {...depthU, tColor: {value: null}, tAO: {value: null}, tBloom: {value: null}, uAoPx: {value: new THREE.Vector2()}, uCam: {value: new THREE.Matrix3()}, uCamY: {value: 0}, uExp: {value: 1}, uHaze: {value: 1}, uNight: {value: 0}, uBloom: {value: .5}, uSat: {value: 1.08}, uTime: {value: 0}, uHazeCol: {value: new THREE.Color()}, uSunCol: {value: new THREE.Color()}, uSunDir: {value: new THREE.Vector3()}});
    this.setTier(tier);
  }

  get T() { return TIERS[this.tier]; }
  setTier(i) {
    this.tier = Math.max(0, Math.min(TIERS.length - 1, i));
    this.resize(this.w || innerWidth, this.h || innerHeight);
    this.onTier(this.T);
  }

  resize(w, h, T = this.T, pixelRatio = null) {
    this.w = w; this.h = h;
    const pr = pixelRatio ?? Math.min(T.pr, Math.max(1, devicePixelRatio || 1) * Math.min(1, T.pr)), r = this.renderer;
    r.setPixelRatio(pr); r.setSize(w, h, false);
    const W = Math.max(2, Math.floor(w * pr)), Hh = Math.max(2, Math.floor(h * pr));
    for (const t of [this.rt, this.ao, ...(this.chain || []), ...(this.ups || [])]) t?.dispose();
    this.rt?.depthTexture?.dispose();
    const type = r.extensions.has('EXT_color_buffer_float') || r.extensions.has('EXT_color_buffer_half_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
    const depth = new THREE.DepthTexture(W, Hh, THREE.UnsignedIntType); depth.format = THREE.DepthFormat;
    this.rt = new THREE.WebGLRenderTarget(W, Hh, {type, samples: T.msaa, depthTexture: depth, depthBuffer: true, generateMipmaps: false});
    const small = (a, b, ty = type) => new THREE.WebGLRenderTarget(Math.max(2, a), Math.max(2, b), {type: ty, depthBuffer: false, generateMipmaps: false});
    this.ao = T.ao ? small(W >> 1, Hh >> 1) : null;
    if (this.ao) this.ao.texture.minFilter = this.ao.texture.magFilter = THREE.LinearFilter;
    this.chain = Array.from({length: T.bloom}, (_, i) => small(W >> (i + 1), Hh >> (i + 1)));
    this.ups = this.chain.slice(0, -1).map(t => small(t.width, t.height));
    if (T.ao) { this.mAO.defines.SAMPLES = T.ao; this.mAO.needsUpdate = true; }
    if (!!this.mOut.defines.AO !== !!T.ao) { if (T.ao) this.mOut.defines.AO = 1; else delete this.mOut.defines.AO; this.mOut.needsUpdate = true; }
  }

  pass(mat, target) { this.quad.material = mat; this.renderer.setRenderTarget(target); this.renderer.render(this.qs, this.qc); }

  render(scene, camera, split = null) {
    const r = this.renderer, L = this.look, D = this.depthU;
    r.info.reset();
    const target = this.rt;
    if (!split) {
      r.setRenderTarget(target); r.render(scene, camera);
    } else {
      // Keep the full camera projection. Only restrict the pixels cleared and
      // drawn for each year, then run the post-processing chain once.
      const cut = Math.round(target.width * split.fraction);
      const draw = (year, x, width) => {
        split.prepare(year);
        if (!width) return;
        target.scissor.set(x, 0, width, target.height);
        r.setRenderTarget(target);
        r.shadowMap.needsUpdate = true;
        r.render(scene, camera);
      };
      target.scissorTest = true;
      try {
        draw('today', 0, cut);
        draw('future', cut, target.width - cut);
      } finally {
        target.scissorTest = false;
        target.scissor.set(0, 0, target.width, target.height);
      }
    }
    this.sceneInfo = {tri: r.info.render.triangles, calls: r.info.render.calls};
    D.tDepth.value = this.rt.depthTexture; D.uNF.value.set(camera.near, camera.far);
    const ty = Math.tan(camera.fov * Math.PI / 360) / camera.zoom; D.uTan.value.set(ty * camera.aspect, ty);
    if (this.ao) { this.mAO.uniforms.uPx.value.set(1 / this.rt.width, 1 / this.rt.height); this.mAO.uniforms.uProj.value = this.rt.height / (2 * ty); this.pass(this.mAO, this.ao); }
    let src = this.rt;
    this.chain.forEach((t, i) => { const u = this.mDown.uniforms; u.tSrc.value = src.texture; u.uPx.value.set(.75 / src.width, .75 / src.height); u.uCut.value = i ? 0 : L.cut ?? 1.15; this.pass(this.mDown, t); src = t; });
    for (let i = this.ups.length - 1; i >= 0; i--) { const u = this.mUp.uniforms; u.tSrc.value = src.texture; u.tAdd.value = this.chain[i].texture; u.uPx.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.ups[i]); src = this.ups[i]; }
    const u = this.mOut.uniforms;
    u.tColor.value = this.rt.texture; u.tBloom.value = src.texture; u.tAO.value = this.ao?.texture || null; if (this.ao) u.uAoPx.value.set(1 / this.ao.width, 1 / this.ao.height);
    u.uCam.value.setFromMatrix4(camera.matrixWorld); u.uCamY.value = camera.position.y;
    u.uExp.value = L.exposure; u.uHaze.value = L.haze; u.uNight.value = L.night; u.uBloom.value = L.bloom; u.uSat.value = L.sat;
    u.uHazeCol.value.copy(L.hazeCol); u.uSunCol.value.copy(L.sunCol); u.uSunDir.value.copy(L.sunDir);
    this.pass(this.mOut, null);
  }

  // called once per frame with the time since the last one; changes the step slowly
  // and never goes back up more than once to a step that turned out too slow
  watch(ms, busy) {
    if (this.fixed || busy || document.hidden || ms > 1500) { this.n = 0; this.sum = 0; return; }
    this.n = (this.n || 0) + 1; this.sum = (this.sum || 0) + ms;
    if (this.sum < 1400 || this.n < 5) return;
    const avg = this.sum / this.n; this.n = 0; this.sum = 0;
    this.fail ||= {};
    if (avg > 36 && this.tier > 0) { this.fail[this.tier] = (this.fail[this.tier] || 0) + 1; this.good = 0; this.setTier(this.tier - (avg > 75 && this.tier > 1 ? 2 : 1)); }
    else if (avg < 19) { if (++this.good >= 4 && this.tier < TIERS.length - 1 && !(this.fail[this.tier + 1] >= 1) && TIERS[this.tier + 1].pr <= Math.max(1, devicePixelRatio) * 1.35) { this.good = 0; this.setTier(this.tier + 1); } }
    else this.good = 0;
  }
}
