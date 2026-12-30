// The walk past the places of today (map,
// tasks for each stop, lines to write on) and the strategy sheet that turns what
// they saw into something for 2050. Vector map, so it prints sharp.
import {officialPage} from './entdecken.js';
import {walksFor} from './runde.js';
import {walkStart, kindOf, spotName, speciesName, dating, tasksFor, toCompare, LIVED_IN, X, x} from './aufgaben.js';
import {pick, lang, t} from './texts.js';

const T = (de, it, en) => ({de, it, en});
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const p = o => esc(pick(o));
const km = m => (m / 1000).toLocaleString(lang, {minimumFractionDigits: 1, maximumFractionDigits: 1});
const lines = n => '<div class="line"></div>'.repeat(n);

export const RUNDE = {
  id: 'runde', name: T('Runde durch den Ort', 'Giro per il paese', 'Walk through the place'),
  indoors: T('Im Klassenzimmer oder ohne Karte', 'In classe o senza mappa', 'Indoors or without a map'),
  sketch: T('Zeichnet einen öffentlichen Ort aus dem Gedächtnis. Markiert Schatten, Treffpunkte und eine Barriere. Was habt ihr selbst beobachtet? Was müsst ihr noch prüfen?', 'Disegnate a memoria un luogo pubblico. Segnate l’ombra, i punti di ritrovo e un ostacolo. Che cosa avete osservato? Che cosa resta da verificare?', 'Sketch a public place from memory. Mark shade, meeting points and a barrier. What have you observed yourselves? What do you still need to check?'),
  group: T('Gruppe:', 'Gruppo:', 'Group:'), date: T('Datum:', 'Data:', 'Date:'),
  choose: T('Wählt eure Gemeinde und öffnet dort „Runde mit Arbeitsblatt“. Oder zeichnet einen vertrauten Ort direkt hier.', 'Scegliete il comune e aprite «Giro con scheda». Oppure disegnate qui un luogo che conoscete.', 'Choose your municipality and open “Walk and worksheet”. Or draw a familiar place below.'),
  south: T('Orte in Südtirol', 'Luoghi in Alto Adige', 'Places in South Tyrol'),
  wait: T('Karte und Weg werden geladen …', 'Carico la mappa e il percorso …', 'Loading the map and the route …'),
  fail: T('Die Karte konnte nicht geladen werden. Bitte versucht es später noch einmal.', 'Non è stato possibile caricare la mappa. Riprovate più tardi.', 'The map could not be loaded. Please try again later.'),
  none: T('Für diesen Ort sind keine besonderen Orte in den Listen. Fragt im Ort nach: Welcher Baum, welches Haus, welcher Platz ist euch wichtig? Zeichnet sie selbst in die Karte ein.', 'Per questo luogo le liste non contengono luoghi speciali. Chiedete in paese: quale albero, quale casa, quale piazza è importante per voi? Disegnateli voi sulla mappa.', 'The lists hold no special places here. Ask around: which tree, which house, which square matters to you? Draw them on the map yourselves.'),
  look: T('In 3D ansehen', 'Guarda in 3D', 'See it in 3D'),
  teacher: T('Für die Lehrperson:', 'Per l’insegnante:', 'For the teacher:'),
  check: T('Der Weg wurde vom Computer aus der Straßenkarte berechnet und nicht vor Ort geprüft. Geht ihn vorher selbst ab und achtet auf Verkehr, Steigungen, Baustellen und private Wege. Prüft auch die Angaben zu den Orten: Sie stammen aus amtlichen Listen und OpenStreetMap und können veraltet sein.', 'Il percorso è stato calcolato dal computer sulla mappa stradale e non è stato verificato sul posto. Percorretelo prima voi e fate attenzione a traffico, pendenze, cantieri e strade private. Controllate anche le informazioni sui luoghi: vengono da elenchi ufficiali e da OpenStreetMap e possono essere superate.', 'The route was calculated by computer from the street map and has not been checked on site. Walk it yourselves first and look out for traffic, slopes, building sites and private paths. Also check the details about the places: they come from official lists and OpenStreetMap and may be out of date.'),
  rules: T('Bleibt zusammen und auf dem Gehweg. Betretet keine privaten Grundstücke, und reißt an alten Bäumen nichts ab. Fragt, bevor ihr jemanden fotografiert oder befragt, und schreibt keine Namen auf.', 'Restate insieme e sul marciapiede. Non entrate nelle proprietà private e non strappate niente dai vecchi alberi. Chiedete prima di fotografare o intervistare qualcuno e non scrivete nomi.', 'Stay together and on the pavement. Do not enter private property, and do not tear anything off old trees. Ask before you photograph or interview anyone, and do not write down names.'),
  others: T('Noch mehr Orte zum Entdecken:', 'Altri luoghi da scoprire:', 'More places to discover:'),
  missing: T('Was fehlt auf dieser Karte? Sucht unterwegs einen Ort, der euch wichtig ist, und zeichnet ihn ein.', 'Che cosa manca su questa mappa? Durante il giro cercate un luogo importante per voi e disegnatelo.', 'What is missing on this map? On the way, find a place that matters to you and draw it in.'),
  back: T('Zurück in der Klasse: Welcher Ort hat euch überrascht? Welcher braucht am dringendsten Hilfe, damit es ihn 2050 noch gibt? Macht daraus eine Strategie (nächstes Blatt).', 'Di nuovo in classe: quale luogo vi ha sorpreso? Quale ha più bisogno di aiuto per esserci ancora nel 2050? Fatene una strategia (scheda successiva).', 'Back in class: which place surprised you? Which one needs help most urgently so that it still exists in 2050? Turn that into a strategy (next sheet).'),
};

