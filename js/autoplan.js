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
  const lStation = first(landmarks, l => l.poi === 'station' && !/lift|seilbahn|seggiovia|funivia|cabinovia|gondel|umlaufbahn/i.test(l.name || ''));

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
      name: L(lang, `Zentrum ${name}`, `Centro di ${name}`, `Centre of ${name}`),
      kind: 'center', direction: 'center', size: 'medium',
      features: ['car_free', 'street_trees', 'benches', 'water_channels'],
      description: L(lang,
        'Hier fahren keine Autos. Es gibt Bäume, Bänke und Trinkbrunnen.',
        'Qui non passano auto. Ci sono alberi, panchine e fontanelle.',
        'No cars drive here. There are trees, benches and drinking fountains.'),
      anchor: qCenter?.id || aSquare?.id || null,
    },
    {
      id: 'd2',
      name: L(lang, 'Schule und Jugend', 'Scuola e giovani', 'School and youth'),
      kind: 'school', direction: 'n', size: 'medium',
      features: ['solar_roofs', 'rain_gardens', 'bike_lanes'],
      description: L(lang,
        'Schule, Bibliothek und Treffpunkte liegen nah beieinander.',
        'Scuola, biblioteca e ritrovi sono vicini tra loro.',
        'School, library and meeting places are close together.'),
      anchor: lSchool?.id || aPark?.id || null,
    },
    {
      id: 'd3',
      name: wRiver
        ? L(lang, `Am Wasser: ${riverName}`, `Lungo l’acqua: ${riverName}`, `By the water: ${riverName}`)
        : L(lang, 'Parks und Gärten', 'Parchi e giardini', 'Parks and gardens'),
      kind: wRiver ? 'water' : 'nature', direction: 'w', size: 'large',
      features: ['flower_strips', 'benches'],
      description: wRiver
        ? L(lang, 'Hier gibt es Kiesbänke, Bäume und Platz für Hochwasser.',
            'Qui ci sono ghiaia, alberi e spazio per le piene.',
            'There are gravel banks, trees and room for floods here.')
        : L(lang, 'Hier gibt es Wiesen, Gärten und Bäume, die Schatten geben.',
            'Qui ci sono prati, orti e alberi che fanno ombra.',
            'There are meadows, gardens and trees for shade here.'),
      anchor: wRiver?.id || aPark?.id || aMeadow?.id || null,
    },
    {
      id: 'd4',
      name: L(lang, 'Wohnen', 'Abitare', 'Homes'),
      kind: 'housing', direction: 's', size: 'large',
      features: ['solar_roofs', 'green_roofs', 'wooden_buildings', 'bike_lanes'],
      description: L(lang,
        'Hier stehen Holzhäuser mit Solardächern. Die Mieten kann man sich leisten.',
        'Qui ci sono case in legno con tetti solari. Gli affitti ce li si può permettere.',
        'There are wooden houses with solar roofs here. People can afford the rents.'),
      anchor: qAlt?.id || aWork?.id || null,
    },
    {
      id: 'd5',
      name: L(lang, 'Hänge, Wald und Energie', 'Pendii, bosco ed energia', 'Slopes, forest and energy'),
      kind: 'energy', direction: 'e', size: 'large',
      features: ['flower_strips'],
      description: L(lang,
        'Der Wald schützt vor Muren. Strom kommt aus Sonne, Wasser und Wind.',
        'Il bosco protegge dalle frane. L’elettricità viene da sole, acqua e vento.',
        'The forest protects against mudflows. Power comes from sun, water and wind.'),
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
      description: L(lang, 'Das Gebäude steht auch 2050 noch hier. Auf dem Platz davor ist es ruhiger als heute.',
        'L’edificio nel 2050 c’è ancora. Lo spazio davanti è più tranquillo di oggi.',
        'The building is still here in 2050. The space in front of it is quieter than today.'),
      why: L(lang, 'Nicht alles muss neu werden.', 'Non tutto deve cambiare.', 'Not everything has to be new.'),
      contributors: [NICKS[2]], anchor: lChurch.id,
    });
  }

  const pCool = addP({
    district: 'd1', type: 'cooling_fountain', theme: 'climate',
    name: aSquare?.name ? L(lang, `Wasserspiele: ${aSquare.name}`, `Giochi d’acqua: ${aSquare.name}`, `Water play: ${aSquare.name}`) : L(lang, 'Wasserspiele im Zentrum', 'Giochi d’acqua in centro', 'Water play in the centre'),
    description: L(lang, 'Wasser zum Trinken, Spielen und Abkühlen, mitten im Ort.',
      'Acqua per bere, giocare e rinfrescarsi, in mezzo al paese.',
      'Water for drinking, playing and cooling off, right in the centre.'),
    why: L(lang, 'Heiße Tage sind für kleine Kinder und ältere Menschen anstrengend.', 'I giorni molto caldi sono faticosi per i bambini piccoli e gli anziani.', 'Hot days are hard on small children and older people.'),
    contributors: [NICKS[0], NICKS[7]], anchor: aSquare?.id || sPed?.id || null,
  });

  addP({
    district: 'd1', type: 'market', theme: 'food',
    name: L(lang, `Bauernmarkt ${name}`, `Mercato contadino di ${name}`, `${name} farmers’ market`),
    description: L(lang, 'Brot, Käse, Obst und Gemüse von den Höfen in der Nähe.',
      'Pane, formaggio, frutta e verdura dei masi vicini.',
      'Bread, cheese, fruit and vegetables from farms nearby.'),
    why: L(lang, 'Die Wege sind kurz, und das Geld bleibt bei den Höfen.', 'Le distanze sono brevi e i soldi restano ai masi.', 'Distances are short and the money stays with the farms.'),
    contributors: [NICKS[3]], anchor: sPed?.id || aSquare?.id || null,
  });

  addP({
    district: 'd1', type: 'cargo_bike_hub', size: 'small', theme: 'mobility',
    name: L(lang, 'Lastenräder zum Ausleihen', 'Cargo-bike in prestito', 'Cargo bikes to borrow'),
    description: L(lang, 'Mit Lastenrädern kommen Pakete und Einkäufe ins Zentrum, ohne Lieferwagen.',
      'Pacchi e spesa arrivano in centro con le cargo-bike, senza furgoni.',
      'Parcels and shopping reach the centre by cargo bike, without vans.'),
    why: L(lang, 'In engen Gassen sind Lieferwagen gefährlich für Kinder.', 'Nei vicoli stretti i furgoni sono pericolosi per i bambini.', 'In narrow lanes, vans are dangerous for children.'),
    contributors: [NICKS[1]], anchor: sPed?.id || null,
  });

  const pSchool = addP({
    district: 'd2', type: 'school', size: 'large', theme: 'work',
    name: lSchool?.name || L(lang, `Schule ${name}`, `Scuola di ${name}`, `School of ${name}`),
    description: L(lang, 'Im Schulhof stehen Bäume und Hochbeete. Bei gutem Wetter ist der Unterricht draußen.',
      'Nel cortile ci sono alberi e orti rialzati. Con il bel tempo si fa lezione fuori.',
      'There are trees and raised beds in the schoolyard. In good weather, lessons are outside.'),
    why: L(lang, 'Unter Bäumen heizt sich der Hof weniger auf als auf Asphalt.', 'Sotto gli alberi il cortile si scalda meno che sull’asfalto.', 'Under trees the yard heats up less than on asphalt.'),
    contributors: [NICKS[1], NICKS[5]], anchor: lSchool?.id || null,
  });

  if (lLib) {
    addP({
      district: 'd2', type: 'library', theme: 'culture',
      name: lLib.name || L(lang, 'Bibliothek', 'Biblioteca', 'Library'),
      description: L(lang, 'Man kann lesen, basteln oder einfach dasitzen, auch draußen im Garten.',
        'Si può leggere, costruire qualcosa o stare seduti, anche fuori in giardino.',
        'You can read, make things or just sit, also outside in the garden.'),
      why: L(lang, 'Es braucht Orte, an denen man nichts kaufen muss.', 'Servono luoghi dove non si deve comprare niente.', 'People need places where they do not have to buy anything.'),
      contributors: [NICKS[5]], anchor: lLib.id,
    });
  }

  addP({
    district: 'd2', type: 'youth_center', theme: 'community',
    name: L(lang, `Jugendtreff ${name}`, `Centro giovani ${name}`, `Youth centre ${name}`),
    description: L(lang, 'Hier gibt es eine Fahrradwerkstatt, einen Raum für Musik und Platz zum Treffen.',
      'Qui ci sono un’officina per le bici, una sala per la musica e spazio per incontrarsi.',
      'There is a bike workshop, a music room and space to meet.'),
    why: L(lang, 'Jugendliche brauchen einen Raum, den sie selbst einrichten.', 'I ragazzi hanno bisogno di uno spazio da sistemare da soli.', 'Young people need a room they can set up themselves.'),
    contributors: [NICKS[5], NICKS[7]], anchor: aPark?.id || null,
  });

  addP({
    district: 'd2', type: 'tree_house', theme: 'community',
    name: L(lang, 'Baumhaus im Park', 'Casa sull’albero nel parco', 'Tree house in the park'),
    description: L(lang, 'Kinder und eine Tischlerei bauen zusammen ein Baumhaus aus Holz von hier.',
      'Bambini e falegnami costruiscono insieme una casa sull’albero con legno locale.',
      'Children and a local joinery build a tree house together, using timber from nearby.'),
    why: L(lang, 'Was man selbst baut, darauf passt man auf.', 'Di quello che si costruisce ci si prende cura.', 'People look after what they have built themselves.'),
    contributors: [NICKS[7]], anchor: aPark?.id || null,
  });

  // Water / nature places
  let pRiver = null;
  if (wRiver) {
    pRiver = addP({
      district: 'd3', type: 'river_restoration', size: 'large', theme: 'nature',
      name: L(lang, `Mehr Platz für ${wRiver.name || 'den Bach'}`, `Più spazio per ${wRiver.name || 'il torrente'}`, `More room for ${wRiver.name || 'the river'}`),
      description: L(lang, 'Kiesbänke und Weiden statt Mauern. Kinder kommen hier ans Wasser.',
        'Ghiaia e salici al posto dei muri. I bambini qui arrivano all’acqua.',
        'Gravel banks and willows instead of walls. Children can get to the water here.'),
      why: L(lang, 'Bei Hochwasser hat das Wasser hier Platz. Fische und Vögel finden Verstecke.', 'Durante le piene l’acqua qui ha spazio. Pesci e uccelli trovano rifugio.', 'In a flood, the water has room here. Fish and birds find shelter.'),
      contributors: [NICKS[4], NICKS[0]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'swimming_pond', theme: 'climate',
      name: L(lang, `Badeplatz: ${riverName}`, `Zona per il bagno: ${riverName}`, `Swimming spot: ${riverName}`),
      description: L(lang, 'Ein Holzsteg und eine Wiese mit Schatten. Das Baden kostet nichts.',
        'Un pontile di legno e un prato all’ombra. Fare il bagno non costa niente.',
        'A wooden deck and a meadow with shade. Swimming costs nothing.'),
      why: L(lang, 'An heißen Tagen kann man sich hier abkühlen, ohne weit zu fahren.', 'Nei giorni caldi ci si può rinfrescare qui senza andare lontano.', 'On hot days you can cool off here without going far.'),
      contributors: [NICKS[4]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'hydro_plant', theme: 'energy',
      name: L(lang, 'Wasserkraft mit Fischtreppe', 'Idroelettrico con scala per i pesci', 'Hydropower with a fish ladder'),
      description: L(lang, 'Das Wasser liefert Tag und Nacht Strom. Über die Fischtreppe kommen Fische am Kraftwerk vorbei.',
        'L’acqua dà elettricità giorno e notte. Con la scala i pesci superano la centrale.',
        'The water supplies power day and night. Fish get past the plant by the ladder.'),
      why: L(lang, 'Die Sonne liefert nachts keinen Strom, das Wasser schon.', 'Di notte il sole non dà elettricità, l’acqua sì.', 'The sun gives no power at night, the water does.'),
      contributors: [NICKS[4], NICKS[6]], anchor: wRiver.id,
    });
    addP({
      district: 'd3', type: 'flower_strip', theme: 'nature',
      name: L(lang, 'Blumen am Ufer', 'Fiori lungo la riva', 'Flowers on the bank'),
      description: L(lang, 'Am Ufer wird nur zweimal im Jahr gemäht. Wildbienen finden dort vom Frühling bis zum Herbst Nahrung.',
        'La riva si falcia solo due volte l’anno. Le api selvatiche vi trovano cibo dalla primavera all’autunno.',
        'The bank is mown only twice a year, so wild bees find food there from spring to autumn.'),
      why: L(lang, 'Ein Streifen am Rand nimmt niemandem Platz weg.', 'Una striscia lungo la riva non toglie spazio a nessuno.', 'A strip along the edge takes space from nobody.'),
      contributors: [NICKS[3]], anchor: wRiver.id,
    });
  } else {
    addP({
      district: 'd3', type: 'community_garden', theme: 'food',
      name: L(lang, 'Gemeinschaftsgarten', 'Orto comunitario', 'Community garden'),
      description: L(lang, 'Kinder, Eltern und ältere Leute bauen hier zusammen Gemüse, Beeren und Kräuter an.',
        'Bambini, genitori e anziani coltivano insieme verdura, bacche ed erbe.',
        'Children, parents and older people grow vegetables, berries and herbs together here.'),
      why: L(lang, 'Beim Gärtnern lernt man sich kennen.', 'Lavorando nell’orto ci si conosce.', 'People get to know each other while gardening.'),
      contributors: [NICKS[3]], anchor: aPark?.id || aMeadow?.id || null,
    });
  }

  if (aSport) {
    addP({
      district: 'd3', type: 'skate_park', theme: 'culture',
      name: L(lang, 'Sportplatz und Skatepark', 'Campo sportivo e skatepark', 'Sports field and skate park'),
      description: L(lang, 'Spielfelder, Rampen und eine Kletterwand unter Bäumen, dazu ein Trinkbrunnen.',
        'Campi, rampe e una parete d’arrampicata sotto gli alberi, e una fontanella.',
        'Pitches, ramps and a climbing wall under trees, and a drinking fountain.'),
      why: L(lang, 'Hier kann man Sport machen, ohne in einem Verein zu sein.', 'Qui si può fare sport senza essere in una società sportiva.', 'You can do sport here without joining a club.'),
      contributors: [NICKS[6]], anchor: aSport.id,
    });
  }

  // Mobility & Housing
  if (lStation) {
    addP({
      district: 'd4', type: 'train_station', size: 'large', theme: 'mobility',
      name: lStation.name ? (/bahnhof|stazione|station/i.test(lStation.name) ? lStation.name : L(lang, `Bahnhof ${lStation.name}`, `Stazione di ${lStation.name}`, `${lStation.name} station`)) : L(lang, `Bahnhof ${name}`, `Stazione di ${name}`, `${name} station`),
      description: L(lang, 'Züge fahren oft, Räder stehen im Trockenen, und die Busse warten auf den Zug.',
        'I treni passano spesso, le bici stanno al coperto e gli autobus aspettano il treno.',
        'Trains run often, bikes are kept dry, and the buses wait for the train.'),
      why: L(lang, 'Wer gut umsteigen kann, lässt das Auto eher stehen.', 'Chi cambia mezzo facilmente lascia più spesso l’auto a casa.', 'If changing is easy, people leave the car at home more often.'),
      contributors: [NICKS[2], NICKS[1]], anchor: lStation.id,
    });
  }

  if (useTram) {
    addP({
      district: 'd4', type: 'tram_stop', count: 3, theme: 'mobility',
      name: L(lang, 'Straßenbahn', 'Tram', 'Tram'),
      description: L(lang, `Sie fährt alle paar Minuten${sMain.name ? ` durch die Straße „${sMain.name}“` : ''}.`,
        `Passa ogni pochi minuti${sMain.name ? ` lungo ${sMain.name}` : ''}.`,
        `It runs every few minutes${sMain.name ? ` along ${sMain.name}` : ''}.`),
      why: L(lang, 'In eine Straßenbahn passen viel mehr Leute als in ein Auto.', 'In un tram ci stanno molte più persone che in un’auto.', 'A tram holds many more people than a car.'),
      contributors: [NICKS[2]], anchor: sMain.id,
    });
  } else {
    addP({
      district: 'd4', type: 'bike_station', size: 'small', theme: 'mobility',
      name: L(lang, 'Fahrräder und Elektrobus', 'Bici e autobus elettrico', 'Bikes and electric bus'),
      description: L(lang, 'Überdachte Stellplätze und Strom für E-Bikes. Der Bus fährt oft in die Nachbarorte.',
        'Posti coperti e ricarica per le e-bike. L’autobus va spesso nei paesi vicini.',
        'Covered parking and charging for e-bikes. The bus often runs to the villages nearby.'),
      why: L(lang, 'So kommt man auch ohne eigenes Auto in den nächsten Ort.', 'Così si arriva nel paese vicino anche senza auto propria.', 'This way you reach the next village without your own car.'),
      contributors: [NICKS[1]], anchor: sMain?.id || sBike?.id || null,
    });
  }

  addP({
    district: 'd4', type: 'multigenerational_house', count: size === 'village' ? 1 : 2, theme: 'housing',
    name: L(lang, 'Holzhäuser für Jung und Alt', 'Case in legno per giovani e anziani', 'Wooden houses for young and old'),
    description: L(lang, 'Wohnungen aus Holz mit einem gemeinsamen Garten. Die Mieten kann man sich leisten.',
      'Case in legno con un giardino comune. Gli affitti ce li si può permettere.',
      'Wooden homes with a shared garden. People can afford the rents.'),
    why: L(lang, 'Junge Familien sollen im Ort bleiben können.', 'Le giovani famiglie devono poter restare in paese.', 'Young families should be able to stay here.'),
    contributors: [NICKS[1], NICKS[5]], anchor: qAlt?.id || null,
  });

  addP({
    district: 'd4', type: 'biomass_heating', theme: 'energy',
    name: L(lang, 'Heizen mit Holz', 'Riscaldare con il legno', 'Heating with wood'),
    description: L(lang, 'Restholz aus dem Wald heizt viele Häuser gemeinsam, ohne Öl und Gas.',
      'Il legno di scarto del bosco riscalda molte case insieme, senza gasolio né gas.',
      'Waste wood from the forest heats many houses together, without oil or gas.'),
    why: L(lang, 'Eine große Heizung mit Filter macht weniger Rauch als viele kleine Öfen.', 'Un impianto grande con filtro fa meno fumo di tante piccole stufe.', 'One big heating plant with a filter makes less smoke than many small stoves.'),
    contributors: [NICKS[6]], anchor: aWork?.id || null,
  });

  // Nature, food & mountain energy
  if (aVine || aOrchard) {
    const target = aVine || aOrchard;
    addP({
      district: 'd5', type: aVine ? 'vineyard' : 'orchard', size: 'large', theme: 'food',
      name: aVine ? L(lang, 'Weinberg mit Blumen', 'Vigneto con fiori', 'Vineyard with flowers')
        : L(lang, 'Obstwiese mit Blumen', 'Frutteto con fiori', 'Orchard with flowers'),
      description: L(lang, 'Zwischen den Reihen wachsen Blumen. Bewässert wird tropfenweise, das spart Wasser.',
        'Tra i filari crescono fiori. Si irriga a goccia, così si risparmia acqua.',
        'Flowers grow between the rows. Drip watering saves water.'),
      why: L(lang, 'Bienen und Schmetterlinge finden hier Nahrung.', 'Api e farfalle qui trovano cibo.', 'Bees and butterflies find food here.'),
      contributors: [NICKS[3]], anchor: target.id,
    });
    addP({
      district: 'd5', type: 'beehives', count: 2, theme: 'nature',
      name: L(lang, 'Bienenstöcke', 'Arnie', 'Beehives'),
      description: L(lang, 'Sie stehen am Rand der Felder, neben einem Streifen mit Blumen.',
        'Stanno ai bordi dei campi, accanto a una striscia di fiori.',
        'They stand at the edge of the fields, next to a strip of flowers.'),
      why: L(lang, 'Ohne Bienen und andere Insekten gibt es kaum Obst.', 'Senza api e altri insetti c’è poca frutta.', 'Without bees and other insects there is hardly any fruit.'),
      contributors: [NICKS[3]], anchor: target.id,
    });
  }

  addP({
    district: 'd5', type: 'protection_forest', size: 'large', theme: 'climate',
    name: L(lang, 'Schutzwald', 'Bosco di protezione', 'Protection forest'),
    description: L(lang, 'Hier wachsen verschiedene Baumarten, zum Beispiel Lärchen, Buchen und Eichen.',
      'Qui crescono alberi di specie diverse, per esempio larici, faggi e querce.',
      'Different kinds of trees grow here, for example larches, beeches and oaks.'),
    why: L(lang, 'Der Wald hält Steine und Muren auf. Gemischt übersteht er Hitze und Käfer besser.', 'Il bosco ferma sassi e frane. Se è misto resiste meglio a caldo e insetti.', 'The forest holds back rocks and mudflows. When mixed, it copes better with heat and beetles.'),
    contributors: [NICKS[6]], anchor: aForest?.id || null,
  });

  if (sFast) {
    addP({
      district: 'd5', type: 'wildlife_bridge', size: 'large', theme: 'nature',
      name: L(lang, 'Brücke für Tiere', 'Ponte per gli animali', 'Bridge for animals'),
      description: L(lang, `Rehe und Füchse kommen hier sicher über ${sFast.name ? `die ${sFast.name}` : 'die Autobahn'}.`,
        `Caprioli e volpi qui attraversano ${sFast.name ? `la ${sFast.name}` : 'l’autostrada'} in sicurezza.`,
        `Deer and foxes cross ${sFast.name ? `the ${sFast.name}` : 'the motorway'} safely here.`),
      why: L(lang, 'Die Straße teilt das Tal. Viele Tiere kommen sonst nicht auf die andere Seite.', 'La strada divide la valle. Altrimenti molti animali non passano dall’altra parte.', 'The road divides the valley. Many animals cannot get to the other side otherwise.'),
      contributors: [NICKS[6]], anchor: sFast.id,
    });
  }

  addP({
    district: 'd5', type: 'wind_turbine', count: 3, theme: 'energy',
    name: L(lang, 'Windräder am Berg', 'Pale eoliche in montagna', 'Wind turbines on the mountain'),
    description: L(lang, 'Sie stehen oben am Kamm, wo der Wind stärker ist.',
      'Stanno in alto sulla cresta, dove il vento è più forte.',
      'They stand up on the ridge, where the wind is stronger.'),
    why: L(lang, 'Im Winter scheint die Sonne weniger. Dann hilft Strom aus Wind.', 'D’inverno c’è meno sole. Allora aiuta l’elettricità del vento.', 'There is less sun in winter. Then power from wind helps.'),
    contributors: [NICKS[2]], anchor: null,
  });

  if (hasCable) {
    addP({
      district: 'd5', type: 'cable_car', theme: 'mobility',
      name: L(lang, 'Seilbahn', 'Funivia', 'Cable car'),
      description: L(lang, 'Sie fährt mit Strom aus Sonne und Wasser und nimmt auch Räder mit.',
        'Va con elettricità da sole e acqua e porta anche le bici.',
        'It runs on power from sun and water and takes bikes too.'),
      why: L(lang, 'Wer mit der Seilbahn fährt, braucht oben keinen Parkplatz.', 'Chi sale in funivia non ha bisogno di un parcheggio in alto.', 'If you take the cable car, you need no car park at the top.'),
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
    L(lang, 'Zentrum ohne Autos', 'Centro senza auto', 'Centre without cars'),
    L(lang, 'Hier fahren keine Autos mehr. Kinder können auf der Straße spielen.',
      'Qui non passano più auto. I bambini possono giocare in strada.',
      'No cars drive here any more. Children can play in the street.'),
    'mobility', [NICKS[0], NICKS[7]]
  );

  const parkName = (pk, i, word) => (!pk.name ? `${word} ${i + 1}` : /park|parcheggio/i.test(pk.name) ? pk.name : `${word} ${pk.name}`);
  let cPark = null;
  aParksCar.forEach((pk, idx) => {
    const id = addC(
      pk.id, 'depave_park',
      L(lang, `${parkName(pk, idx, 'Parkplatz')} wird grün`, `${parkName(pk, idx, 'Parcheggio')} diventa verde`, `${parkName(pk, idx, 'Car park')} turns green`),
      L(lang, 'Der Asphalt kommt weg. Bäume geben Schatten, und der Boden nimmt den Regen auf.',
        'L’asfalto sparisce. Gli alberi fanno ombra e il terreno assorbe la pioggia.',
        'The asphalt goes. Trees give shade and the ground takes in the rain.'),
      'climate', [NICKS[0]]
    );
    if (!cPark) cPark = id;
  });

  if (useTram && sMain) {
    addC(
      sMain.id, 'tram',
      L(lang, `Straßenbahn ${sMain.name || ''}`.trim(), `Tram ${sMain.name || ''}`.trim(), `Tram ${sMain.name || ''}`.trim()),
      L(lang, 'Hier fährt jetzt eine Straßenbahn. Es bleibt Platz für Bäume und einen Radweg.',
        'Qui ora passa un tram. Resta spazio per alberi e una ciclabile.',
        'A tram runs here now. There is room left for trees and a bike lane.'),
      'mobility', [NICKS[2]]
    );
  }

  if (wRiver) {
    addC(
      wRiver.id, 'river_restore',
      L(lang, `Mehr Platz für ${wRiver.name || 'den Bach'}`, `Più spazio per ${wRiver.name || 'il torrente'}`, `More room for ${wRiver.name || 'the river'}`),
      L(lang, 'Das Ufer ist flach. Bei Hochwasser kann sich das Wasser hier ausbreiten.',
        'La riva è bassa. Durante le piene l’acqua può allargarsi qui.',
        'The bank is low. In a flood, the water can spread out here.'),
      'nature', [NICKS[4]]
    );
  }

  if (sBike) {
    addC(
      sBike.id, 'bike_street',
      L(lang, `Fahrradstraße ${sBike.name || ''}`.trim(), `Strada ciclabile ${sBike.name || ''}`.trim(), `Bike street ${sBike.name || ''}`.trim()),
      L(lang, 'Hier haben Fahrräder Vorrang, auch auf dem Weg zur Schule.',
        'Qui le bici hanno la precedenza, anche sulla strada per la scuola.',
        'Bikes have priority here, also on the way to school.'),
      'mobility', [NICKS[1]]
    );
  }

  if (aWork) {
    addC(
      aWork.id, 'solar_roofs',
      L(lang, `Solardächer ${aWork.name || 'im Gewerbegebiet'}`, 'Tetti solari nella zona produttiva', 'Solar roofs in the business area'),
      L(lang, 'Die Dächer der Hallen sind groß. Hier entsteht viel Strom für die Gemeinde.',
        'I tetti dei capannoni sono grandi. Qui si produce molta elettricità per il comune.',
        'The hall roofs are big. A lot of power for the municipality is made here.'),
      'energy', [NICKS[2]]
    );
  }

  const keepArea = aVine || aOrchard || aMeadow;
  if (keepArea) {
    addC(
      keepArea.id, 'keep',
      L(lang, keepArea.name ? `${keepArea.name} bleibt` : `${aVine ? 'Weinberge' : aOrchard ? 'Obstwiesen' : 'Wiesen'} bleiben`,
        keepArea.name ? `${keepArea.name} resta` : 'Prati e campi restano',
        keepArea.name ? `${keepArea.name} stays` : 'Meadows and fields stay'),
      L(lang, 'Hier wird nicht gebaut.',
        'Qui non si costruisce.',
        'Nothing is built here.'),
      'food', [NICKS[3]]
    );
  }

  const tourStops = [
    {place: pCool, text: L(lang, 'Wir beginnen im Zentrum. An heißen Tagen gibt es hier Wasser und Schatten.', 'Cominciamo dal centro. Nei giorni caldi qui ci sono acqua e ombra.', 'We start in the centre. On hot days there is water and shade here.')},
    ...(cCenter ? [{place: cCenter, text: L(lang, 'Durch das Zentrum fahren keine Autos mehr.', 'In centro non passano più auto.', 'Cars no longer drive through the centre.')}] : []),
    {place: pSchool, text: L(lang, 'Bei der Schule stehen jetzt Bäume im Hof, und ein Radweg führt hin.', 'Nel cortile della scuola ora ci sono alberi e ci si arriva con una ciclabile.', 'The school now has trees in the yard, and a bike path leads there.')},
    ...(cPark ? [{place: cPark, text: L(lang, 'Hier war ein Parkplatz. Jetzt stehen hier Bäume.', 'Qui c’era un parcheggio. Ora ci sono alberi.', 'This was a car park. Now there are trees.')}] : []),
    ...(pRiver ? [{place: pRiver, text: L(lang, 'Zum Schluss ans Wasser. Bei Hochwasser hat es hier Platz.', 'Infine andiamo all’acqua. Durante le piene qui ha spazio.', 'Last, we go to the water. In a flood it has room here.')}] : []),
  ];

  const rawPlan = {
    title: L(lang, `${name} 2050, automatische Vorschau`, `${name} 2050, anteprima automatica`, `${name} 2050, automatic preview`),
    tagline: L(lang, 'Von einem Programm aus Kartendaten erstellt', 'Creata da un programma con i dati delle mappe', 'Made by a program from map data'),
    summary: L(lang,
      `Ein Programm hat diese Vorschau für ${name} aus Kartendaten erstellt. Straßen, Häuser und Berge gibt es wirklich. Die Ideen für 2050 sind Vorschläge des Programms und nicht von einer Klasse. Mit „Idee bauen“ könnt ihr eigene dazustellen.`,
      `Un programma ha creato questa anteprima di ${name} con i dati delle mappe. Strade, case e montagne esistono davvero. Le idee per il 2050 sono proposte del programma, non di una classe. Con “Costruisci idea” potete aggiungere le vostre.`,
      `A program made this preview of ${name} from map data. The streets, houses and mountains are real. The ideas for 2050 are suggestions by the program, not by a class. Use “Build idea” to add your own.`),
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
      {from: NICKS[0], text: L(lang, `Was wünschst du dir für ${name} im Jahr 2050?`, `Che cosa desideri per ${name} nel 2050?`, `What do you wish for ${name} in 2050?`)},
      {from: NICKS[3], text: L(lang, 'Ich möchte später auch hier wohnen können.', 'Da grande vorrei poter abitare ancora qui.', 'I would like to be able to live here later, too.')},
    ],
    tensions: [
      {
        topic: L(lang, 'Bauen oder Wiese lassen', 'Costruire o lasciare il prato', 'Build or keep the meadow'),
        sides: [
          L(lang, 'Es braucht neue Wohnungen und Arbeit im Ort.', 'Servono nuove case e lavoro in paese.', 'New homes and jobs are needed here.'),
          L(lang, 'Die Wiesen sollen bleiben. Sie nehmen Regen auf und kühlen.', 'I prati devono restare. Assorbono la pioggia e rinfrescano.', 'The meadows should stay. They take in rain and keep the air cooler.'),
        ],
        question: L(lang, `Wo darf in ${name} noch gebaut werden, und wo nicht?`, `Dove si può ancora costruire a ${name} e dove no?`, `Where may people still build in ${name}, and where not?`),
      },
    ],
    missing: [
      L(lang, `Welche Ideen hat eure Klasse für ${name}?`, `Quali idee ha la vostra classe per ${name}?`, `What ideas does your class have for ${name}?`),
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
