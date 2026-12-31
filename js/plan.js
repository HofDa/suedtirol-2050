// The world plan: what Claude returns and what the 3D world is built from.
// PLAN_SCHEMA goes to the API as a structured-output schema, so it keeps to the
// subset the API accepts: no min/max, no string lengths, additionalProperties:false
// on every object and every property required (optional values are nullable).
// validatePlan() checks the same schema here, for pasted plans and server replies.

export const THEMES = ['climate', 'energy', 'mobility', 'community', 'democracy', 'digital', 'nature', 'food', 'housing', 'work', 'culture', 'fantasy'];

export const PLACE_TYPES = [
  // wohnen
  'house', 'row_houses', 'apartment_block', 'multigenerational_house', 'tiny_houses', 'tree_house',
  // gemeinschaft
  'plaza', 'market', 'school', 'kindergarten', 'library', 'youth_center', 'community_center', 'health_center',
  'cafe', 'repair_cafe', 'makerspace', 'stage', 'landmark', 'neighbour_help',
  // mitbestimmen
  'council_circle', 'idea_wall',
  // ki und technik
  'digital_lab', 'data_center',
  // natur und essen
  'park', 'forest', 'protection_forest', 'orchard', 'vineyard', 'meadow', 'community_garden', 'farm',
  'greenhouse', 'vertical_farm', 'beehives', 'flower_strip', 'pond', 'river_restoration', 'wildlife_bridge',
  // energie
  'solar_field', 'agri_pv', 'wind_turbine', 'hydro_plant', 'biomass_heating', 'geothermal', 'battery_storage',
  // mobilität
  'train_station', 'tram_stop', 'bus_stop', 'cable_car', 'bike_station', 'car_sharing', 'cargo_bike_hub',
  // klima
  'water_retention', 'rain_garden', 'shade_trees', 'cooling_fountain', 'mudflow_barrier',
  // freizeit
  'playground', 'sports_field', 'swimming_pond', 'skate_park', 'climbing_wall', 'bike_park',
  // arbeit
  'workshop', 'coworking', 'factory',
  // eigene erfindung
  'custom',
];

export const SHAPES = ['none', 'tower', 'dome', 'sphere', 'arch', 'floating_island', 'giant_tree', 'pyramid', 'spiral', 'bridge'];
export const DISTRICT_KINDS = ['center', 'housing', 'mixed', 'school', 'nature', 'farm', 'energy', 'work', 'leisure', 'water'];
export const DIRECTIONS = ['center', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'nw'];
export const DISTRICT_FEATURES = ['solar_roofs', 'green_roofs', 'facade_greening', 'street_trees', 'rain_gardens',
  'bike_lanes', 'car_free', 'wooden_buildings', 'flower_strips', 'benches', 'water_channels'];
// what the class agrees on for 2050: rules rather than buildings
export const AGREEMENT_TOPICS = ['together', 'decisions', 'ai', 'climate'];
export const ENERGY_SOURCES = ['solar', 'wind', 'hydro', 'biomass', 'geothermal', 'heat_pump', 'other'];
// what can happen to a real street, area or river (only with a real map)
export const CHANGE_KINDS = ['car_free', 'tram', 'bike_street', 'tree_avenue', 'depave_park', 'flower_meadow', 'new_housing', 'solar_roofs', 'green_roofs', 'river_restore', 'keep'];

// how the parts of an invention can move, and what sets them going
export const MOTIONS = ['turn', 'swing', 'float', 'fold', 'slide', 'follow_sun'];
export const MOTION_WHEN = ['always', 'rain', 'snow', 'sun', 'day', 'night', 'near'];

const str = {type: 'string'};
const nstr = {type: ['string', 'null']};
const bool = {type: 'boolean'};
const int = {type: 'integer'};
const enm = values => ({type: 'string', enum: values});
const arr = (items, description) => ({type: 'array', items, ...(description ? {description} : {})});
const obj = (properties, description) => ({
  type: 'object', ...(description ? {description} : {}),
  properties, required: Object.keys(properties), additionalProperties: false,
});