// the two places to compare: the same boxes at both, then the difference
export const VERGLEICH = {
  boxes: [T('Uhrzeit', 'Ora', 'Time'), T('Luft in °C', 'Aria in °C', 'Air in °C'), T('Boden in °C', 'Suolo in °C', 'Ground in °C'), T('Asphalt, Beton, Stein (von 10)', 'Asfalto, cemento, pietra (su 10)', 'Asphalt, concrete, stone (out of 10)'), T('Schatten (von 10)', 'Ombra (su 10)', 'Shade (out of 10)'), T('Sitzplätze im Schatten', 'Posti a sedere all’ombra', 'Seats in the shade')],
  how: T('Messt an beiden Orten genau gleich und bald nacheinander, am besten an einem sonnigen Tag. Ohne Thermometer: Legt kurz den Handrücken auf den Boden und schreibt kalt, lau, warm oder heiß.', 'Misurate nei due luoghi allo stesso modo e a breve distanza di tempo, meglio in una giornata di sole. Senza termometro: toccate un attimo il suolo con il dorso della mano e scrivete freddo, tiepido, caldo o bollente.', 'Measure in exactly the same way at both places and soon after each other, best on a sunny day. No thermometer? Touch the ground briefly with the back of your hand and write cold, lukewarm, warm or hot.'),
  type: T('Tippt die Werte danach in der 3D-Karte beim jeweiligen Ort ein.', 'Poi inserite i valori nella mappa 3D, nel luogo corrispondente.', 'Then type the values into the 3D map at each place.'),
  title: T('Heiß und kühl im Vergleich', 'Caldo e fresco a confronto', 'Hot and cool compared'),
  gap: T('Unterschied: Luft ________ °C, Boden ________ °C', 'Differenza: aria ________ °C, suolo ________ °C', 'Difference: air ________ °C, ground ________ °C'),
  asks: [T('Die Karte hat nur vermutet, welcher Ort heiß ist und welcher kühl. Stimmt es? Woran liegt es?', 'La mappa ha solo ipotizzato quale luogo è caldo e quale fresco. È vero? Da che cosa dipende?', 'The map only guessed which place is hot and which is cool. Is it true? What is the reason?'), T('Was könnte der heiße Ort vom kühlen übernehmen?', 'Che cosa potrebbe prendere il luogo caldo da quello fresco?', 'What could the hot place borrow from the cool one?')],
};

