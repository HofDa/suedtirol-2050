// Deterministic 2050 Vision Synthesizer for ANY of South Tyrol's 116 municipalities.
// Reads the real OpenStreetMap + 2.5 m LiDAR catalog(site) of any town or village and
// produces a schema-valid 2050 plan anchored directly onto its real squares, streets,
// car parks, rivers, schools, vineyards, orchards, forests and landmarks (DE / IT / EN).
import {catalog} from './geo.js';
import {checkPlan} from './plan.js';

const L = (lang, de, it, en) => (lang === 'it' ? it : lang === 'en' ? en : de);

const NICKS = [
  '🦎 Salamander 2', '🦊 Fuchs 4', '🦅 Adler 1', '🐝 Biene 5',
  '🐟 Forelle 3', '🦉 Uhu 7', '🐐 Steinbock 6', '🐿️ Eichhörnchen 8',
];

export function synthesize2050Plan(site, place = {}, lang = 'de') {
  const cat = catalog(site);
  const name = place.name || cat.centre?.name || L(lang, 'Unser Ort', 'Il nostro paese', 'Our Place');
  const bCount = site.buildings?.length || 0;
  const size = bCount > 2400 ? 'city' : bCount > 850 ? 'town' : 'village';

  const quarters = cat.filter(o => o.kind === 'quarter');
  const landmarks = cat.filter(o => o.kind === 'landmark');
  const streets = cat.filter(o => o.kind === 'street');
  const waters = cat.filter(o => o.kind === 'water');
  const areas = cat.filter(o => o.kind === 'area');

  const first = (list, pred) => list.find(pred) || null;
  const pickAll = (list, pred, max = 2) => list.filter(pred).slice(0, max);

  const qCenter = first(quarters, q => Math.hypot(q.x, q.z) < 750) || quarters[0] || null;
  const qAlt = first(quarters, q => q !== qCenter && Math.hypot(q.x, q.z) > 350) || null;
  const lSchool = first(landmarks, l => l.poi === 'school');
  const lChurch = first(landmarks, l => l.poi === 'church' || l.poi === 'castle' || l.poi === 'townhall');
  const lLib = first(landmarks, l => l.poi === 'library' || l.poi === 'community_centre' || l.poi === 'arts_centre' || l.poi === 'theatre');
  const lStation = first(landmarks, l => l.poi === 'station');

  const wRiver = first(waters, w => w.label === 'river') || waters[0] || null;
  const sPed = first(streets, s => s.label === 'pedestrian street') || streets[0] || null;
  const sMain = first(streets, s => s.label === 'main road' && s.length > 400) || first(streets, s => s.label === 'street' && s.length > 400) || null;
  const sBike = first(streets, s => s !== sMain && s !== sPed && s.length > 220 && s.label !== 'motorway') || null;
  const sFast = first(streets, s => s.label === 'motorway') || null;

  const aSquare = first(areas, a => a.label === 'square');
  const aPark = first(areas, a => a.label === 'park');
  const aSport = first(areas, a => a.label === 'sports field' || a.label === 'playground');
  const aParksCar = pickAll(areas, a => a.label === 'car park', 2);
  const aWork = first(areas, a => a.label === 'industrial area' || a.label === 'commercial area');
  const aOrchard = first(areas, a => a.label === 'apple orchard');
  const aVine = first(areas, a => a.label === 'vineyard');
  const aMeadow = first(areas, a => a.label === 'meadow' || a.label === 'field');
  const aForest = first(areas, a => a.label === 'forest');

  const hasCable = (site.aerialways || []).some(a => ['gondola', 'cable_car', 'chair_lift'].includes(a.k));
  const useTram = size !== 'village' && Boolean(sMain);
  const riverName = wRiver?.name || L(lang, 'der Bach', 'il torrente', 'the river');

  const districts = [
    {
      id: 'd1',
      name: L(lang, `Autofreies Zentrum ${name}`, `Centro senza auto di ${name}`, `Car-free centre of ${name}`),
      kind: 'center', direction: 'center', size: 'medium',
      features: ['car_free', 'street_trees', 'benches', 'water_channels'],
      description: L(lang,
        `Im Herzen von ${name} gehören Plätze und Gassen wieder den Menschen, mit schattigen Bäumen, Trinkbrunnen und kühlen Wasserrinnen.`,
        `Nel cuore di ${name} piazze e vicoli tornano alle persone, con alberi d’ombra, fontane e canalette rinfrescanti.`,
        `In the heart of ${name}, squares and lanes belong to people again, cooled by shade trees, fountains and water channels.`),
      anchor: qCenter?.id || aSquare?.id || null,
    },
    {
      id: 'd2',
      name: L(lang, 'Grüner Lern- & Jugendcampus', 'Campus verde e spazio giovani', 'Green school & youth campus'),
      kind: 'school', direction: 'n', size: 'medium',
      features: ['solar_roofs', 'rain_gardens', 'bike_lanes'],
      description: L(lang,
        'Schule, Bibliothek und Freizeitorte mit entsiegelten Höfen, Gärten und sicheren Fahrradwegen.',
        'Scuola, biblioteca e spazi di ritrovo con cortili verdi, orti e piste ciclabili sicure.',
        'School, library and youth spaces with green yards, gardens and safe bike paths.'),
      anchor: lSchool?.id || aPark?.id || null,
    },
    {
      id: 'd3',
      name: wRiver
        ? L(lang, `Lebendiges Ufer an ${riverName}`, `Rive vive lungo ${riverName}`, `Living banks of ${riverName}`)
        : L(lang, 'Grüne Parks & Gärten', 'Parchi e giardini verdi', 'Green parks & gardens'),
      kind: wRiver ? 'water' : 'nature', direction: 'w', size: 'large',
      features: ['flower_strips', 'benches'],
      description: wRiver
        ? L(lang, `Entlang von ${riverName} gibt es wieder Kiesbänke, Schattenbäume, Naturbadestellen und Raum für Hochwasser.`,
            `Lungo ${riverName} tornano ghiaieti, salici, aree fresche e spazio naturale contro le piene.`,
            `Along ${riverName}, natural gravel banks, willows, swimming spots and flood meadows return.`)
        : L(lang, 'Blühende Wiesen, Gemeinschaftsgärten und kühle Schattenparks für alle Generationen.',
            'Prati fioriti, orti comunitari e parchi freschi per tutte le generazioni.',
            'Flower meadows, community gardens and shaded parks for every generation.'),
      anchor: wRiver?.id || aPark?.id || aMeadow?.id || null,
    },
    {
      id: 'd4',
      name: L(lang, 'Holz-Wohnen & Sonnen-Dächer', 'Abitare in legno e tetti solari', 'Timber homes & solar roofs'),
      kind: 'housing', direction: 's', size: 'large',
      features: ['solar_roofs', 'green_roofs', 'wooden_buildings', 'bike_lanes'],
      description: L(lang,
        'Bezahlbare Häuser aus Südtiroler Holz, begrünte Dächer und geteilter Sonnenstrom aus der Nachbarschaft.',
        'Case accessibili in legno locale, tetti verdi ed energia solare condivisa tra vicini.',
        'Affordable homes built from local timber, green roofs and shared neighbourhood solar power.'),
      anchor: qAlt?.id || aWork?.id || null,
    },
    {
      id: 'd5',
      name: L(lang, 'Bergwald & Saubere Energie', 'Bosco di protezione ed energia pulita', 'Mountain forest & clean energy'),
      kind: 'energy', direction: 'e', size: 'large',
      features: ['flower_strips'],
      description: L(lang,
        `Rund um ${name} schützt hitzefester Mischwald vor Muren, während Sonne, Wasser und Wind sauberen Strom liefern.`,
        `Intorno a ${name} un bosco misto protegge dalle frane, mentre sole, acqua e vento producono energia pulita.`,
        `Around ${name}, mixed protective forests guard against mudflows while sun, water and wind power the town.`),
      anchor: aForest?.id || aOrchard?.id || aVine?.id || null,
    },
  ];

  const places = [];
  let pid = 1;
  const addP = (obj) => {
    const id = `p${pid++}`;
    places.push({shape: 'none', color: null, wild: false, size: 'medium', count: 1, anchor: null, ...obj, id});
    return id;
  };

  // Core places anchored on REAL local features
  if (lChurch) {
    addP({
      district: 'd1', type: 'landmark', size: 'large', theme: 'culture',
      name: lChurch.name || L(lang, `Wahrzeichen von ${name}`, `Simbolo di ${name}`, `Landmark of ${name}`),
      description: L(lang, `${lChurch.name || 'Das historische Zentrum'} bleibt das geliebte Herz von ${name} – umgeben von ruhigen, grünen Gassen.`,
        `${lChurch.name || 'Il centro storico'} resta il cuore amato di ${name}, circondato da vie calme e verdi.`,
        `${lChurch.name || 'The historic heart'} remains the cherished centre of ${name}, surrounded by calm green streets.`),
      why: L(lang, 'Was wir heute lieben, bleibt 2050 lebendig erhalten.', 'Ciò che amiamo oggi continua a vivere nel 2050.', 'What we cherish today stays alive in 2050.'),
      contributors: [NICKS[2]], anchor: lChurch.id,
    });
  }

  const pCool = addP({
    district: 'd1', type: 'cooling_fountain', theme: 'climate',
    name: L(lang, `Wasserspiele ${aSquare?.name ? `am ${aSquare.name}` : `in ${name}`}`, `Giochi d’acqua ${aSquare?.name ? `a ${aSquare.name}` : `a ${name}`}`, `Cooling fountains in ${name}`),
    description: L(lang, 'Flache Wasserbecken, Trinkbrunnen und große Schattenbäume machen das Ortszentrum im Sommer angenehm kühl.',
      'Fontane a raso, acqua potabile e grandi alberi mantengono il centro fresco anche d’estate.',
      'Splash fountains, drinking water and shade trees keep the centre pleasantly cool on hot summer days.'),
    why: L(lang, 'Schützt Kinder und Ältere bei heißen Alpensommern.', 'Protegge bambini e anziani nelle estati più calde.', 'Keeps children and elders safe during hotter Alpine summers.'),
    contributors: [NICKS[0], NICKS[7]], anchor: aSquare?.id || sPed?.id || null,
  });

  addP({
    district: 'd1', type: 'market', theme: 'food',
    name: L(lang, `Bauernmarkt ${name}`, `Mercato contadino di ${name}`, `${name} farmers’ market`),
    description: L(lang, 'Bäuerinnen und Bauern aus den Nachbarhöfen bringen frisches Brot, Käse, Obst und Gemüse direkt ins Zentrum.',
      'Contadini dei masi vicini portano pane fresco, formaggio, frutta e verdura direttamente in piazza.',
      'Farmers from neighbouring valleys bring fresh bread, cheese, fruit and vegetables right to the square.'),
    why: L(lang, 'Kurze Wege für gutes Essen und faire Unterstützung für Bergbauern.', 'Filiera cortissima e sostegno ai masi di montagna.', 'Short supply chains and fair support for local mountain farms.'),
    contributors: [NICKS[3]], anchor: sPed?.id || aSquare?.id || null,
  });

  addP({
    district: 'd1', type: 'cargo_bike_hub', size: 'small', theme: 'mobility',
    name: L(lang, 'Lastenrad- & Tauschstation', 'Stazione cargo-bike', 'Cargo-bike hub'),
    description: L(lang, 'Leise Elektro-Lastenräder ersetzen Lieferwagen in den engen Gassen des Ortskerns.',
      'Cargo-bike elettriche silenziose sostituiscono i furgoni nei vicoli del centro.',
      'Quiet electric cargo bikes replace delivery vans in narrow village lanes.'),
    why: L(lang, 'Mehr Sicherheit für Kinder und saubere Luft.', 'Più sicurezza per i bambini e aria pulita.', 'Safer streets for children and cleaner air.'),
    contributors: [NICKS[1]], anchor: sPed?.id || null,
  });

  const pSchool = addP({
    district: 'd2', type: 'school', size: 'large', theme: 'work',
    name: lSchool?.name ? L(lang, `Grüne ${lSchool.name}`, `${lSchool.name} verde`, `Green ${lSchool.name}`) : L(lang, `Grüne Schule ${name}`, `Scuola verde di ${name}`, `Green school of ${name}`),
    description: L(lang, 'Entsiegelter Schulhof mit Schattenbäumen, Hochbeeten, Solardach und Klassenzimmern im Freien.',
      'Cortile scolastico verde con alberi, orti rialzati, tetto solare e lezioni all’aperto.',
      'A green schoolyard with shade trees, raised garden beds, solar roofs and outdoor classrooms.'),
    why: L(lang, 'Lernen im Grünen macht Spaß und hält den Hof kühl.', 'Imparare nel verde è più bello e mantiene fresco il cortile.', 'Learning outdoors feels great and cools the campus.'),
    contributors: [NICKS[1], NICKS[5]], anchor: lSchool?.id || null,
  });

  if (lLib) {
    addP({
      district: 'd2', type: 'library', theme: 'culture',
      name: L(lang, `Offene ${lLib.name || 'Bibliothek'}`, `${lLib.name || 'Biblioteca'} aperta`, `Open ${lLib.name || 'library'}`),
      description: L(lang, 'Ruhige Leseterrasse im Grünen, offene Werkstatt und Treffpunkt ohne Konsumzwang.',
        'Terrazza di lettura nel verde, laboratorio aperto e ritrovo gratuito per tutti.',
        'Quiet outdoor reading terrace, workshop and free gathering place for everyone.'),
      why: L(lang, 'Bildung und Kultur offen für alle Generationen.', 'Cultura e incontro aperti a tutte le generazioni.', 'Culture and learning open to every generation.'),
      contributors: [NICKS[5]], anchor: lLib.id,
    });
  }

  addP({
    district: 'd2', type: 'youth_center', theme: 'community',
    name: L(lang, `Jugendtreff & Repair-Café ${name}`, `Spazio giovani & Repair Café`, `Youth hub & repair café`),
    description: L(lang, 'Ein bunter Treffpunkt für Jugendliche mit Fahrradwerkstatt, Proberaum und offenem Treff.',
      'Uno spazio colorato per ragazzi con ciclofficina, sala prove e incontri.',
      'A lively youth space with a bike workshop, music room and hangout space.'),
    why: L(lang, 'Jugendliche gestalten ihren eigenen Platz im Ort.', 'I giovani costruiscono il proprio spazio in paese.', 'Young people shape their own space in town.'),
    contributors: [NICKS[5], NICKS[7]], anchor: aPark?.id || null,
  });

  addP({
    district: 'd2', type: 'custom', shape: 'giant_tree', color: '#4f9a3f', wild: true, theme: 'fantasy',
    name: L(lang, 'Begehbarer Wunderbaum', 'Albero gigante delle idee', 'Walk-in giant treehouse'),
    description: L(lang, 'Hoch oben in den Ästen warten schattige Lesedecks, Aussichtspunkte und Nistplätze für Vögel.',
      'Tra i rami si trovano terrazze per leggere all’ombra, belvedere e nidi per gli uccelli.',
      'Shady reading decks, lookouts and bird nests perched high in the branches.'),
    why: L(lang, 'Verbindet Fantasie, Natur und Schatten mitten im Ort.', 'Unisce fantasia, natura e ombra nel cuore del paese.', 'Blends imagination, nature and shade right in town.'),
    contributors: [NICKS[7]], anchor: aPark?.id || null,
  });

  // Water / nature places
  let pRiver = null;
  if (wRiver) {
    pRiver = addP({
      district: 'd3', type: 'river_restoration', size: 'large', theme: 'nature',
      name: L(lang, `Naturnahe Ufer an ${riverName}`, `Rive naturali di ${riverName}`, `Restored banks of ${riverName}`),
      description: L(lang, `Statt harter Mauern bekommt ${riverName} flache Kiesbänke, Weiden und Zugänge zum Wasser.`,
        `Al posto dei muri di cemento, ${riverName} ritrova ghiaieti, salici e accessi all’acqua.`,
        `Instead of concrete walls, ${riverName} regains gravel banks, willows and safe access to the water.`),
      why: L(lang, 'Bremst Hochwasser und schenkt Fischen und Vögeln neuen Lebensraum.', 'Rallenta le piene e restituisce habitat a pesci e uccelli.', 'Slows floods and brings fish and birds back.'),
      contributors: [NICKS[4], NICKS[0]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'swimming_pond', theme: 'climate',
      name: L(lang, `Natur-Badestelle an ${riverName}`, `Area balneare naturale su ${riverName}`, `Natural swim spot on ${riverName}`),
      description: L(lang, 'Ein ruhiger Holzsteg am klaren Bergwasser mit schattiger Liegewiese – kostenlos für alle.',
        'Un pontile in legno sull’acqua limpida con prato ombreggiato, gratuito per tutti.',
        'A timber deck by clear Alpine water with a shaded meadow—free for everyone.'),
      why: L(lang, 'Kostenlose Abkühlung mitten in der Natur.', 'Refrigerio gratuito immersi nella natura.', 'Free summer cooling close to home.'),
      contributors: [NICKS[4]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'hydro_plant', theme: 'energy',
      name: L(lang, `Fischfreundliche Wasserkraft ${riverName}`, `Idroelettrico amico dei pesci`, `Fish-friendly hydropower`),
      description: L(lang, 'Erzeugt leise und verlässlich erneuerbaren Strom – eine natürliche Fischtreppe lässt Forellen frei wandern.',
        'Produce elettricità pulita giorno e notte, con una scala di risalita naturale per le trote.',
        'Generates clean round-the-clock power with a natural fish ladder for trout.'),
      why: L(lang, 'Stabile Grundlast auch nachts und im Winter.', 'Energia costante anche di notte e in inverno.', 'Steady renewable power day and night.'),
      contributors: [NICKS[4], NICKS[6]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'custom', shape: 'floating_island', color: '#6ec486', wild: true, theme: 'fantasy',
      name: L(lang, `Schwebender Bienengarten über ${riverName}`, `Giardino sospeso delle api`, `Floating bee garden`),
      description: L(lang, 'Eine blühende Garteninsel schwebt über dem Wasser – ein Paradies für Wildbienen und Schmetterlinge.',
        'Un’isola fiorita sospesa sull’acqua, paradiso per api selvatiche e farfalle.',
        'A flowering island floating above the water—a haven for wild bees and butterflies.'),
      why: L(lang, 'Fantasievolle grüne Oase ohne wertvolle Fläche zu verbrauchen.', 'Un’oasi verde creativa senza consumare suolo.', 'A playful green oasis without taking up ground space.'),
      contributors: [NICKS[3]], anchor: wRiver.id,
    });
  } else {
    addP({
      district: 'd3', type: 'community_garden', theme: 'food',
      name: L(lang, `Gemeinschaftsgarten ${name}`, `Orto comunitario di ${name}`, `${name} community garden`),
      description: L(lang, 'Hochbeete, Kräuter und Obststräucher, gemeinsam gepflegt von Familien, Schule und Senioren.',
        'Orti rialzati, erbe e frutti curati insieme da famiglie, scuola e anziani.',
        'Raised beds, herbs and berries tended together by families, pupils and elders.'),
      why: L(lang, 'Frisches Essen und gelebte Nachbarschaft.', 'Cibo fresco e comunità viva.', 'Fresh local food and strong community ties.'),
      contributors: [NICKS[3]], anchor: aPark?.id || aMeadow?.id || null,
    });
  }

  if (aSport) {
    addP({
      district: 'd3', type: 'skate_park', theme: 'culture',
      name: L(lang, 'Schattiger Sport- & Skatepark', 'Parco sport e skate ombreggiato', 'Shaded sport & skate park'),
      description: L(lang, 'Offene Sportflächen, Rampen, Kletterwand und Trinkbrunnen unter großen Bäumen.',
        'Campi aperti, rampe, parete d’arrampicata e fontanelle sotto grandi alberi.',
        'Open pitches, ramps, climbing and drinking fountains under tall trees.'),
      why: L(lang, 'Bewegung und Gemeinschaft für Jugendliche umsonst.', 'Sport e amicizia gratuiti per i giovani.', 'Free movement and community for young people.'),
      contributors: [NICKS[6]], anchor: aSport.id,
    });
  }

  // Mobility & Housing
  if (lStation) {
    addP({
      district: 'd4', type: 'train_station', size: 'large', theme: 'mobility',
      name: L(lang, `Mobilitäts-Bahnhof ${lStation.name || name}`, `Stazione mobilità ${lStation.name || name}`, `${lStation.name || name} mobility hub`),
      description: L(lang, 'Züge im dichten Takt, überdachtes Fahrradparkhaus und direkter Anschluss an leise E-Busse.',
        'Treni frequenti, velostazione coperta e coincidenze dirette con bus elettrici.',
        'Frequent trains, covered bike parking and seamless electric-bus connections.'),
      why: L(lang, 'Macht Bahn und Rad schneller und entspannter als das Auto.', 'Rende treno e bici più comodi dell’auto.', 'Makes train and bike faster and calmer than driving.'),
      contributors: [NICKS[2], NICKS[1]], anchor: lStation.id,
    });
  }

  if (useTram) {
    addP({
      district: 'd4', type: 'tram_stop', count: 3, theme: 'mobility',
      name: L(lang, `Leise Straßenbahn ${name}`, `Tram silenzioso di ${name}`, `${name} electric tram`),
      description: L(lang, `Gleitet alle paar Minuten über Rasengleise entlang ${sMain.name ? `der ${sMain.name}` : 'der Hauptachse'}.`,
        `Scorre silenzioso ogni pochi minuti lungo ${sMain.name || 'l’asse principale'}.`,
        `Glides every few minutes along ${sMain.name || 'the main corridor'}.`),
      why: L(lang, 'Reduziert Stau und Lärm im gesamten Tal.', 'Riduce traffico e rumore in tutta la valle.', 'Cuts traffic and noise across the valley.'),
      contributors: [NICKS[2]], anchor: sMain.id,
    });
  } else {
    addP({
      district: 'd4', type: 'bike_station', size: 'small', theme: 'mobility',
      name: L(lang, `Rad- & E-Bus-Station ${name}`, `Hub bici e bus elettrico`, `Bike & e-bus hub`),
      description: L(lang, 'Sichere Fahrradboxen, Ladestation und enger E-Bus-Takt in alle Nachbardörfer.',
        'Posti bici sicuri, ricarica e bus elettrici frequenti verso i paesi vicini.',
        'Secure bike parking, charging and frequent electric buses to nearby villages.'),
      why: L(lang, 'Verbindet Dörfer und Täler ganz ohne eigenes Auto.', 'Collega paesi e valli senza bisogno dell’auto.', 'Connects villages and valleys without needing a car.'),
      contributors: [NICKS[1]], anchor: sMain?.id || sBike?.id || null,
    });
  }

  addP({
    district: 'd4', type: 'multigenerational_house', count: size === 'village' ? 1 : 2, theme: 'housing',
    name: L(lang, 'Holzhäuser für Jung & Alt', 'Case in legno per giovani e anziani', 'Timber multigenerational homes'),
    description: L(lang, 'Nachhaltige Wohnungen aus Südtiroler Holz mit fairen Mieten, begrünten Balkonen und geteiltem Garten.',
      'Abitazioni sostenibili in legno locale con affitti equi, balconi verdi e giardino condiviso.',
      'Sustainable local-timber homes with fair rents, green balconies and a shared garden.'),
    why: L(lang, 'Damit junge Familien in ihrem Heimatort bleiben können.', 'Perché le giovani famiglie possano restare nel proprio paese.', 'So young families can afford to stay in their home town.'),
    contributors: [NICKS[1], NICKS[5]], anchor: qAlt?.id || null,
  });

  addP({
    district: 'd4', type: 'biomass_heating', theme: 'energy',
    name: L(lang, 'Fernwärme aus heimischem Holz', 'Teleriscaldamento a legno locale', 'Local timber district heating'),
    description: L(lang, 'Nutzt Restholz aus der Waldpflege für saubere Wärme im Winter – ganz ohne Öl und Gas.',
      'Utilizza legna di recupero dei boschi per riscaldare in modo pulito tutto il paese.',
      'Uses forestry wood chips to heat homes cleanly all winter with zero oil or gas.'),
    why: L(lang, 'Klare, rauchfreie Winterluft im Tal.', 'Aria invernale limpida e pulita in valle.', 'Crisp, clean winter air in the valley.'),
    contributors: [NICKS[6]], anchor: aWork?.id || null,
  });

  // Nature, food & mountain energy
  if (aVine || aOrchard) {
    const target = aVine || aOrchard;
    addP({
      district: 'd5', type: aVine ? 'vineyard' : 'orchard', size: 'large', theme: 'food',
      name: L(lang, aVine ? `Blühende Weinberge ${name}` : `Blühende Obstwiesen ${name}`,
        aVine ? `Vigneti fioriti di ${name}` : `Frutteti fioriti di ${name}`,
        aVine ? `Flowering vineyards of ${name}` : `Flowering orchards of ${name}`),
      description: L(lang, 'Zwischen den Zeilen blühen Wildblumen für Bienen und Falter, bewässert mit sparsamer Technik.',
        'Tra i filari crescono fiori selvatici per api e farfalle con irrigazione parsimoniosa.',
        'Wildflowers bloom between the rows for bees and butterflies, irrigated efficiently.'),
      why: L(lang, 'Bewahrt Kulturlandschaft und Artenvielfalt.', 'Tutela il paesaggio agricolo e la biodiversità.', 'Preserves Alpine agriculture and biodiversity.'),
      contributors: [NICKS[3]], anchor: target.id,
    });
    addP({
      district: 'd5', type: 'beehives', count: 2, theme: 'nature',
      name: L(lang, 'Bienen- & Insekten-Oase', 'Oasi delle api e degli insetti', 'Bee & pollinator oasis'),
      description: L(lang, 'Bunte Bienenstöcke und wilde Blühinseln am Rand der Kulturen.',
        'Arnie colorate e fasce fiorite ai margini dei campi.',
        'Colourful beehives and wildflower strips along the fields.'),
      why: L(lang, 'Ohne Bestäuber gibt es kein Obst und keine Vielfalt.', 'Senza impollinatori non ci sono frutti né biodiversità.', 'Pollinators keep orchards and meadows thriving.'),
      contributors: [NICKS[3]], anchor: target.id,
    });
  }

  addP({
    district: 'd5', type: 'protection_forest', size: 'large', theme: 'climate',
    name: L(lang, `Gemischter Schutzwald ${name}`, `Bosco di protezione di ${name}`, `Mixed protection forest`),
    description: L(lang, 'Lärchen, Buchen, Eichen und Fichten wachsen gemischt und halten die Hänge sicher stabil.',
      'Larici, faggi, querce e abeti crescono insieme rendendo i pendii più resilienti.',
      'Larches, beeches, oaks and spruces grow mixed together to keep mountain slopes stable.'),
    why: L(lang, 'Schützt vor Muren, Steinschlag und Borkenkäfer.', 'Protegge da frane, caduta massi e bostrico.', 'Protects against mudflows, rockfalls and pests.'),
    contributors: [NICKS[6]], anchor: aForest?.id || null,
  });

  if (sFast) {
    addP({
      district: 'd5', type: 'wildlife_bridge', size: 'large', theme: 'nature',
      name: L(lang, `Grünbrücke über ${sFast.name || 'die Autobahn'}`, `Ponte verde su ${sFast.name || 'l’autostrada'}`, `Wildlife bridge over ${sFast.name || 'the motorway'}`),
      description: L(lang, 'Eine breite, mit Büschen und Wiesen bewachsene Brücke verbindet die Lebensräume von Rehen und Füchsen.',
        'Un ampio ponte verde ricoperto di prati e arbusti ricollega gli habitat di caprioli e volpi.',
        'A wide vegetated bridge reconnects habitats for deer and foxes.'),
      why: L(lang, 'Heilt die Zerschneidung des Tals für Wildtiere.', 'Ricuce la frattura della valle per la fauna selvatica.', 'Reconnects fragmented Alpine wildlife corridors.'),
      contributors: [NICKS[6]], anchor: sFast.id,
    });
  }

  addP({
    district: 'd5', type: 'wind_turbine', count: 3, theme: 'energy',
    name: L(lang, 'Höhenwindräder am Kamm', 'Pale eoliche in quota', 'Ridge wind turbines'),
    description: L(lang, 'Leise Windräder auf den Höhen nutzen den alpinen Wind für Winterstrom.',
      'Pale eoliche silenziose in quota producono elettricità pulita anche d’inverno.',
      'Quiet ridge turbines harvest Alpine winds for winter electricity.'),
    why: L(lang, 'Ergänzt Sonnen- und Wasserkraft genau in der kalten Jahreszeit.', 'Integra sole e acqua nei mesi invernali.', 'Complements solar and hydro during winter months.'),
    contributors: [NICKS[2]], anchor: null,
  });

  if (hasCable) {
    addP({
      district: 'd5', type: 'cable_car', theme: 'mobility',
      name: L(lang, 'Solar-Seilbahn in die Berge', 'Funivia solare verso le vette', 'Solar mountain cable car'),
      description: L(lang, 'Die Seilbahn vor Ort fährt mit 100 % erneuerbarem Strom – autofrei hinauf in die Berge.',
        'La funivia del luogo viaggia con energia 100% rinnovabile verso la montagna.',
        'The local cable car runs on 100% renewable power, carrying people uphill car-free.'),
      why: L(lang, 'Hält Bergstraßen ruhig und sauber.', 'Mantiene le strade di montagna calme e pulite.', 'Keeps mountain roads quiet and clean.'),
      contributors: [NICKS[2]], anchor: null,
    });
  }

  // Real-map changes anchored directly on THIS village's real OSM features
  const changes = [];
  let cid = 1;
  const addC = (feature, change, title, text, theme, contributors) => {
    if (!feature) return null;
    const id = `c${cid++}`;
    changes.push({id, feature, change, title, text, theme, contributors});
    return id;
  };

  const cCenter = addC(
    qCenter?.id || aSquare?.id || sPed?.id, 'car_free',
    L(lang, `Autofreies Zentrum ${name}`, `Centro senza auto di ${name}`, `Car-free centre of ${name}`),
    L(lang, `Im Ortskern von ${name} fahren keine Privatwagen mehr – dafür spielen Kinder und fahren Lastenräder.`,
      `Nel centro di ${name} non circolano più auto private: spazio a bambini, panchine e bici.`,
      `Private cars leave the centre of ${name}, opening space for children, benches and cargo bikes.`),
    'mobility', [NICKS[0], NICKS[7]]
  );

  let cPark = null;
  aParksCar.forEach((pk, idx) => {
    const id = addC(
      pk.id, 'depave_park',
      L(lang, `${pk.name ? pk.name : `Parkplatz ${idx + 1}`} wird Schattenpark`, `${pk.name || `Parcheggio ${idx + 1}`} diventa parco`, `${pk.name || `Car park ${idx + 1}`} becomes a park`),
      L(lang, 'Der versiegelte Asphaltparkplatz wird aufgebrochen und schenkt mit großen Bäumen kühlen Schatten.',
        'L’asfalto viene rimosso per lasciare spazio ad alberi d’ombra e terreno che assorbe la pioggia.',
        'Hot asphalt is removed to make way for shade trees and sponge-city ground.'),
      'climate', [NICKS[0]]
    );
    if (!cPark) cPark = id;
  });

  if (useTram && sMain) {
    addC(
      sMain.id, 'tram',
      L(lang, `Straßenbahn auf ${sMain.name || 'der Hauptstraße'}`, `Tram lungo ${sMain.name || 'la via principale'}`, `Tram along ${sMain.name || 'the main avenue'}`),
      L(lang, 'Leise Bahnen ersetzen tausende Autofahrten und schaffen Platz für Bäume und Radwege.',
        'Tram silenziosi sostituiscono migliaia di auto lasciando spazio a alberi e ciclabili.',
        'Quiet trams replace daily car traffic and make room for trees and bike lanes.'),
      'mobility', [NICKS[2]]
    );
  }

  if (wRiver) {
    addC(
      wRiver.id, 'river_restore',
      L(lang, `Renaturierte ${riverName}`, `${riverName} rinaturalizzato`, `Restored ${riverName}`),
      L(lang, `Flache Kiesbänke und Weiden geben ${riverName} Raum für Natur und Hochwasserschutz.`,
        `Ghiaieti e salici restituiscono spazio naturale a ${riverName}.`,
        `Gravel bars and willows restore nature and flood protection along ${riverName}.`),
      'nature', [NICKS[4]]
    );
  }

  if (sBike) {
    addC(
      sBike.id, 'bike_street',
      L(lang, `Fahrradstraße ${sBike.name || ''}`.trim(), `Strada ciclabile ${sBike.name || ''}`.trim(), `Bike street ${sBike.name || ''}`.trim()),
      L(lang, 'Sicherer Schul- und Alltagsweg mit Vorrang für Fahrräder.',
        'Percorso sicuro verso la scuola con priorità alle biciclette.',
        'Safe everyday route to school with priority for bicycles.'),
      'mobility', [NICKS[1]]
    );
  }

  if (aWork) {
    addC(
      aWork.id, 'solar_roofs',
      L(lang, `Solardächer ${aWork.name ? aWork.name : 'im Gewerbegebiet'}`, `Tetti solari nella zona produttiva`, `Solar roofs on work zone`),
      L(lang, 'Alle großen Hallendächer erzeugen sauberen Sonnenstrom für die ganze Gemeinde.',
        'Tutti i grandi tetti producono elettricità solare pulita per il comune.',
        'Large commercial roofs generate clean solar power for the whole municipality.'),
      'energy', [NICKS[2]]
    );
  }

  const keepArea = aVine || aOrchard || aMeadow;
  if (keepArea) {
    addC(
      keepArea.id, 'keep',
      L(lang, `${keepArea.name || (aVine ? 'Weinberge' : aOrchard ? 'Obstwiesen' : 'Wiesen')} bleiben erhalten`,
        `${keepArea.name || 'Prati e campi'} restano verdi`,
        `${keepArea.name || 'Green fields'} stay protected`),
      L(lang, 'Wertvolle Grün- und Kulturflächen bleiben unverbaut und blühen für Bienen und Menschen.',
        'Aree verdi e agricole preziose restano intatte e ricche di biodiversità.',
        'Valuable green and agricultural land stays unbuilt and rich in biodiversity.'),
      'food', [NICKS[3]]
    );
  }

  const tourStops = [
    {place: pCool, text: L(lang, `Willkommen in der 2050-Vorschau für ${name}! Kühle Brunnen und Schattenbäume beleben den Ortskern.`, `Benvenuti nell’anteprima 2050 di ${name}! Fontane e alberi rinfrescano il centro.`, `Welcome to the 2050 preview of ${name}! Cooling fountains and trees bring the centre to life.`)},
    ...(cCenter ? [{place: cCenter, text: L(lang, `Das Zentrum von ${name} ist autofrei – sicher für Kinder, leise und voller Leben.`, `Il centro di ${name} è libero dalle auto: sicuro, silenzioso e vivo.`, `The centre of ${name} is car-free—safe for children, quiet and lively.`)}] : []),
    {place: pSchool, text: L(lang, `Rund um die Schule gibt es jetzt grüne Höfe, Gärten und sichere Radwege.`, `Intorno alla scuola ora ci sono cortili verdi, orti e piste ciclabili sicure.`, `Around the school, green courtyards, gardens and safe bike lanes take over.`)},
    ...(cPark ? [{place: cPark, text: L(lang, 'Wo heute ein heißer Asphaltparkplatz liegt, spendet 2050 ein schattiger Park kühle Luft.', 'Dove oggi c’è un parcheggio asfaltato, nel 2050 cresce un parco ombreggiato.', 'Where hot asphalt sits today, a shaded park cools the neighbourhood in 2050.')}] : []),
    ...(pRiver ? [{place: pRiver, text: L(lang, `Am Wasser von ${riverName} verbinden sich Hochwasserschutz, Natur und Abkühlung.`, `Lungo ${riverName} si uniscono natura, sicurezza dalle piene e refrigerio.`, `Along ${riverName}, flood safety, nature and cool summer spaces meet.`)}] : []),
  ];

  const rawPlan = {
    title: L(lang, `${name} 2050 – Automatische Vorschau`, `${name} 2050 – Anteprima automatica`, `${name} 2050 – Instant preview`),
    tagline: L(lang, 'Aus echten Ortsdaten erzeugt – baut eigene Ideen dazu oder startet ein Klassenprojekt!', 'Generata dai dati reali del comune – aggiungi le tue idee o avvia un progetto di classe!', 'Built live from real town data – place your own ideas or start a class project!'),
    summary: L(lang,
      `Diese automatische 2050-Vorschau für ${name} nutzt echte Gebäude, Straßen, Plätze${wRiver ? `, ${riverName}` : ''} und Höhen vom Land Südtirol. Nutze „+ Idee bauen“, um direkt eigene Visionen in 3D zu platzieren, oder starte oben links ein vollständiges Klassenprojekt mit echten Schüler:innen-Antworten!`,
      `Questa anteprima automatica 2050 per ${name} usa edifici, strade, piazze e rilievi reali dell’Alto Adige. Usa “+ Costruisci idea” per aggiungere le tue visioni in 3D oppure avvia un progetto di classe!`,
      `This instant 2050 preview of ${name} uses real buildings, streets, squares and South Tyrol terrain. Use “+ Place idea” to add your own 3D ideas right now, or launch a full classroom project!`),
    setting: {terrain: place.terrain || 'valley', river: Boolean(wRiver), lake: false, size, season: 'summer', weather: 'sunny'},
    streets: {car_level: size === 'village' ? 'none' : 'few', car_free_center: true, tram: useTram, cable_car: hasCable, bike_paths: true, e_buses: true},
    districts,
    places,
    changes,
    energy: [
      {source: 'solar', share: 38},
      {source: 'hydro', share: wRiver ? 32 : 22},
      {source: 'biomass', share: 16},
      {source: 'wind', share: wRiver ? 8 : 16},
      {source: 'heat_pump', share: 6},
    ],
    tour: tourStops,
    voices: [
      {from: NICKS[0], text: L(lang, `Was wünschst du dir für ${name} im Jahr 2050? Platziere deine Idee direkt in 3D!`, `Che cosa desideri per ${name} nel 2050? Posiziona la tua idea direttamente in 3D!`, `What do you wish for ${name} in 2050? Place your own idea right in 3D!`)},
      {from: NICKS[3], text: L(lang, 'Mehr Bäume, weniger Asphalt und bezahlbare Wohnungen für junge Leute.', 'Più alberi, meno asfalto e case accessibili per i giovani.', 'More trees, less asphalt and affordable homes for young people.')},
    ],
    tensions: [
      {
        topic: L(lang, `Zukunft von ${name}`, `Il futuro di ${name}`, `Future of ${name}`),
        sides: [
          L(lang, 'Neue Wohnungen, gute Erreichbarkeit und lebendige Arbeitsplätze vor Ort.', 'Nuove abitazioni, buoni collegamenti e lavoro vicino a casa.', 'New homes, great access and thriving local jobs.'),
          L(lang, 'Unverbaute Wiesen, ruhige Natur und Schutz vor Hitze und Starkregen.', 'Prati intatti, natura silenziosa e difesa da caldo e piene.', 'Unbuilt meadows, quiet nature and protection from heat and floods.'),
        ],
        question: L(lang, `Wie soll ${name} 2050 wachsen, ohne das zu verlieren, was heute besonders ist?`, `Come dovrebbe crescere ${name} fino al 2050 senza perdere ciò che lo rende speciale?`, `How should ${name} grow by 2050 without losing what makes it special today?`),
      },
    ],
    missing: [
      L(lang, `Welche ganz eigenen Ideen hat eure Klasse für ${name}? Startet oben links euer eigenes Projekt!`, `Quali idee uniche ha la vostra classe per ${name}? Avviate il vostro progetto in alto a sinistra!`, `What unique ideas does your class have for ${name}? Start your own classroom project top-left!`),
    ],
  };

  const checked = checkPlan(rawPlan);
  return {
    lang,
    autoPreview: true,
    place: {...place, name, realMap: true},
    plan: checked.plan,
  };
}