const numbers = description => arr({type: 'number'}, description);
const part = obj({
  form: enm(['box', 'cylinder', 'cone', 'ellipsoid', 'dome', 'ring', 'arch', 'facets']),
  geometry: numbers('Full width, height, depth in metres. Only for facets: flat list of triangles, 9 numbers per triangle.'),
  center: numbers('Local [x,y,z] in metres, y up'),
  rotation: numbers('Degrees [x,y,z] about the part centre'),
  material: enm(['plain', 'wood', 'glass', 'light', 'water', 'natural', 'masonry']),
  color: {...str, description: '#rrggbb'},
  repeat: {...int, description: '1 for a single part, 2 to 24 for a radial array around the local y axis'},
  moves: arr(str, 'ids from the motions of this place, [] for a fixed part. With two ids the first moves the part and the second carries both'),
});
const motion = obj({
  id: {...str, description: 'short id, e.g. "petals"'},
  kind: enm(MOTIONS),
  when: {...enm(MOTION_WHEN), description: 'what sets it going'},
  pivot: numbers('Local [x,y,z] of the hinge or the axle in metres'),
  axis: numbers('Direction [x,y,z] of the hinge or axle, for float and slide the direction of travel'),
  amount: {type: 'number', description: 'Degrees for turn, swing and fold, metres for float and slide, 0 for follow_sun'},
  seconds: {type: 'number', description: 'Duration of one round, one swing or one opening'},
});