export const STRATEGIE = {
  id: 'strategie', name: T('Unsere Strategie', 'La nostra strategia', 'Our strategy'),
  text: T('Wählt einen Ort der Runde. Haltet fest, was ihr dort beobachtet habt und wie eure Idee den Menschen und der Natur hilft.', 'Scegliete una tappa. Annotate ciò che avete osservato e come la vostra idea aiuta le persone e la natura.', 'Pick one stop. Record what you observed there and how your idea helps people and nature.'),
  rows: [
    [T('Unser Ort:', 'Il nostro luogo:', 'Our place:'), T('ein Platz, ein Baum, ein Haus, eine Straße …', 'una piazza, un albero, una casa, una strada …', 'a square, a tree, a house, a street …'), 1],
    [T('Was macht ihm zu schaffen?', 'Che cosa lo mette in difficoltà?', 'What troubles it?'), T('Hitze, Trockenheit, Starkregen, Verkehr, Leerstand, zu wenig Mitreden …', 'caldo, siccità, piogge forti, traffico, case vuote, poca partecipazione …', 'heat, drought, heavy rain, traffic, empty buildings, too few people having a say …'), 2],
    [T('Was tun wir dagegen?', 'Che cosa facciamo?', 'What do we do about it?'), T('Schritt für Schritt: Was kommt zuerst?', 'Passo dopo passo: che cosa viene prima?', 'Step by step: what comes first?'), 3],
    [T('Wen brauchen wir dafür?', 'Di chi abbiamo bisogno?', 'Who do we need?'), T('Wer weiß Bescheid? Wer darf entscheiden? Wer hilft mit?', 'Chi se ne intende? Chi può decidere? Chi dà una mano?', 'Who knows about it? Who may decide? Who helps?'), 2],
    [T('Wer könnte dagegen sein, und warum?', 'Chi potrebbe essere contrario, e perché?', 'Who might be against it, and why?'), T('Was antwortet ihr?', 'Che cosa rispondete?', 'What do you answer?'), 1],
  ],
  show: T('Wie soll man es 2050 in der 3D-Welt sehen?', 'Come si deve vedere nel mondo 3D del 2050?', 'How should it appear in the 3D world of 2050?'),
  build: T('Wir bauen etwas. So sieht es aus (zeichnen):', 'Costruiamo qualcosa. Ecco com’è (disegnate):', 'We build something. This is what it looks like (draw it):'),
  talk: T('Eine Figur erzählt es. Das sagt sie (höchstens zwei Sätze):', 'Lo racconta un personaggio. Ecco che cosa dice (al massimo due frasi):', 'A figure tells it. This is what it says (two sentences at most):'),
  enter: T('Tragt die Strategie danach im Fragebogen ein, bei der Frage nach eurer Strategie. Dort könnt ihr auch den Ort auf der Karte antippen.', 'Poi inserite la strategia nel questionario, alla domanda sulla vostra strategia. Lì potete anche toccare il luogo sulla mappa.', 'Then enter the strategy in the questionnaire, at the question about your strategy. There you can also tap the place on the map.'),
};

