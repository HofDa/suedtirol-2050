// Interactive 3D WebGL Relief Atlas of all of South Tyrol (168 × 108 km).
// Renders the full 200 m DEM, provincial border, live 2023 Province of South Tyrol
// aerial orthophoto, elevation bands and a sun-angle illustration, automated
// scenic flight, all 116 municipalities,
// and 13 Dolomite/Alpine peaks with click-anywhere raycasting and smooth fly-to.
import * as THREE from '../vendor/three.js';
import {OrbitControls} from '../vendor/three.js';
import {inStudyArea} from './terrain.js';
import {WMS, ORTHO_LAYER, inProvince} from './geo.js';

const EXAG = 2.25; // vertical exaggeration in km-scale world units (1 unit = 1 km)

export function createSouthTyrol3D({container, dem, demos, towns, onPick, getLang}) {
  const canvas = document.createElement('canvas');
  canvas.className = 'st3d-cv';
  const overlay = document.createElement('div');
  overlay.className = 'st3d-labels';
  const hud = document.createElement('div');
  hud.className = 'st3d-hud';
  hud.hidden = true;
  const banner = document.createElement('div');
  banner.className = 'st3d-banner';
  banner.hidden = true;

  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, alpha: true, powerPreference: 'high-performance'});
  renderer.debug.checkShaderErrors = false;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  if (!renderer.capabilities.isWebGL2) { renderer.dispose(); throw new Error('no webgl2'); }

  container.replaceChildren(canvas, overlay, hud, banner);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#dcecf4');

  const W0 = dem.width, H0 = dem.height, step = dem.step;
  const spanX = (W0 - 1) * step / 1000; // ~167.8 km
  const spanZ = (H0 - 1) * step / 1000; // ~107.8 km
  const halfX = spanX / 2, halfZ = spanZ / 2;

  const toWorld = (E, N) => {
    const col = (E - dem.west) / step, row = (dem.north - N) / step;
    const x = (col / (W0 - 1)) * spanX - halfX;
    const z = (row / (H0 - 1)) * spanZ - halfZ;
    const c = Math.max(0, Math.min(W0 - 1, Math.round(col)));
    const r = Math.max(0, Math.min(H0 - 1, Math.round(row)));
    const y = (dem.h[r * W0 + c] / 1000) * EXAG;
    return {x, y, z};
  };
  const toUtmFromWorld = (x, z) => ({
    E: dem.west + ((x + halfX) / spanX) * (W0 - 1) * step,
    N: dem.north - ((z + halfZ) / spanZ) * (H0 - 1) * step,
  });

  // --- Camera & Controls ---
  const camera = new THREE.PerspectiveCamera(40, 16 / 10, .4, 600);
  camera.position.set(6, 76, 86);
  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = .08;
  controls.maxPolarAngle = Math.PI * .45;
  controls.minPolarAngle = .15;
  controls.minDistance = 16;
  controls.maxDistance = 320;
  controls.target.set(0, 2.2, 2);
  controls.update();

  // --- Lighting ---
  scene.add(new THREE.HemisphereLight('#eef7ff', '#6c7c66', .9));
  const sun = new THREE.DirectionalLight('#fff5e0', 1.65);
  sun.position.set(-75, 110, -55);
  scene.add(sun);
  const rim = new THREE.DirectionalLight('#b7daf4', .45);
  rim.position.set(80, 45, 70);
  scene.add(rim);

  // --- Relief Mesh (280 × 180 = 100k tris, packed Uint8/Int8/Uint16 buffers: ~2.5x smaller GPU upload & zero array churn) ---
  const NX = 280, NZ = 180;
  const pos = new Float32Array(NX * NZ * 3);
  const nors = new Int8Array(NX * NZ * 3);
  const uvs = new Float32Array(NX * NZ * 2);
  const col = new Uint8Array(NX * NZ * 3);
  const insideFlag = new Uint8Array(NX * NZ);
  const borderFlag = new Uint8Array(NX * NZ);

  const sampleH = (c, r) => {
    const ci = c < 0 ? 0 : c >= W0 ? W0 - 1 : c | 0, ri = r < 0 ? 0 : r >= H0 ? H0 - 1 : r | 0;
    return dem.h[ri * W0 + ci];
  };
  const isIn = (c, r) => {
    if (!dem.inside) return 1;
    const ci = c < 0 ? 0 : c >= W0 ? W0 - 1 : c | 0, ri = r < 0 ? 0 : r >= H0 ? H0 - 1 : r | 0;
    return dem.inside[ri * W0 + ci] ? 1 : 0;
  };
  const invSpanStep = EXAG / (4 * step);

  for (let j = 0; j < NZ; j++) {
    const vFrac = j / (NZ - 1), row = vFrac * (H0 - 1), z = vFrac * spanZ - halfZ;
    for (let i = 0; i < NX; i++) {
      const uFrac = i / (NX - 1), colF = uFrac * (W0 - 1), x = uFrac * spanX - halfX;
      const idx = j * NX + i, i3 = idx * 3, i2 = idx * 2;
      const h = sampleH(colF, row);
      pos[i3] = x; pos[i3 + 1] = (h / 1000) * EXAG; pos[i3 + 2] = z;
      uvs[i2] = uFrac; uvs[i2 + 1] = 1 - vFrac;

      const dx = (sampleH(colF + 2, row) - sampleH(colF - 2, row)) * invSpanStep;
      const dz = (sampleH(colF, row + 2) - sampleH(colF, row - 2)) * invSpanStep;
      const ny = 1 / Math.sqrt(dx * dx + 1 + dz * dz), nl = 127 * ny;
      nors[i3] = (-dx * nl) | 0; nors[i3 + 1] = nl | 0; nors[i3 + 2] = (-dz * nl) | 0;

      const ins = isIn(colF, row);
      insideFlag[idx] = ins;
      borderFlag[idx] = ins && (!isIn(colF + 2, row) || !isIn(colF - 2, row) || !isIn(colF, row + 2) || !isIn(colF, row - 2) || !isIn(colF + 2, row + 2) || !isIn(colF - 2, row - 2)) ? 1 : 0;

      // Alpine hypsometric color ramp (scalar math, zero temporary arrays)
      let r0, g0, b0;
      if (h < 900) { const t = h > 200 ? (h - 200) / 700 : 0; r0 = .38 + .15 * t; g0 = .63 + .08 * t; b0 = .36 + .07 * t; }
      else if (h < 1850) { const t = (h - 900) / 950; r0 = .29 + .26 * t; g0 = .50 + .12 * t; b0 = .30 + .11 * t; }
      else if (h < 2650) { const t = (h - 1850) / 800; r0 = .64 + .20 * t; g0 = .61 + .22 * t; b0 = .53 + .28 * t; }
      else { const t = h < 3500 ? (h - 2650) / 850 : 1; r0 = .88 + .10 * t; g0 = .90 + .09 * t; b0 = .93 + .07 * t; }

      const steep = 1 - ny;
      if (steep > .22 && h > 1300) {
        const k = Math.min(.72, (steep - .22) * 2.2);
        r0 += (.76 - r0) * k; g0 += (.74 - g0) * k; b0 += (.70 - b0) * k;
      }
      col[i3] = (r0 * 255) | 0; col[i3 + 1] = (g0 * 255) | 0; col[i3 + 2] = (b0 * 255) | 0;
    }
  }

  const indices = new Uint16Array((NX - 1) * (NZ - 1) * 6);
  let ptr = 0;
  for (let j = 0; j < NZ - 1; j++) for (let i = 0; i < NX - 1; i++) {
    const a = j * NX + i, b = a + 1, c = a + NX + 1, d = a + NX;
    indices[ptr++] = a; indices[ptr++] = d; indices[ptr++] = b;
    indices[ptr++] = b; indices[ptr++] = d; indices[ptr++] = c;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nors, 3, true));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3, true));
  geo.setAttribute('aIn', new THREE.BufferAttribute(insideFlag, 1));
  geo.setAttribute('aEdge', new THREE.BufferAttribute(borderFlag, 1));
  geo.setIndex(new THREE.BufferAttribute(indices, 1));

  const uniforms = {
    uPhoto: {value: null},
    uHasPhoto: {value: 0},
    uMode: {value: 0}, // 0=photo, 1=climate/elevation zones, 2=solar insolation potential
    uSun: {value: new THREE.Vector3(-.52, .74, -.42).normalize()},
  };
  const terrainMat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec3 color;
      attribute float aIn;
      attribute float aEdge;
      varying vec3 vCol;
      varying vec3 vNor;
      varying vec3 vWNor;
      varying vec2 vUv;
      varying float vIn;
      varying float vEdge;
      varying float vY;
      void main() {
        vCol = color;
        vNor = normalize(normalMatrix * normal);
        vWNor = normalize(normal);
        vUv = uv;
        vIn = aIn;
        vEdge = aEdge;
        vY = position.y;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform sampler2D uPhoto;
      uniform float uHasPhoto;
      uniform float uMode;
      uniform vec3 uSun;
      varying vec3 vCol;
      varying vec3 vNor;
      varying vec3 vWNor;
      varying vec2 vUv;
      varying float vIn;
      varying float vEdge;
      varying float vY;
      vec3 climateRamp(float elev) {
        vec3 c0 = vec3(0.90, 0.56, 0.30); // < 450 m warm valley (Etsch / Bozen)
        vec3 c1 = vec3(0.55, 0.78, 0.40); // 450-1000 m mild valley & orchard belt
        vec3 c2 = vec3(0.22, 0.54, 0.34); // 1000-1850 m mountain forest
        vec3 c3 = vec3(0.76, 0.80, 0.48); // 1850-2450 m alpine meadow / timberline
        vec3 c4 = vec3(0.68, 0.73, 0.80); // 2450-2950 m high rock / nival
        vec3 c5 = vec3(0.93, 0.97, 1.00); // > 2950 m glacier & eternal snow
        vec3 col = mix(c0, c1, smoothstep(260., 700., elev));
        col = mix(col, c2, smoothstep(820., 1350., elev));
        col = mix(col, c3, smoothstep(1750., 2100., elev));
        col = mix(col, c4, smoothstep(2380., 2680., elev));
        col = mix(col, c5, smoothstep(2850., 3180., elev));
        float contour = 1.0 - smoothstep(0.0, 18.0, abs(mod(elev, 250.0) - 125.0) - 107.0);
        return col * (1.0 - contour * 0.14);
      }
      vec3 solarRamp(vec3 wn) {
        // Fixed southern light with the vertical exaggeration removed.
        vec3 southSun = normalize(vec3(0.08, 0.68, 0.73));
        vec3 actual = normalize(wn * vec3(1., ${EXAG.toFixed(2)}, 1.));
        float ins = max(0., dot(actual, southSun));
        vec3 low = vec3(0.16, 0.27, 0.54);
        vec3 mid = vec3(0.18, 0.64, 0.62);
        vec3 warm = vec3(0.96, 0.76, 0.22);
        vec3 hot = vec3(0.96, 0.36, 0.18);
        vec3 col = mix(low, mid, smoothstep(0.08, 0.42, ins));
        col = mix(col, warm, smoothstep(0.42, 0.72, ins));
        return mix(col, hot, smoothstep(0.72, 0.96, ins));
      }
      void main() {
        float elev = vY * (1000.0 / ${EXAG.toFixed(2)});
        vec3 base = vCol;
        if (uMode < 0.5) {
          if (uHasPhoto > 0.5) {
            vec3 ph = texture2D(uPhoto, vUv).rgb;
            ph = clamp(pow(max(ph, 0.0), vec3(0.84)) * 1.16, 0.0, 1.0);
            base = mix(base, ph, 0.54 * smoothstep(0.1, 0.9, vIn) + 0.14);
          }
        } else if (uMode < 1.5) {
          base = climateRamp(elev);
        } else {
          base = solarRamp(normalize(vWNor));
        }
        // Bright crisp Alpine daylight hillshade + sky ambient
        vec3 n = normalize(vNor);
        float ndl = max(dot(n, normalize(vec3(-0.48, 0.76, -0.42))), 0.0);
        float hemi = 0.68 + 0.32 * max(n.y, 0.0);
        vec3 lit = base * (vec3(0.62, 0.70, 0.78) * hemi + vec3(0.82, 0.78, 0.68) * ndl);
        lit = clamp(lit * (uMode > 0.5 ? 1.18 : 1.12), 0.0, 1.0);
        // Soft misty pale-slate surround outside South Tyrol so the province pops like an emerald relief
        float lum = dot(lit, vec3(0.299, 0.587, 0.114));
        vec3 outsideCol = mix(vec3(lum * 0.92 + 0.12), vec3(0.83, 0.89, 0.92), 0.64);
        vec3 c = mix(outsideCol, lit, smoothstep(0.15, 0.85, vIn));
        // Crisp luminous provincial border line
        c = mix(c, vec3(0.98, 1.0, 0.96), smoothstep(0.32, 0.88, vEdge) * 0.78);
        gl_FragColor = vec4(c, 1.0);
      }`,
  });

  const terrain = new THREE.Mesh(geo, terrainMat);
  scene.add(terrain);

  // --- Museum-style relief pedestal skirt ---
  {
    const baseY = -3.4, sv = [];
    const addWall = (pts, flip) => {
      for (let k = 0; k < pts.length - 1; k++) {
        const a = pts[k], b = pts[k + 1];
        if (flip) sv.push(a[0], a[1], a[2], b[0], baseY, b[2], b[0], b[1], b[2], a[0], a[1], a[2], a[0], baseY, a[2], b[0], baseY, b[2]);
        else sv.push(a[0], a[1], a[2], b[0], b[1], b[2], b[0], baseY, b[2], a[0], a[1], a[2], b[0], baseY, b[2], a[0], baseY, a[2]);
      }
    };
    const rowPts = j => Array.from({length: NX}, (_, i) => { const k = (j * NX + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; });
    const colPts = i => Array.from({length: NZ}, (_, j) => { const k = (j * NX + i) * 3; return [pos[k], pos[k + 1], pos[k + 2]]; });
    addWall(rowPts(0), true); addWall(rowPts(NZ - 1), false);
    addWall(colPts(0), false); addWall(colPts(NX - 1), true);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.Float32BufferAttribute(sv, 3));
    sg.computeVertexNormals();
    scene.add(new THREE.Mesh(sg, new THREE.MeshLambertMaterial({color: '#2e473d'})));
  }

  // Stream real province-wide 2023 aerial orthophoto asynchronously (250 KB)
  {
    const E0 = dem.west, N1 = dem.north, E1 = dem.west + (W0 - 1) * step, N0 = dem.north - (H0 - 1) * step;
    const url = `${WMS}?service=WMS&version=1.3.0&request=GetMap&styles=&crs=EPSG:25832&format=image/jpeg&layers=${ORTHO_LAYER}&bbox=${E0},${N0},${E1},${N1}&width=1440&height=926`;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const tex = new THREE.Texture(img);
      tex.minFilter = THREE.LinearMipmapLinearFilter;
      tex.generateMipmaps = true;
      tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
      tex.needsUpdate = true;
      uniforms.uPhoto.value = tex;
      uniforms.uHasPhoto.value = 1;
      dirty = true;
    };
    img.src = url;
  }

  // --- 116 Municipality Dots (InstancedMesh) ---
  const m4 = new THREE.Matrix4();
  const townDotsGeo = new THREE.SphereGeometry(.42, 10, 8);
  const townDotsMat = new THREE.MeshBasicMaterial({color: '#ffffff'});
  const townMesh = new THREE.InstancedMesh(townDotsGeo, townDotsMat, Math.max(1, towns.length));
  const townPos = towns.map(tw => {
    const centre = demos[tw.demo] || tw;
    return toWorld(centre.E, centre.N);
  });
  const cDemo = new THREE.Color('#ffcf5c'), cTown = new THREE.Color('#ffffff');
  towns.forEach((tw, i) => {
    const p = townPos[i];
    const isDemo = Boolean(demos[tw.demo]);
    const sc = isDemo ? 1.55 : .85;
    townMesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y + .42 * sc, p.z).scale(new THREE.Vector3(sc, sc, sc)));
    townMesh.setColorAt(i, isDemo ? cDemo : cTown);
  });
  townMesh.instanceMatrix.needsUpdate = true;
  if (townMesh.instanceColor) townMesh.instanceColor.needsUpdate = true;
  scene.add(townMesh);

  // --- Selection Beacon (pulsing coral pin + glowing ring) ---
  const selGroup = new THREE.Group();
  const selStem = new THREE.Mesh(new THREE.CylinderGeometry(.14, .06, 4.2, 8), new THREE.MeshBasicMaterial({color: '#e8725f'}));
  selStem.position.y = 2.1;
  const selHead = new THREE.Mesh(new THREE.SphereGeometry(.85, 16, 12), new THREE.MeshBasicMaterial({color: '#e8725f'}));
  selHead.position.y = 4.3;
  const selRing = new THREE.Mesh(new THREE.RingGeometry(1.1, 1.75, 28).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({color: '#ffcf5c', transparent: true, opacity: .9, side: THREE.DoubleSide}));
  selRing.position.y = .35;
  selGroup.add(selStem, selHead, selRing);
  selGroup.visible = false;
  scene.add(selGroup);

  // --- Floating HTML Labels (Towns + 13 Alpine Peaks) ---
  const labels = [];
  const makeLabel = (cls, html, pos3, onclick, extra = {}) => {
    const el = document.createElement(onclick ? 'button' : 'span');
    el.className = cls;
    if (onclick) { el.type = 'button'; el.onclick = onclick; }
    el.innerHTML = html;
    overlay.append(el);
    const item = {el, pos: pos3, isDemo: cls.includes('demo'), hw: 48, ...extra};
    labels.push(item);
    return item;
  };

  const demoList = Object.values(demos);
  // Single InstancedMesh for all 116 flagship stems (saves 115 draw calls!)
  const stemMesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(.08, .08, 2.5, 6), new THREE.MeshBasicMaterial({color: '#1d3b30'}), Math.max(1, demoList.length));
  const demoItems = demoList.map((d, i) => {
    const p = toWorld(d.E, d.N);
    stemMesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y + 1.25, p.z));
    return {
      d,
      item: makeLabel('st3d-pin demo', `<span>${d.name.de}</span>`, new THREE.Vector3(p.x, p.y + 2.8, p.z), () => {
        flyTo(d.E, d.N, 36);
        onPick(d.E, d.N, {demo: d.id, de: d.name.de, it: d.name.it, en: d.name.en});
      }, {demoId: d.id}),
    };
  });
  stemMesh.instanceMatrix.needsUpdate = true;
  scene.add(stemMesh);

  // Peak labels from dem.labels
  for (const l of dem.labels || []) {
    if (l.kind !== 'peak') continue;
    const E = dem.west + l.col * step, N = dem.north - l.row * step;
    const p = toWorld(E, N);
    makeLabel('st3d-peak', `▲ ${l.name}`, new THREE.Vector3(p.x, p.y + 1.3, p.z), null);
  }

  let activeFilter = null, selected = null, measure = true;
  const demoToTownId = new Map();
  for (const tw of towns) if (tw.demo) demoToTownId.set(tw.demo, tw.id);
  function refreshLabels() {
    const l = getLang?.() || 'de';
    for (const {d, item} of demoItems) {
      const full = d.name[l] || d.name.de;
      const short = (d.short?.[l] || (l === 'it' ? d.name.it : d.name.de)).replace(/\s*\([^)]*\)/, '');
      item.el.querySelector('span').textContent = short;
      item.el.title = full;
      item.el.setAttribute('aria-label', full);
      measure = true;
    }
    labelsDirty = true; dirty = true;
  }

  // --- Smooth Fly-To & Guided Scenic Province Flight ---
  let flight = null, tourStops = null, tourIdx = 0, tourOnEnd = null, dirty = true, labelsDirty = true, running = true;
  controls.addEventListener('change', () => { dirty = true; labelsDirty = true; });
  const TOUR_WAYPOINTS = [
    {E: 626000, N: 5170000, dist: 50, dx: -.35, dz: .94, label: {de: '☀️ Vinschgau & Ortler · Graun, Mals, Prad & Schlanders', it: '☀️ Val Venosta e Ortles · Curon, Malles, Prato e Silandro', en: '☀️ Vinschgau & Ortler · Graun, Mals, Prad & Schlanders'}},
    {E: 662000, N: 5169000, dist: 46, dx: -.2, dz: .98, label: {de: '🌴 Burggrafenamt · Meran, Lana, Ulten & Passeier', it: '🌴 Burgraviato · Merano, Lana, Ultimo e Passiria', en: '🌴 Burggrafenamt · Merano, Lana, Ulten & Passeier'}},
    {E: 675500, N: 5138000, dist: 52, dx: .28, dz: .96, label: {de: '🏙️ Etschtal & Überetsch · Bozen, Eppan, Kaltern, Leifers & Salurn', it: '🏙️ Val d’Adige e Oltradige · Bolzano, Appiano, Laives e Salorno', en: '🏙️ Adige Valley · Bolzano, Eppan, Laives, Kaltern & Salorno'}},
    {E: 705000, N: 5157000, dist: 48, dx: -.32, dz: .95, label: {de: '⛰️ Dolomiten · Kastelruth, St. Ulrich, Welschnofen, Villnöß & Corvara', it: '⛰️ Dolomiti · Castelrotto, Ortisei, Nova Levante, Funes e Corvara', en: '⛰️ Dolomites · Kastelruth, Ortisei, Welschnofen, Villnöß & Corvara'}},
    {E: 740000, N: 5184000, dist: 52, dx: .35, dz: .94, label: {de: '🌲 Pustertal & Drei Zinnen · Bruneck, Ahrntal, Innichen & Sexten', it: '🌲 Val Pusteria e Tre Cime · Brunico, Tures, San Candido e Sesto', en: '🌲 Puster Valley & Three Peaks · Bruneck, Taufers, Innichen & Sexten'}},
    {E: 693000, N: 5185000, dist: 52, dx: .15, dz: .99, label: {de: '🏰 Eisacktal & Wipptal · Klausen, Brixen, Sterzing & Brenner', it: '🏰 Valle Isarco e Wipptal · Chiusa, Bressanone, Vipiteno e Brennero', en: '🏰 Eisacktal & Wipptal · Klausen, Brixen, Sterzing & Brenner'}},
  ];
  function stopTour() {
    tourStops = null;
    banner.hidden = true;
    tourOnEnd?.(); tourOnEnd = null;
  }
  function stepTour() {
    if (!tourStops) return;
    if (tourIdx >= tourStops.length) {
      stopTour();
      flight = {p0: camera.position.clone(), t0: controls.target.clone(), p1: home.clone(), t1: centre.clone(), start: performance.now(), ms: 1200};
      return;
    }
    const s = tourStops[tourIdx++];
    const p = toWorld(s.E, s.N), t1 = new THREE.Vector3(p.x, p.y + .6, p.z);
    const p1 = new THREE.Vector3(t1.x + s.dx * s.dist * .82, t1.y + s.dist * .62, t1.z + s.dz * s.dist * .82);
    const l = getLang?.() || 'de';
    banner.textContent = s.label[l] || s.label.de;
    banner.hidden = false;
    flight = {p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), ms: 2600, holdUntil: performance.now() + 4100};
    dirty = true;
  }
  function startTour(onEnd) {
    if (tourStops) { stopTour(); return false; }
    tourStops = TOUR_WAYPOINTS; tourIdx = 0; tourOnEnd = onEnd || null;
    stepTour();
    return true;
  }
  function flyTo(E, N, dist = 42) {
    if (tourStops) stopTour();
    const p = toWorld(E, N);
    const t1 = new THREE.Vector3(p.x, p.y + .6, p.z);
    const dir = camera.position.clone().sub(controls.target);
    dir.y = 0;
    if (dir.lengthSq() < 1) dir.set(0, 0, 1);
    dir.normalize();
    const p1 = new THREE.Vector3(t1.x + dir.x * dist * .78, t1.y + dist * .68, t1.z + dir.z * dist * .78);
    flight = {p0: camera.position.clone(), t0: controls.target.clone(), p1, t1, start: performance.now(), ms: 850};
    dirty = true;
  }

  function setMarker(E, N, shouldFly = false) {
    if (!inProvince(E, N)) { selGroup.visible = false; return; }
    const p = toWorld(E, N);
    selected = demoItems.find(({d}) => Math.hypot(d.E - E, d.N - N) < 1)?.item || null;
    labelsDirty = true;
    selGroup.position.set(p.x, p.y, p.z);
    selGroup.visible = true;
    if (shouldFly) flyTo(E, N, 44);
    dirty = true;
  }

  function setFilter(matchedSet) {
    activeFilter = matchedSet;
    towns.forEach((tw, i) => {
      const p = townPos[i];
      const show = !matchedSet || matchedSet.has(tw.id);
      const isDemo = Boolean(demos[tw.demo]);
      const sc = show ? (isDemo ? 1.55 : .85) : 0;
      townMesh.setMatrixAt(i, m4.makeTranslation(p.x, p.y + .42 * sc, p.z).scale(new THREE.Vector3(sc, sc, sc)));
    });
    townMesh.instanceMatrix.needsUpdate = true;
    labelsDirty = true;
    dirty = true;
  }

  // --- Pointer Picking & Hover Elevation Readout ---
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  let down = null, lastHover = 0;
  canvas.addEventListener('pointerdown', e => { down = {x: e.clientX, y: e.clientY, t: performance.now()}; flight = null; if (tourStops) stopTour(); });
  canvas.addEventListener('pointerleave', () => { hud.hidden = true; });
  canvas.addEventListener('pointermove', e => {
    if (e.buttons || performance.now() - lastHover < 85) return;
    lastHover = performance.now();
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObject(terrain, false);
    if (!hits.length) { hud.hidden = true; return; }
    const pt = hits[0].point, {E, N} = toUtmFromWorld(pt.x, pt.z);
    if (!inStudyArea(dem, E, N)) { hud.hidden = true; return; }
    const elev = Math.round(pt.y * 1000 / EXAG);
    let near = null, nd = 5500;
    for (const tw of towns) { const d = Math.hypot(tw.E - E, tw.N - N); if (d < nd) { nd = d; near = tw; } }
    const l = getLang?.() || 'de';
    const name = near ? (l === 'it' ? near.it : near.de) : '';
    hud.textContent = `🏔️ ${elev.toLocaleString(l)} m${name ? ` · ${name}` : ''}`;
    hud.hidden = false;
  });
  canvas.addEventListener('pointerup', e => {
    if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6 || performance.now() - down.t > 500) return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    // 1) Check municipality dot hit first
    const dotHits = ray.intersectObject(townMesh, false);
    if (dotHits.length && dotHits[0].instanceId != null) {
      const tw = towns[dotHits[0].instanceId];
      if (tw) {
        const {E, N} = demos[tw.demo] || tw;
        flyTo(E, N, 38); onPick(E, N, tw); return;
      }
    }
    // 2) Otherwise raycast anywhere on the 3D South Tyrol relief mesh
    const hits = ray.intersectObject(terrain, false);
    if (hits.length) {
      const pt = hits[0].point;
      const {E, N} = toUtmFromWorld(pt.x, pt.z);
      onPick(E, N, null);
    }
  });

  // --- Resize & Animation Loop ---
  const v3 = new THREE.Vector3();
  // Fit all 116 centres, allowing for perspective and the viewport shape.
  // Resize the initial view without interfering with a teacher's chosen zoom.
  const centre = controls.target.clone(), home = camera.position.clone();
  const back = home.clone().sub(centre).normalize();
  const right = new THREE.Vector3().crossVectors(camera.up, back).normalize();
  const up = new THREE.Vector3().crossVectors(back, right);
  let cw = 800, ch = 480;
  function resize() {
    const r = container.getBoundingClientRect();
    cw = Math.max(200, Math.round(r.width));
    ch = Math.max(200, Math.round(r.height));
    camera.aspect = cw / ch;
    const initial = !flight && camera.position.distanceTo(home) < .1 && centre.distanceTo(controls.target) < .1;
    const tan = Math.tan(camera.fov * Math.PI / 360);
    let distance = 90;
    for (const {item} of demoItems) {
      const v = v3.copy(item.pos).sub(centre);
      distance = Math.max(distance, v.dot(back) + Math.max(Math.abs(v.dot(right)) / (camera.aspect * .91), Math.abs(v.dot(up)) / .83) / tan);
    }
    home.copy(centre).addScaledVector(back, distance);
    if (initial) camera.position.copy(home);
    measure = true;
    camera.updateProjectionMatrix();
    renderer.setSize(cw, ch, false);
    labelsDirty = true;
    dirty = true;
  }
  const ro = new ResizeObserver(resize);
  ro.observe(container);
  resize();

  const io = new IntersectionObserver(ents => { running = ents[0]?.isIntersecting ?? true; });
  io.observe(container);

  function projectLabels() {
    const camDist = camera.position.distanceTo(controls.target);
    // Measure only on resize or language change, in a single layout pass.
    if (measure) {
      for (const lb of labels) lb.el.style.display = '';
      for (const lb of labels) {
        lb.hw = lb.el.offsetWidth / 2;
        lb.h = lb.el.offsetHeight;
        lb.shown = true;
      }
      measure = false;
    }
    const taken = [];
    // Keep each label at the actual point. Cull collisions with higher-priority
    // towns instead of shifting a label to a neighbouring valley.
    for (const lb of selected ? [selected, ...labels] : labels) {
      if (lb === selected && taken[0]?.lb === selected) continue;
      const hidden = activeFilter && !activeFilter.has(demoToTownId.get(lb.demoId));
      v3.copy(lb.pos).project(camera);
      const x = (v3.x * .5 + .5) * cw, y = (-v3.y * .5 + .5) * ch;
      const visible = !hidden && v3.z > -1 && v3.z < 1 && (lb.isDemo || camDist < 95)
        && x > lb.hw + 4 && x < cw - lb.hw - 4 && y > lb.h + 6 && y < ch - 4
        && !taken.some(q => Math.abs(q.x - x) < q.lb.hw + lb.hw + 8
          && y - lb.h < q.y + 7 && q.y - q.lb.h < y + 7);
      if (lb.shown !== visible) { lb.el.style.display = visible ? '' : 'none'; lb.shown = visible; }
      if (!visible) continue;
      taken.push({lb, x, y});
      const tr = `translate(${(x - lb.hw).toFixed(1)}px, ${(y - lb.h).toFixed(1)}px)`;
      if (lb.tr !== tr) { lb.tr = tr; lb.el.style.transform = tr; }
    }
  }

  let raf = 0, lastPulse = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    if (!running || document.hidden) return;
    if (flight) {
      const k = reduce && !tourStops ? 1 : Math.min(1, (now - flight.start) / flight.ms);
      const e = k < .5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2;
      camera.position.lerpVectors(flight.p0, flight.p1, e);
      controls.target.lerpVectors(flight.t0, flight.t1, e);
      if (k >= 1) {
        if (tourStops) {
          if (now >= (flight.holdUntil || 0)) stepTour();
        } else flight = null;
      }
      dirty = true; labelsDirty = true;
    }
    controls.update();
    if (!reduce && selGroup.visible && (dirty || now - lastPulse >= 80)) {
      lastPulse = now;
      const s = 1 + Math.sin(now * .0045) * .22;
      selRing.scale.set(s, s, 1);
      selRing.material.opacity = .88 - Math.sin(now * .0045) * .22;
      dirty = true;
    }
    if (!dirty) return;
    renderer.render(scene, camera);
    if (labelsDirty) { projectLabels(); labelsDirty = false; }
    dirty = false;
  }
  raf = requestAnimationFrame(frame);

  return {
    setMarker,
    flyTo,
    setFilter,
    refreshLabels,
    setLayer(mode) {
      uniforms.uMode.value = mode === 'climate' ? 1 : mode === 'solar' ? 2 : 0;
      dirty = true;
    },
    toggleFlight: startTour,
    stopFlight: stopTour,
    reset() {
      if (tourStops) stopTour();
      flight = {p0: camera.position.clone(), t0: controls.target.clone(), p1: home.clone(), t1: centre.clone(), start: performance.now(), ms: 850};
    },
    dispose() { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); controls.dispose(); renderer.dispose(); },
  };
}