export const PLAN_SCHEMA = obj({
  title: {...str, description: 'Titel der Welt, z. B. "Klausen 2050 – Ort der kurzen Wege"'},
  tagline: {...str, description: 'Ein kurzer Satz unter dem Titel'},
  summary: {...str, description: '3 bis 5 einfache Sätze für Kinder: wie es sich anfühlt, hier 2050 zu leben'},
  setting: obj({
    terrain: enm(['valley', 'slope', 'basin', 'plateau', 'lake', 'city']),
    river: bool,
    lake: bool,
    size: enm(['village', 'town', 'city']),
    season: enm(['spring', 'summer', 'autumn', 'winter']),
    weather: enm(['sunny', 'cloudy', 'rain', 'snow']),
  }),
  streets: obj({
    car_level: {...enm(['none', 'few', 'some']), description: 'Wie viele Autos fahren noch durch den Ort'},
    car_free_center: bool,
    tram: bool,
    cable_car: bool,
    bike_paths: bool,
    e_buses: bool,
  }),
  districts: arr(obj({
    id: {...str, description: 'kurze Kennung, z. B. "d1"'},
    name: str,
    kind: enm(DISTRICT_KINDS),
    direction: {...enm(DIRECTIONS), description: 'Lage vom Ortszentrum aus gesehen; genau ein Viertel hat "center"'},
    size: enm(['small', 'medium', 'large']),
    features: arr(enm(DISTRICT_FEATURES)),
    description: str,
    anchor: {...nstr, description: 'Nur mit echter Karte: id eines Ortsteils, Platzes oder Gebiets aus der Liste, wo das Viertel liegt; sonst null'},
  })),
  places: arr(obj({
    id: {...str, description: 'kurze Kennung, z. B. "p1"'},
    district: {...str, description: 'id des Viertels, in dem der Ort liegt'},
    type: enm(PLACE_TYPES),
    parts: arr(part, 'Original 3D design for a custom place, otherwise []'),
    motions: arr(motion, 'How parts of the design move, otherwise []'),
    shape: {...enm(SHAPES), description: 'nur für type "custom": die Grundform der Erfindung, sonst "none"'},
    color: {...nstr, description: 'nur für type "custom": Farbe als #rrggbb, sonst null'},
    name: str,
    description: {...str, description: 'Was man hier sieht und tut, 1 bis 3 Sätze'},
    why: {...str, description: 'Warum das gut für den Ort ist (Klima, Zusammenleben, Natur …), 1 bis 2 Sätze'},
    theme: enm(THEMES),
    wild: {...bool, description: 'true für Fantasie-Ideen, die es heute technisch noch nicht gibt'},
    size: enm(['small', 'medium', 'large']),
    count: {...int, description: 'wie oft das Ding im Ort vorkommt, 1 bis 6'},
    contributors: arr({...str, description: 'Spitznamen der Kinder, von denen die Idee stammt'}),
    anchor: {...nstr, description: 'Nur mit echter Karte: id des echten Ortes aus der Liste, an dem die Idee steht (z. B. der Parkplatz, der zum Park wird); sonst null'},
  })),
  changes: arr(obj({
    id: {...str, description: 'kurze Kennung, z. B. "c1"'},
    feature: {...str, description: 'id einer echten Straße, eines Gebiets, Ortsteils, Gewässers oder Wahrzeichens aus der Liste'},
    change: enm(CHANGE_KINDS),
    title: {...str, description: 'kurzer Name der Veränderung, z. B. "Autofreie Brennerstraße"'},
    text: {...str, description: 'Was sich dort bis 2050 ändert und warum, 1 bis 3 Sätze'},
    theme: enm(THEMES),
    contributors: arr(str),
  }), 'Nur mit echter Karte: Veränderungen an echten Straßen und Flächen; ohne Karte leer'),
  energy: arr(obj({
    source: enm(ENERGY_SOURCES),
    share: {...int, description: 'Anteil am Strom und an der Wärme in Prozent; alle zusammen ergeben 100'},
  })),
  strategies: arr(obj({
    id: {...str, description: 'kurze Kennung, z. B. "s1"'},
    title: {...str, description: 'kurzer Name der Strategie, z. B. "Wasserdienst für die alte Linde"'},
    problem: {...str, description: 'Was dem Ort zu schaffen macht (Hitze, Starkregen, Trockenheit, Verkehr …), 1 kurzer Satz'},
    text: {...str, description: 'Die Strategie, so wie ein Kind sie in einer Sprechblase erzählt: "Wir …", 1 bis 3 kurze Sätze, nah an den Worten der Kinder'},
    place: {...nstr, description: 'id aus places oder changes, die diese Strategie zeigt: dort erzählt sie eine Figur; null, wenn nichts gebaut wird'},
    anchor: {...nstr, description: 'Nur mit echter Karte: id des echten Ortes, um den es geht; dort steht die Figur, wenn place null ist; sonst null'},
    contributors: arr(str),
  }), 'Strategien, mit denen die Klasse echte Orte klimafit macht'),
  tour: arr(obj({
    place: {...str, description: 'id eines Ortes aus places oder einer Veränderung aus changes'},
    text: {...str, description: 'Was die Führung an diesem Halt erzählt, 2 bis 3 Sätze'},
  })),
  voices: arr(obj({
    from: str,
    text: {...str, description: 'Botschaft an die Erwachsenen, nah am Original, nur sanft geglättet'},
  })),
  tensions: arr(obj({
    topic: str,
    sides: arr(str),
    question: {...str, description: 'Eine offene Frage, über die die Klasse reden kann'},
  })),
  agreements: arr(obj({
    topic: enm(AGREEMENT_TOPICS),
    title: {...str, description: 'kurze Regel in den Worten der Klasse, z. B. "Noten geben nur Menschen"'},
    text: {...str, description: 'Was das 2050 im Alltag bedeutet, 1 bis 2 Sätze'},
    contributors: arr(str),
  }), 'Regeln und Abmachungen: wie man zusammenlebt, entscheidet und mit KI umgeht'),
  first_steps: arr(obj({
    title: {...str, description: 'ein kleiner Schritt, der noch in diesem Schuljahr anfangen kann'},
    text: {...str, description: 'Wie man anfängt, 1 bis 2 Sätze'},
    who: {...str, description: 'Wer etwas tun müsste, z. B. "eure Klasse und die Gemeinde"'},
    contributors: arr(str),
  }), 'Erste Schritte, zu denen die Klasse selbst etwas beitragen kann'),
  missing: arr({...str, description: 'Ein wichtiges Thema, das niemand angesprochen hat, als freundliche Frage'}),
});