// ---------- the map ----------
const AREA = {forest: '#cfe3c4', scrub: '#dcebd0', park: '#d9ecc8', garden: '#dfeed0', cemetery: '#dcebd0', orchard: '#e6f0d5', vineyard: '#e9f0d0', square: '#f3ead6', water: '#b5dcec', pool: '#b5dcec'};
const WIDE = {motorway: 9, trunk: 9, primary: 8, secondary: 7, tertiary: 6.5, foot: 1.6, track: 1.8, cycle: 2.2, service: 3.2, pedestrian: 5};
export function walkMap(site, route) {
  const L = route.line; let x0 = 0, x1 = 0, z0 = 0, z1 = 0;
  const grow = (px, pz) => { x0 = Math.min(x0, px); x1 = Math.max(x1, px); z0 = Math.min(z0, pz); z1 = Math.max(z1, pz); };
  for (let i = 0; i < L.length; i += 2) grow(L[i], L[i + 1]); for (const i of route.stops) grow(site.spots[i].x, site.spots[i].z);
  const pad = 60; x0 -= pad; x1 += pad; z0 -= pad; z1 += pad;
  // about the shape of the space on an A4 page
  const want = 1.3, w0 = x1 - x0, h0 = z1 - z0; if (w0 / h0 < want) { const d = (h0 * want - w0) / 2; x0 -= d; x1 += d; } else { const d = (w0 / want - h0) / 2; z0 -= d; z1 += d; }
  const W = x1 - x0, H = z1 - z0, u = W / 1000; // u: one thousandth of the width
  const hit = q => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (let i = 0; i < q.length; i += 2) { a = Math.min(a, q[i]); b = Math.max(b, q[i]); c = Math.min(c, q[i + 1]); d = Math.max(d, q[i + 1]); } return b > x0 && a < x1 && d > z0 && c < z1; };
  const n1 = v => Math.round(v * 10) / 10, trace = (q, close) => { let s = ''; for (let i = 0; i < q.length; i += 2) s += (i ? 'L' : 'M') + n1(q[i] - x0) + ' ' + n1(q[i + 1] - z0); return close ? s + 'Z' : s; };
  const rings = a => (a.rings || [a.p, ...(a.holes || [])]).map(r => trace(r, true)).join('');
  const by = (list, key, keep = o => hit(o.p || o.rings[0])) => { const m = new Map(); for (const o of list) { const k = key(o); if (!k || !keep(o)) continue; m.has(k) ? m.get(k).push(o) : m.set(k, [o]); } return m; };
  let s = `<rect width="${n1(W)}" height="${n1(H)}" fill="#f4f6ee"/>`;
  for (const [c, l] of by(site.areas || [], a => AREA[a.k])) s += `<path fill="${c}" fill-rule="evenodd" d="${l.map(rings).join('')}"/>`;
  const wet = (site.water || []).filter(o => hit(o.p || o.rings[0])); if (wet.length) s += `<path fill="#a5d3e6" fill-rule="evenodd" d="${wet.map(rings).join('')}"/>`;
  for (const [c, l] of by(site.waterways || [], o => o.k === 'river' ? '10' : '3')) s += `<path fill="none" stroke="#a5d3e6" stroke-width="${c}" d="${l.map(o => trace(o.p)).join('')}"/>`;
  const roads = by(site.roads, r => String(WIDE[r.c] || 5)); // first the edges, then the white
  for (const [w, l] of roads) if (+w > 3) s += `<path fill="none" stroke="#b9b6ac" stroke-width="${+w + 1.6 * u}" d="${l.map(o => trace(o.p)).join('')}"/>`;
  for (const [w, l] of roads) s += `<path fill="none" stroke="${+w > 3 ? '#fff' : '#cbb994'}" stroke-width="${w}" ${+w > 3 ? '' : `stroke-dasharray="${n1(4 * u)} ${n1(3 * u)}"`} d="${l.map(o => trace(o.p)).join('')}"/>`;
  if (site.rails?.length) s += `<path fill="none" stroke="#8b8f95" stroke-width="${n1(2 * u)}" d="${site.rails.filter(o => hit(o.p)).map(o => trace(o.p)).join('')}"/>`;
  const target = new Set(route.stops.map(i => site.spots[i]).map(q => site.buildings.findIndex(b => inside(b.p, q.x, q.z))));
  const houses = site.buildings.filter(b => hit(b.p)); s += `<path fill="#cfc3b8" d="${houses.map(b => trace(b.p, true)).join('')}"/>`;
  const own = [...target].filter(i => i >= 0).map(i => site.buildings[i]); if (own.length) s += `<path fill="#b0674d" d="${own.map(b => trace(b.p, true)).join('')}"/>`;
  s += `<path fill="none" stroke="#fff" stroke-opacity=".8" stroke-width="${n1(11 * u)}" d="${trace(L)}"/><path fill="none" stroke="#c8321f" stroke-width="${n1(5.5 * u)}" stroke-dasharray="${n1(13 * u)} ${n1(8 * u)}" d="${trace(L)}"/>`;
  // names of the streets the walk uses, along the street
  const text = (n, px, pz, size, more = '') => `<text x="${n1(px - x0)}" y="${n1(pz - z0)}" font-size="${n1(size * u)}" ${more}>${esc(n)}</text>`, named = new Map();
  for (const r of site.roads) if (r.n && hit(r.p)) for (let i = 2; i < r.p.length; i += 2) {
    const [a, b, c, d] = [r.p[i - 2], r.p[i - 1], r.p[i], r.p[i + 1]], len = Math.hypot(c - a, d - b), mx = (a + c) / 2, mz = (b + d) / 2; if (len < 14 || mx < x0 + 40 * u || mx > x1 - 40 * u || mz < z0 + 20 * u || mz > z1 - 20 * u) continue;
    const old = named.get(r.n); if ((!old || len > old.len) && onLine(L, mx, mz, 9)) named.set(r.n, {len, mx, mz, a: Math.atan2(d - b, c - a) * 57.2958});
  }
  const taken = route.stops.map(i => site.spots[i]).map(q => [q.x, q.z, 26 * u]);
  for (const [n, o] of [...named].sort((a, b) => b[1].len - a[1].len)) {
    const half = n.length * 6 * u, dirX = Math.cos(o.a / 57.2958), dirZ = Math.sin(o.a / 57.2958), pts = [-1, -.5, 0, .5, 1].map(k => [o.mx + dirX * half * k, o.mz + dirZ * half * k]);
    if (pts.some(([px, pz]) => px < x0 || px > x1 || pz < z0 || pz > z1 || taken.some(q => Math.hypot(q[0] - px, q[1] - pz) < q[2] + 9 * u))) continue; for (const q of pts) taken.push([q[0], q[1], 9 * u]);
    const a = o.a > 90 ? o.a - 180 : o.a < -90 ? o.a + 180 : o.a; s += text(n, o.mx, o.mz - 9 * u, 15, `text-anchor="middle" fill="#4a4036" font-weight="600" paint-order="stroke" stroke="#fff" stroke-width="${n1(4 * u)}" transform="rotate(${n1(a)} ${n1(o.mx - x0)} ${n1(o.mz - z0)})"`);
  }
  s += `<circle cx="${n1(-x0)}" cy="${n1(-z0)}" r="${n1(13 * u)}" fill="#1b2a2b" stroke="#fff" stroke-width="${n1(3 * u)}"/>` + text(walkStart(site).label, 0, 32 * u, 18, `text-anchor="middle" fill="#1b2a2b" font-weight="700" paint-order="stroke" stroke="#fff" stroke-width="${n1(5 * u)}"`) + `<path fill="#fff" d="M${n1(-x0 - 4 * u)} ${n1(-z0 - 6 * u)}l${n1(10 * u)} ${n1(6 * u)}l${n1(-10 * u)} ${n1(6 * u)}z"/>`;
  route.stops.forEach((i, n) => { const q = site.spots[i]; s += `<circle cx="${n1(q.x - x0)}" cy="${n1(q.z - z0)}" r="${n1(17 * u)}" fill="#c8321f" stroke="#fff" stroke-width="${n1(3.5 * u)}"/>` + text(n + 1, q.x, q.z + 7.5 * u, 22, 'text-anchor="middle" fill="#fff" font-weight="700"'); });
  // north and a scale to measure with
  const bar = [50, 100, 200, 250, 500].filter(m => m < W * .3).at(-1) || 50, bx = 26 * u, by0 = H - 24 * u;
  s += `<g><rect x="${n1(bx - 12 * u)}" y="${n1(by0 - 30 * u)}" width="${n1(bar + 24 * u)}" height="${n1(42 * u)}" rx="${n1(8 * u)}" fill="#fff" fill-opacity=".88"/><path fill="none" stroke="#1b2a2b" stroke-width="${n1(3 * u)}" d="M${n1(bx)} ${n1(by0 - 7 * u)}V${n1(by0)}H${n1(bx + bar)}V${n1(by0 - 7 * u)}"/><text x="${n1(bx + bar / 2)}" y="${n1(by0 - 9 * u)}" font-size="${n1(17 * u)}" font-weight="700" fill="#1b2a2b" text-anchor="middle">${bar} m</text></g>
    <g transform="translate(${n1(W - 34 * u)} ${n1(40 * u)}) scale(${n1(u * 10) / 10})"><circle r="24" fill="#fff" fill-opacity=".9"/><path d="M0 -17L8 11L0 5L-8 11Z" fill="#1b2a2b"/><text y="-24" font-size="17" font-weight="700" text-anchor="middle" fill="#1b2a2b" paint-order="stroke" stroke="#fff" stroke-width="4">N</text></g>`;
  return `<svg class="walkmap" viewBox="0 0 ${n1(W)} ${n1(H)}" role="img" aria-label="${p(RUNDE.name)}" font-family="'Ort Null', 'Atkinson Next', system-ui, sans-serif" stroke-linejoin="round" stroke-linecap="butt">${s}</svg>`;
}
function inside(q, px, pz) { let on = false; for (let i = 0, j = q.length - 2; i < q.length; j = i, i += 2) if ((q[i + 1] > pz) !== (q[j + 1] > pz) && px < (q[j] - q[i]) * (pz - q[i + 1]) / (q[j + 1] - q[i + 1]) + q[i]) on = !on; return on; }
function onLine(L, px, pz, d) { for (let i = 2; i < L.length; i += 2) { const ax = L[i - 2], az = L[i - 1], dx = L[i] - ax, dz = L[i + 1] - az, f = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / (dx * dx + dz * dz || 1))); if (Math.hypot(ax + dx * f - px, az + dz * f - pz) < d) return true; } return false; }

// ---------- the walk, on paper ----------
// place: {site, name, look} once loaded; {wait: true}, {fail: true} or null before
export function walkSheet(place, next = 'unterricht.html?blatt=strategie', short = false) {
  const indoors = `<h3>${p(RUNDE.indoors)}</h3><p>${p(RUNDE.sketch)}</p>
    <div class="field-sketch"></div>${lines(3)}<p class="noprint"><a href="${esc(next)}">${p(STRATEGIE.name)}</a></p>`;
  if (place?.wait) return `<p class="muted" role="status">${p(RUNDE.wait)}</p>`;
  if (!place || place.fail) return `<p class="noprint" role="status">${p(place ? RUNDE.fail : RUNDE.choose)}</p>
    <p class="row noprint"><a class="btn" href="suedtirol.html">${p(RUNDE.south)}</a></p>${indoors}`;
  const {site, name, look} = place, spots = site.spots || [], walks = place.walks ??= walksFor(site), brief = Boolean(short && walks.short), route = brief ? walks.short : walks.long;
  const go = look ? `<p class="row noprint"><a class="btn small sec" href="${esc(look + (brief ? '&runde=kurz' : ''))}" target="_blank" rel="noopener">${p(RUNDE.look)}</a></p>` : '';
  if (!spots.length) return `<p>${p(RUNDE.none)}</p>${go}${indoors}`;
  const about = s => [pick(kindOf(s).name), speciesName(s), ...dating(s)].filter((q, i, all) => q && all.indexOf(q) === i).map(esc).join(', ');
  const list = route ? route.stops : spots.slice(0, 6).map((_, i) => i), rest = spots.map((_, i) => i).filter(i => !list.includes(i)), from = new Set(list.map(i => spots[i].l));
  const choice = walks.short ? `<div class="seg noprint" id="walkLength" role="group" aria-label="${esc(x('which'))}">${[[true, 'short'], [false, 'long']].map(([v, k]) => `<button type="button" data-v="${v ? 1 : ''}" aria-pressed="${brief === v}">${esc(x(k, {m: walks[k].minutes}))}</button>`).join('')}</div>` : '';
  const boxes = `<div class="measure">${VERGLEICH.boxes.map(b => `<span>${p(b)}</span>`).join('')}</div>`, pair = list.filter(i => toCompare(spots[i])).length === 2;
  return `<div class="top-line"><span>${esc(x('walkTitle', {o: name || '…'}))}</span><span>${p(RUNDE.group)} ____________ ${p(RUNDE.date)} ________</span></div>
    ${route ? `<div class="teacher"><b>${p(RUNDE.teacher)}</b> ${p(RUNDE.check)}</div>` : ''}${go}
    ${choice}${route ? `<p><b>${esc(x('walkInfo', {n: route.stops.length, k: km(route.length), m: route.minutes}))}</b></p>${walkMap(site, route)}<ol class="legend">${list.map(i => `<li>${esc(spotName(spots[i]))} <small>${p(kindOf(spots[i]).name)}</small></li>`).join('')}</ol>` : `<p>${esc(x('walkNone'))}</p>`}
    <p class="small-print">${p(RUNDE.rules)}</p>
    <p>${p(RUNDE.missing)}</p>
    ${list.map((i, n) => { const s = spots[i], {two, more, ask} = tasksFor(spots, i);
      return `<div class="stop"><h3><i>${n + 1}</i> ${esc(spotName(s))} <small>${about(s)}</small></h3>${LIVED_IN.has(s.k) ? `<p class="small-print">${esc(x('lived'))}</p>` : ''}
        ${toCompare(s) ? `${[...two, ...more].map(([subject, what]) => `<p><b class="subj">${p(subject)}</b> ${p(what)}</p>`).join('')}${boxes}<p class="small-print">${i === list.find(j => toCompare(spots[j])) ? p(VERGLEICH.how) + ' ' : ''}${esc(x('safe'))}</p>` : two.map(([subject, what]) => `<p><b class="subj">${p(subject)}</b> ${p(what)}</p>${lines(2)}`).join('')}<p class="ask"><b>${esc(x('ask'))}</b> ${p(ask)}</p>${lines(2)}</div>`; }).join('')}
    ${pair ? `<div class="stop versus"><h3>${p(VERGLEICH.title)}</h3><p>${p(VERGLEICH.gap)} <small>${p(VERGLEICH.type)}</small></p>${VERGLEICH.asks.map(q => `<p>${p(q)}</p>${lines(2)}`).join('')}</div>` : ''}
    ${rest.length ? `<p class="rest"><b>${p(RUNDE.others)}</b> ${rest.map(i => `${esc(spotName(spots[i]))} (${p(kindOf(spots[i]).name)})`).join(', ')}</p>` : ''}
    <p class="back">${p(RUNDE.back)} <a class="noprint" href="${esc(next)}">${p(STRATEGIE.name)}</a></p>
    <p class="small-print">${[...from].map(l => p(X.from[l] || X.from.o)).join(', ')}, © OpenStreetMap</p>
    ${list.some(i => officialPage(spots[i])) ? `<p class="small-print noprint">${esc(x('page'))}: ${list.filter(i => officialPage(spots[i])).map(i => `<a href="${esc(officialPage(spots[i]))}" target="_blank" rel="noopener">${esc(spotName(spots[i]))}</a>`).join(', ')}</p>` : ''}`;
}