// --- a small validator for exactly the schema subset used above ---
export function validate(schema, value, path = 'plan', errors = []) {
  const types = [].concat(schema.type);
  const kind = value === null ? 'null' : Array.isArray(value) ? 'array'
    : Number.isInteger(value) ? 'integer' : typeof value;
  const ok = types.some(t => t === kind || (t === 'number' && kind === 'integer'));
  if (!ok) { errors.push(`${path}: ${types.join('|')} erwartet, ${kind} gefunden`); return errors; }
  if (schema.enum && !schema.enum.includes(value)) errors.push(`${path}: "${value}" ist nicht erlaubt`);
  if (kind === 'array') value.forEach((v, i) => validate(schema.items, v, `${path}[${i}]`, errors));
  if (kind === 'object') {
    for (const key of schema.required || []) if (!(key in value)) errors.push(`${path}.${key} fehlt`);
    for (const [key, v] of Object.entries(value)) {
      if (!schema.properties[key]) { errors.push(`${path}.${key} ist unbekannt`); continue; }
      validate(schema.properties[key], v, `${path}.${key}`, errors);
    }
  }
  return errors;
}

// Keep AI output declarative and limit the amount of geometry a world can request.
function checkDesigns(places, errors) {
  let total = 0;
  const vector = (v, max) => v.length === 3 && v.every(n => Math.abs(n) <= max);
  for (const [i, place] of places.entries()) {
    if (!place.parts.length) { place.motions = []; continue; }
    const at = `plan.places[${i}].parts`, known = new Set();
    if (place.motions.length > 8) errors.push(`plan.places[${i}].motions: höchstens 8 Bewegungen`);
    for (const [j, m] of place.motions.entries()) {
      const key = `plan.places[${i}].motions[${j}]`, metres = m.kind === 'float' || m.kind === 'slide';
      if (!m.id || known.has(m.id)) errors.push(key + ': Kennung fehlt oder kommt doppelt vor');
      known.add(m.id);
      if (!vector(m.pivot, 60) || !vector(m.axis, 100) || Math.hypot(...m.axis) < .01) errors.push(key + ': Drehpunkt oder Achse ungültig');
      if (!(Math.abs(m.amount) <= (metres ? 40 : 360)) || !(m.seconds >= 1 && m.seconds <= 600)) errors.push(key + ': höchstens 360 Grad oder 40 Meter, 1 bis 600 Sekunden');
    }
    if (place.type !== 'custom' || place.parts.length > 64) errors.push(at + ': nur für custom, höchstens 64 Teile');
    for (const [j, part] of place.parts.entries()) {
      const key = at + '[' + j + ']';
      if (!vector(part.center, 60) || !vector(part.rotation, 360)) errors.push(key + ': Position oder Drehung ungültig');
      if (!/^#[a-f0-9]{6}$/i.test(part.color)) errors.push(key + ': Farbe als #rrggbb angeben');
      if (part.repeat < 1 || part.repeat > 24) errors.push(key + ': 1 bis 24 Wiederholungen');
      if (part.moves.length > 2 || part.moves.some(id => !known.has(id))) errors.push(key + ': höchstens zwei Bewegungen, die es in motions gibt');
      const g = part.geometry;
      if (part.form === 'facets') {
        if (!g.length || g.length > 288 || g.length % 9 || g.some(n => Math.abs(n) > 40)) errors.push(key + ': 1 bis 32 Dreiecke mit je 9 Koordinaten');
      } else if (!vector(g, 80) || g.some(n => n < .02)) errors.push(key + ': Breite, Höhe und Tiefe von 0,02 bis 80 Metern');
      total += part.repeat * Math.max(1, Math.min(6, place.count));
    }
  }
  if (total > 1200) errors.push('Mehr als 1200 Modellteile einschließlich Wiederholungen');
}

// Checks a plan and repairs what the world builder can repair on its own.
// Returns {plan, errors, warnings}; errors mean the plan cannot be shown.
export function checkPlan(input) {
  let plan = input;
  if (typeof plan === 'string') {
    const text = plan.trim().replace(/^```(?:json)?\s*/i, '').replace(/```\s*$/, '');
    try { plan = JSON.parse(text); } catch (e) { return {plan: null, errors: ['Kein gültiges JSON: ' + e.message], warnings: []}; }
  }
  // older plans: no anchors and changes (before real maps), no agreements and first steps
  if (plan && typeof plan === 'object' && !Array.isArray(plan)) {
    plan = {...plan};
    for (const k of ['changes', 'agreements', 'first_steps', 'strategies']) if (!(k in plan)) plan[k] = [];
    const thing = o => o && typeof o === 'object' && !Array.isArray(o);
    if (Array.isArray(plan.places)) plan.places = plan.places.map(p => {
      if (!thing(p)) return p;
      p = {anchor: null, parts: [], motions: [], ...p};
      return Array.isArray(p.parts) ? {...p, parts: p.parts.map(q => thing(q) ? {moves: [], ...q} : q)} : p;
    });
    if (Array.isArray(plan.districts)) plan.districts = plan.districts.map(d => d && typeof d === 'object' && !('anchor' in d) ? {...d, anchor: null} : d);
  }
  const errors = validate(PLAN_SCHEMA, plan);
  if (!errors.length) checkDesigns(plan.places, errors);
  if (errors.length) return {plan: null, errors: errors.slice(0, 12), warnings: []};
  const warnings = [];
  plan = structuredClone(plan);
  const ids = new Set();
  plan.districts = plan.districts.filter(d => {
    if (ids.has(d.id)) { warnings.push(`Viertel ${d.id} doppelt`); return false; }
    ids.add(d.id); return true;
  });
  if (!plan.districts.length) plan.districts.push({id: 'center', name: 'Zentrum', kind: 'center', direction: 'center', size: 'medium', features: [], description: ''});
  if (!plan.districts.some(d => d.direction === 'center')) plan.districts[0].direction = 'center';
  const placeIds = new Set();
  plan.places = plan.places.filter(p => {
    if (placeIds.has(p.id)) { warnings.push(`Ort ${p.id} doppelt`); return false; }
    placeIds.add(p.id);
    if (!ids.has(p.district)) { warnings.push(`${p.name}: Viertel ${p.district} fehlt, kommt ins Zentrum`); p.district = plan.districts.find(d => d.direction === 'center').id; }
    p.count = Math.max(1, Math.min(6, p.count | 0 || 1));
    if (p.color && !/^#[0-9a-f]{6}$/i.test(p.color)) p.color = null;
    if (p.type !== 'custom') p.shape = 'none';
    else if (p.shape === 'none') p.shape = 'tower';
    return true;
  });
  const changeIds = new Set();
  plan.changes = plan.changes.filter(c => {
    if (placeIds.has(c.id) || changeIds.has(c.id)) { warnings.push(`Veränderung ${c.id} doppelt`); return false; }
    changeIds.add(c.id); return true;
  });
  const said = new Set();
  plan.strategies = plan.strategies.filter(s => {
    if (placeIds.has(s.id) || changeIds.has(s.id) || said.has(s.id)) { warnings.push(`Strategie ${s.id} doppelt`); return false; }
    said.add(s.id);
    if (s.place && !placeIds.has(s.place) && !changeIds.has(s.place)) { warnings.push(`Strategie „${s.title}“: ${s.place} gibt es nicht`); s.place = null; }
    return true;
  });
  plan.tour = plan.tour.filter(t => placeIds.has(t.place) || changeIds.has(t.place));
  const total = plan.energy.reduce((s, e) => s + Math.max(0, e.share), 0);
  if (total > 0) plan.energy = plan.energy.filter(e => e.share > 0).map(e => ({...e, share: Math.round(100 * e.share / total)}));
  return {plan, errors: [], warnings};
}

// Every strategy gets a voice in the world: the figure at the idea that shows it,
// or a figure of its own at the real place. Returns the plan the world is built from.
export function giveVoices(plan, strategies = plan.strategies) {
  const said = new Map(), own = [], centre = plan.districts.find(d => d.direction === 'center')?.id;
  for (const s of strategies) {
    const host = s.place && [...plan.places, ...plan.changes].find(o => o.id === s.place);
    if (host && !said.has(host.id)) said.set(host.id, s);
    else own.push({id: s.id, district: centre, type: 'voice', shape: 'none', color: null, name: s.title, description: s.problem, why: s.text, theme: 'climate', wild: false, size: 'small', count: 1, contributors: s.contributors, anchor: s.anchor || host?.anchor || host?.feature || null, strategy: s});
  }
  const give = o => said.has(o.id) ? {...o, strategy: said.get(o.id), contributors: [...new Set([...said.get(o.id).contributors, ...o.contributors])]} : o;
  return {...plan, strategies, places: [...plan.places.map(give), ...own], changes: plan.changes.map(give)};
}