export function strategySheet(town = '', next = 'unterricht.html?blatt=beschluss') {
  return `<div class="top-line">${town ? `<b>${esc(town)}</b>` : ''}<span>${p(RUNDE.group)} ______________________</span><span>${p(RUNDE.date)} ____________</span></div><p>${p(STRATEGIE.text)}</p>
    ${STRATEGIE.rows.map(([h, help, n]) => `<div class="q"><b>${p(h)}</b><small>${p(help)}</small>${lines(n)}</div>`).join('')}
    <h3>${p(STRATEGIE.show)}</h3><div class="show"><div><p><i class="tick"></i>${p(STRATEGIE.build)}</p><div class="draw"></div></div>
      <div><p><i class="tick"></i>${p(STRATEGIE.talk)}</p><svg viewBox="0 0 300 250" role="img" aria-label="${p(STRATEGIE.talk)}"><path d="M24 6H276Q292 6 292 22V122Q292 138 276 138H110L82 166L84 138H24Q8 138 8 122V22Q8 6 24 6Z" fill="#fff" stroke="#1b2a2b" stroke-width="2.5"/><path d="M28 44H272M28 74H272M28 104H272" stroke="#8d9a9b"/>
        <g fill="none" stroke="#1b2a2b" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"><circle cx="66" cy="192" r="17"/><path d="M54 180L50 166L62 175M78 180L82 166L70 175M54 209Q46 226 48 244H84Q86 226 78 209M50 220L34 212M82 220L98 206"/><path d="M60 190v1M72 190v1M61 198q5 4 10 0"/></g></svg></div></div>
    <p class="noprint muted">${p(STRATEGIE.enter)} <a href="${esc(next)}">${esc(t('tRecord'))}</a></p>`;
}

// A paper or editable class decision. Keep what was decided separate from a
// model's suggested changes. No personal data or automatic uploads are needed.
export const DECISION = {
  id: 'beschluss', name: T('Unser Klassenbeschluss', 'La decisione della classe', 'Our class decision'),
  lead: T('Vergleicht zwei Ideen für denselben Ort. Haltet fest, wie ihr entscheidet und wer eine andere Meinung hat.', 'Confrontate due idee per lo stesso luogo. Annotate come decidete e quali opinioni diverse sono emerse.', 'Compare two ideas for the same place. Record how you decide and what people disagree about.'),
  hint: T('Hier eintippen oder auf Papier schreiben. Verwendet Rollen statt Namen. Druckt eure Notizen vor dem Schließen oder speichert sie als PDF. Sie bleiben nur auf dieser Seite.', 'Scrivete qui o su carta. Usate ruoli anziché nomi. Prima di chiudere stampate o salvate in PDF. Gli appunti restano solo su questa pagina.', 'Type here or write on paper. Use roles instead of names. Print or save as PDF before closing. These notes stay on this page only.'),
  rows: [
    [T('Ort und Beobachtung', 'Luogo e osservazione', 'Place and observation'), T('Was wisst ihr über den Ort heute? Was ist noch eine Vermutung?', 'Che cosa sapete del luogo oggi? Che cosa è ancora un’ipotesi?', 'What do you know about this place today? What is still a guess?')],
    [T('Zwei Wege bis 2050', 'Due possibilità per il 2050', 'Two options for 2050'), T('Was würde jede Idee bei Hitze, Starkregen oder Trockenheit verändern?', 'Come cambierebbe la situazione con il caldo, le piogge forti o la siccità?', 'How would each option change what happens during heat, heavy rain or drought?')],
    [T('Gerechtigkeit', 'Equità', 'Fairness'), T('Wem hilft die Idee, wer trägt die Kosten? Wessen Stimme fehlt?', 'A chi serve, chi paga e quali voci mancano?', 'Who benefits, who pays and whose voice is missing?')],
    [T('Rolle der KI', 'Ruolo dell’IA', 'Role of AI'), T('Wo könnte KI helfen? Welche Daten bleiben privat? Wer prüft den Vorschlag?', 'Dove può aiutare l’IA? Quali dati restano privati? Chi verifica la proposta?', 'Where could AI help? Which data stays private? Who checks its proposal?')],
    [T('Unsere Entscheidung', 'La nostra decisione', 'Our decision'), T('Wie habt ihr entschieden? Was wollt ihr versuchen? Welche Einwände bleiben?', 'Come avete deciso? Che cosa volete provare? Quali obiezioni restano?', 'How did you decide? What will you try? Which objections remain?')],
    [T('Erster Schritt und Rückblick', 'Primo passo e verifica', 'First step and review'), T('Wer macht was bis wann? Was messt oder beobachtet ihr vorher und nachher?', 'Chi fa che cosa ed entro quando? Che cosa misurerete o osserverete prima e dopo?', 'Who will do what by when? What will you measure or observe before and afterwards?')],
  ],
};
export function decisionSheet(town, notes) {
  return `<div class="top-line"><b>${esc(town || t('appName'))}</b><span>${p(RUNDE.date)} ____________</span></div>
    <p>${p(DECISION.lead)}</p><p class="note noprint">${p(DECISION.hint)}</p>
    ${DECISION.rows.map(([heading, ask], i) => `<div class="q">
      <b id="decision-title-${i}">${i + 1}. ${p(heading)}</b><small id="decision-question-${i}">${p(ask)}</small>
      <div class="decision-answer" data-answer="${i}" role="textbox" aria-multiline="true"
        aria-labelledby="decision-title-${i}" aria-describedby="decision-question-${i}" contenteditable="plaintext-only">${esc(notes[i])}</div></div>`).join('')}`;
}
