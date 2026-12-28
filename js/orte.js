// Places registry. South Tyrol: ALL 116 curated 2050 flagship demos (100% of South Tyrol —
// every single municipality across all 8 districts & all 8 Ladin valleys, plus 5 Italian worlds),
// linked 1-to-1 with data/gemeinden.json and layered live site + terrain caching.
// North Tyrol: all 244 municipalities with their maps, and Innsbruck as a 2050 world.


import {REGIONS, regionOf, regionAt} from './region.js';

// districts of both lands (r = land); the capital is a district of its own
export const DISTRICTS = {
  bozen: {de: 'Bozen', it: 'Bolzano', en: 'Bolzano'},
  burggrafenamt: {de: 'Burggrafenamt', it: 'Burgraviato', en: 'Burggrafenamt'},
  eisacktal: {de: 'Eisacktal', it: 'Valle Isarco', en: 'Eisacktal'},
  pustertal: {de: 'Pustertal', it: 'Val Pusteria', en: 'Puster Valley'},
  vinschgau: {de: 'Vinschgau', it: 'Val Venosta', en: 'Vinschgau'},
  salten_schlern: {de: 'Salten-Schlern', it: 'Salto-Sciliar', en: 'Salten-Schlern'},
  ueberetsch_unterland: {de: 'Überetsch-Unterland', it: 'Oltradige-Bassa Atesina', en: 'Überetsch-Unterland'},
  wipptal: {de: 'Wipptal', it: 'Alta Valle Isarco', en: 'Wipptal'},
  innsbruck: {de: 'Innsbruck', it: 'Innsbruck', en: 'Innsbruck', r: 'tirol'},
  innsbruck_land: {de: 'Innsbruck-Land', it: 'Innsbruck-Land', en: 'Innsbruck-Land', r: 'tirol'},
  imst: {de: 'Imst', it: 'Imst', en: 'Imst', r: 'tirol'},
  kitzbuehel: {de: 'Kitzbühel', it: 'Kitzbühel', en: 'Kitzbühel', r: 'tirol'},
  kufstein: {de: 'Kufstein', it: 'Kufstein', en: 'Kufstein', r: 'tirol'},
  landeck: {de: 'Landeck', it: 'Landeck', en: 'Landeck', r: 'tirol'},
  reutte: {de: 'Reutte', it: 'Reutte', en: 'Reutte', r: 'tirol'},
  schwaz: {de: 'Schwaz', it: 'Schwaz', en: 'Schwaz', r: 'tirol'},
};
export const districtsOf = region => Object.entries(DISTRICTS).filter(([, v]) => (v.r || 'suedtirol') === region);
/** the map of a North Tyrol municipality that comes with this website */
export const tyrolMap = id => `demo/tirol/${id}.json`;

export const DEMOS = {
  bozen: {
    id: 'bozen', icon: '🏙️', aliases: ['bozen', 'bolzano', 'bz'],
    name: {de: 'Bozen', it: 'Bolzano', en: 'Bolzano / Bozen'},
    tagline: {de: 'Kühle Stadt der zwei Flüsse · 37 Ideen', it: 'Città fresca dei due fiumi · 37 idee', en: 'Cool city of two rivers · 37 ideas'},
    worldUrl: 'demo/bozen-welt.json', siteUrl: 'demo/bozen-site.json', E: 680297, N: 5152156, g: 'bozen',
  },
  brixen: {
    id: 'brixen', icon: '🏘️', aliases: ['brixen', 'bressanone', 'bx'],
    name: {de: 'Brixen', it: 'Bressanone', en: 'Brixen / Bressanone'},
    tagline: {de: 'Stadt am freien Fluss · 46 Ideen', it: 'Città sul fiume libero · 46 idee', en: 'Town on a free river · 46 ideas'},
    worldUrl: 'demo/welt.json', siteUrl: 'demo/site.json', E: 702925, N: 5176182, g: 'eisacktal',
  },
  innsbruck: {
    id: 'innsbruck', icon: '🌉', aliases: ['innsbruck', 'ibk'],
    name: {de: 'Innsbruck', it: 'Innsbruck', en: 'Innsbruck'},
    tagline: {de: 'Kühle Stadt am freien Inn · 25 Ideen', it: 'Città fresca sull’Inn libero · 25 idee', en: 'Cool city on a free river Inn · 25 ideas'},
    worldUrl: 'demo/innsbruck-welt.json', siteUrl: 'demo/tirol/innsbruck.json', E: 681005, N: 5237438, g: 'innsbruck',
  },
  kufstein: {
    id: 'kufstein', icon: '🏰', aliases: ['kufstein'],
    name: {de: 'Kufstein', it: 'Kufstein', en: 'Kufstein'},
    tagline: {de: 'Klingende Stadt am Fluss · 14 Ideen', it: 'Città sonora sul fiume · 14 idee', en: 'Town of music on the river · 14 ideas'},
    worldUrl: 'demo/kufstein-welt.json', siteUrl: 'demo/tirol/kufstein.json', E: 738297, N: 5274821, g: 'kufstein',
  },
  kitzbuehel: {
    id: 'kitzbuehel', icon: '⛷️', aliases: ['kitzbuehel'],
    name: {de: 'Kitzbühel', it: 'Kitzbühel', en: 'Kitzbühel'},
    tagline: {de: 'Eine Stadt zum Wohnen · 14 Ideen', it: 'Una città dove abitare · 14 idee', en: 'A town to live in · 14 ideas'},
    worldUrl: 'demo/kitzbuehel-welt.json', siteUrl: 'demo/tirol/kitzbuehel.json', E: 755646, N: 5260344, g: 'kitzbuehel',
  },
  schwaz: {
    id: 'schwaz', icon: '⛏️', aliases: ['schwaz'],
    name: {de: 'Schwaz', it: 'Schwaz', en: 'Schwaz'},
    tagline: {de: 'Vom Silber zur Sonne · 14 Ideen', it: 'Dall’argento al sole · 14 idee', en: 'From silver to sun · 14 ideas'},
    worldUrl: 'demo/schwaz-welt.json', siteUrl: 'demo/tirol/schwaz.json', E: 704574, N: 5247056, g: 'schwaz',
  },
  woergl: {
    id: 'woergl', icon: '⏳', aliases: ['woergl'],
    name: {de: 'Wörgl', it: 'Wörgl', en: 'Wörgl'},
    tagline: {de: 'Stadt des Zeitgeldes · 14 Ideen', it: 'La città della moneta-tempo · 14 idee', en: 'The town of time money · 14 ideas'},
    worldUrl: 'demo/woergl-welt.json', siteUrl: 'demo/tirol/woergl.json', E: 730789, N: 5263866, g: 'kufstein',
  },
  hall_in_tirol: {
    id: 'hall_in_tirol', icon: '🪙', aliases: ['hall_in_tirol'],
    name: {de: 'Hall in Tirol', it: 'Hall in Tirol', en: 'Hall in Tirol'},
    tagline: {de: 'Kühle Gassen, altes Salz · 15 Ideen', it: 'Vicoli freschi, sale antico · 15 idee', en: 'Cool lanes, ancient salt · 15 ideas'},
    worldUrl: 'demo/hall_in_tirol-welt.json', siteUrl: 'demo/tirol/hall_in_tirol.json', E: 689628, N: 5239515, g: 'innsbruck_land',
  },
  telfs: {
    id: 'telfs', icon: '🎭', aliases: ['telfs'],
    name: {de: 'Telfs', it: 'Telfs', en: 'Telfs'},
    tagline: {de: 'Viele Sprachen, ein Tisch · 14 Ideen', it: 'Tante lingue, una tavola · 14 idee', en: 'Many languages, one table · 14 ideas'},
    worldUrl: 'demo/telfs-welt.json', siteUrl: 'demo/tirol/telfs.json', E: 656588, N: 5241101, g: 'innsbruck_land',
  },
  imst: {
    id: 'imst', icon: '⛲', aliases: ['imst'],
    name: {de: 'Imst', it: 'Imst', en: 'Imst'},
    tagline: {de: 'Stadt der Brunnen · 14 Ideen', it: 'La città delle fontane · 14 idee', en: 'Town of fountains · 14 ideas'},
    worldUrl: 'demo/imst-welt.json', siteUrl: 'demo/tirol/imst.json', E: 631747, N: 5233099, g: 'imst',
  },
  landeck: {
    id: 'landeck', icon: '🌊', aliases: ['landeck'],
    name: {de: 'Landeck', it: 'Landeck', en: 'Landeck'},
    tagline: {de: 'Wo sich zwei Flüsse treffen · 14 Ideen', it: 'Dove due fiumi si incontrano · 14 idee', en: 'Where two rivers meet · 14 ideas'},
    worldUrl: 'demo/landeck-welt.json', siteUrl: 'demo/tirol/landeck.json', E: 619076, N: 5222187, g: 'landeck',
  },
  reutte: {
    id: 'reutte', icon: '🎨', aliases: ['reutte'],
    name: {de: 'Reutte', it: 'Reutte', en: 'Reutte'},
    tagline: {de: 'Bunte Häuser am wilden Lech · 14 Ideen', it: 'Case dipinte sul Lech selvaggio · 14 idee', en: 'Painted houses by the wild Lech · 14 ideas'},
    worldUrl: 'demo/reutte-welt.json', siteUrl: 'demo/tirol/reutte.json', E: 629473, N: 5260951, g: 'reutte',
  },
  mayrhofen: {
    id: 'mayrhofen', icon: '🚂', aliases: ['mayrhofen'],
    name: {de: 'Mayrhofen', it: 'Mayrhofen', en: 'Mayrhofen'},
    tagline: {de: 'Leise Bahn, wache Täler · 14 Ideen', it: 'Treno silenzioso, valli vive · 14 idee', en: 'Quiet train, lively valleys · 14 ideas'},
    worldUrl: 'demo/mayrhofen-welt.json', siteUrl: 'demo/tirol/mayrhofen.json', E: 717065, N: 5227716, g: 'schwaz',
  },
  soelden: {
    id: 'soelden', icon: '🧊', aliases: ['soelden'],
    name: {de: 'Sölden', it: 'Sölden', en: 'Sölden'},
    tagline: {de: 'Dorf unter dem Gletscher · 14 Ideen', it: 'Il paese sotto il ghiacciaio · 14 idee', en: 'Village below the glacier · 14 ideas'},
    worldUrl: 'demo/soelden-welt.json', siteUrl: 'demo/tirol/soelden.json', E: 652698, N: 5203412, g: 'imst',
  },
  st_johann_in_tirol: {
    id: 'st_johann_in_tirol', icon: '🥨', aliases: ['st_johann_in_tirol'],
    name: {de: 'St. Johann in Tirol', it: 'St. Johann in Tirol', en: 'St. Johann in Tirol'},
    tagline: {de: 'Ein Dorf zwischen den Achen · 14 Ideen', it: 'Un paese tra i torrenti · 14 idee', en: 'A village between the rivers · 14 ideas'},
    worldUrl: 'demo/st_johann_in_tirol-welt.json', siteUrl: 'demo/tirol/st_johann_in_tirol.json', E: 758102, N: 5268920, g: 'kitzbuehel',
  },
  seefeld_in_tirol: {
    id: 'seefeld_in_tirol', icon: '🌲', aliases: ['seefeld_in_tirol'],
    name: {de: 'Seefeld in Tirol', it: 'Seefeld in Tirol', en: 'Seefeld in Tirol'},
    tagline: {de: 'Hochebene der Ruhe · 15 Ideen', it: 'L’altopiano della quiete · 15 idee', en: 'Plateau of quiet · 15 ideas'},
    worldUrl: 'demo/seefeld_in_tirol-welt.json', siteUrl: 'demo/tirol/seefeld_in_tirol.json', E: 665220, N: 5244036, g: 'innsbruck_land',
  },
  wattens: {
    id: 'wattens', icon: '💎', aliases: ['wattens'],
    name: {de: 'Wattens', it: 'Wattens', en: 'Wattens'},
    tagline: {de: 'Werkstatt aus Glas und Papier · 14 Ideen', it: 'Officina di vetro e carta · 14 idee', en: 'Workshop of glass and paper · 14 ideas'},
    worldUrl: 'demo/wattens-welt.json', siteUrl: 'demo/tirol/wattens.json', E: 695875, N: 5241045, g: 'innsbruck_land',
  },
  steinach_am_brenner: {
    id: 'steinach_am_brenner', icon: '🛤️', aliases: ['steinach_am_brenner'],
    name: {de: 'Steinach am Brenner', it: 'Steinach am Brenner', en: 'Steinach am Brenner'},
    tagline: {de: 'Das leise Wipptal · 14 Ideen', it: 'La Wipptal silenziosa · 14 idee', en: 'The quiet Wipp Valley · 14 ideas'},
    worldUrl: 'demo/steinach_am_brenner-welt.json', siteUrl: 'demo/tirol/steinach_am_brenner.json', E: 687201, N: 5218201, g: 'innsbruck_land',
  },
  eben_am_achensee: {
    id: 'eben_am_achensee', icon: '⛵', aliases: ['eben_am_achensee'],
    name: {de: 'Eben am Achensee', it: 'Eben am Achensee', en: 'Eben am Achensee'},
    tagline: {de: 'Notburgas gedeckter Tisch · 14 Ideen', it: 'La tavola di Notburga · 14 idee', en: 'Notburga’s table · 14 ideas'},
    worldUrl: 'demo/eben_am_achensee-welt.json', siteUrl: 'demo/tirol/eben_am_achensee.json', E: 708176, N: 5255004, g: 'schwaz',
  },
  alpbach: {
    id: 'alpbach', icon: '🪵', aliases: ['alpbach'],
    name: {de: 'Alpbach', it: 'Alpbach', en: 'Alpbach'},
    tagline: {de: 'Dorf der guten Gespräche · 14 Ideen', it: 'Il paese dei buoni discorsi · 14 idee', en: 'Village of good talks · 14 ideas'},
    worldUrl: 'demo/alpbach-welt.json', siteUrl: 'demo/tirol/alpbach.json', E: 722099, N: 5253686, g: 'kufstein',
  },
  ehrwald: {
    id: 'ehrwald', icon: '🏔️', aliases: ['ehrwald'],
    name: {de: 'Ehrwald', it: 'Ehrwald', en: 'Ehrwald'},
    tagline: {de: 'Unter der Zugspitze · 15 Ideen', it: 'Sotto la Zugspitze · 15 idee', en: 'Below the Zugspitze · 15 ideas'},
    worldUrl: 'demo/ehrwald-welt.json', siteUrl: 'demo/tirol/ehrwald.json', E: 644916, N: 5251255, g: 'reutte',
  },
  st_anton_am_arlberg: {
    id: 'st_anton_am_arlberg', icon: '🎿', aliases: ['st_anton_am_arlberg'],
    name: {de: 'St. Anton am Arlberg', it: 'St. Anton am Arlberg', en: 'St. Anton am Arlberg'},
    tagline: {de: 'Neue Spuren am Arlberg · 15 Ideen', it: 'Nuove tracce all’Arlberg · 15 idee', en: 'New tracks on the Arlberg · 15 ideas'},
    worldUrl: 'demo/st_anton_am_arlberg-welt.json', siteUrl: 'demo/tirol/st_anton_am_arlberg.json', E: 596044, N: 5220266, g: 'landeck',
  },
  ischgl: {
    id: 'ischgl', icon: '🎶', aliases: ['ischgl'],
    name: {de: 'Ischgl', it: 'Ischgl', en: 'Ischgl'},
    tagline: {de: 'Lautes Fest, leises Tal · 14 Ideen', it: 'Festa rumorosa, valle quieta · 14 idee', en: 'Loud party, quiet valley · 14 ideas'},
    worldUrl: 'demo/ischgl-welt.json', siteUrl: 'demo/tirol/ischgl.json', E: 598150, N: 5207309, g: 'landeck',
  },
  meran: {
    id: 'meran', icon: '🌴', aliases: ['meran', 'merano'],
    name: {de: 'Meran', it: 'Merano', en: 'Merano / Meran'},
    tagline: {de: 'Grüne Gartenstadt an der Passer · 24 Ideen', it: 'Città giardino sul Passirio · 24 idee', en: 'Green garden city on the Passer · 24 ideas'},
    worldUrl: 'demo/meran-welt.json', siteUrl: 'demo/meran-site.json', E: 665171, N: 5170903, g: 'burggrafenamt',
  },
  bruneck: {
    id: 'bruneck', icon: '🌲', aliases: ['bruneck', 'brunico'],
    name: {de: 'Bruneck', it: 'Brunico', en: 'Bruneck / Brunico'},
    tagline: {de: 'Holz- & Energiestadt im Pustertal · 20 Ideen', it: 'Città del legno e dell’energia · 20 idee', en: 'Timber & energy town in Puster Valley · 20 ideas'},
    worldUrl: 'demo/bruneck-welt.json', siteUrl: 'demo/bruneck-site.json', E: 723979, N: 5186632, g: 'pustertal',
  },
  schlanders: {
    id: 'schlanders', icon: '☀️', aliases: ['schlanders', 'silandro'],
    name: {de: 'Schlanders', it: 'Silandro', en: 'Schlanders / Silandro'},
    tagline: {de: 'Sonnen- & Wassertal im Vinschgau · 18 Ideen', it: 'Valle del sole e dell’acqua · 18 idee', en: 'Sun & water valley in Vinschgau · 18 ideas'},
    worldUrl: 'demo/schlanders-welt.json', siteUrl: 'demo/schlanders-site.json', E: 635687, N: 5165515, g: 'vinschgau',
  },
  urtijei: {
    id: 'urtijei', icon: '⛰️', aliases: ['urtijei', 'urtijëi', 'ortisei', 'st_ulrich', 'st-ulrich', 'st. ulrich'],
    name: {de: 'St. Ulrich (Urtijëi)', it: 'Ortisei (Urtijëi)', en: 'Ortisei / Urtijëi'},
    tagline: {de: 'Grünes Dolomitendorf in Gröden · 17 Ideen', it: 'Paese verde nelle Dolomiti · 17 idee', en: 'Green Dolomite village in Val Gardena · 17 ideas'},
    worldUrl: 'demo/urtijei-welt.json', siteUrl: 'demo/urtijei-site.json', E: 704602, N: 5161685, g: 'salten_schlern',
  },
  sterzing: {
    id: 'sterzing', icon: '🏰', aliases: ['sterzing', 'vipiteno'],
    name: {de: 'Sterzing', it: 'Vipiteno', en: 'Sterzing / Vipiteno'},
    tagline: {de: 'Leises Alpentor im Wipptal · 17 Ideen', it: 'Porta alpina silenziosa · 17 idee', en: 'Quiet Alpine gateway in Wipptal · 17 ideas'},
    worldUrl: 'demo/sterzing-welt.json', siteUrl: 'demo/sterzing-site.json', E: 684936, N: 5196861, g: 'wipptal',
  },
  kaltern: {
    id: 'kaltern', icon: '🍷', aliases: ['kaltern', 'caldaro', 'kaltern an der weinstraße', 'caldaro sulla strada del vino'],
    name: {de: 'Kaltern', it: 'Caldaro', en: 'Kaltern / Caldaro'},
    tagline: {de: 'Kühles Weindorf im Überetsch · 18 Ideen', it: 'Borgo fresco nell’Oltradige · 18 idee', en: 'Cool wine village in Überetsch · 18 ideas'},
    worldUrl: 'demo/kaltern-welt.json', siteUrl: 'demo/kaltern-site.json', E: 672681, N: 5142441, g: 'ueberetsch_unterland',
  },
  innichen: {
    id: 'innichen', icon: '🏔️', aliases: ['innichen', 'san candido', 'sancandido'],
    name: {de: 'Innichen', it: 'San Candido', en: 'Innichen / San Candido'},
    tagline: {de: 'Grünes Tor zu den Drei Zinnen · 18 Ideen', it: 'Porta verde delle Tre Cime · 18 idee', en: 'Green gateway to the Three Peaks · 18 ideas'},
    worldUrl: 'demo/innichen-welt.json', siteUrl: 'demo/innichen-site.json', E: 750572, N: 5180719, g: 'pustertal',
  },
  mals: {
    id: 'mals', icon: '🌾', aliases: ['mals', 'malles', 'malles venosta'],
    name: {de: 'Mals', it: 'Malles', en: 'Mals / Malles'},
    tagline: {de: 'Bio- & Winddorf im Obervinschgau · 18 Ideen', it: 'Paese bio e del vento · 18 idee', en: 'Bio & wind village in Upper Vinschgau · 18 ideas'},
    worldUrl: 'demo/mals-welt.json', siteUrl: 'demo/mals-site.json', E: 618259, N: 5171646, g: 'vinschgau',
  },
  corvara: {
    id: 'corvara', icon: '🚠', aliases: ['corvara', 'corvara in badia'],
    name: {de: 'Corvara (Badia)', it: 'Corvara in Badia', en: 'Corvara (Badia)'},
    tagline: {de: 'Autofreies Dolomitendorf im Gadertal · 17 Ideen', it: 'Paese alpino senza auto in Val Badia · 17 idee', en: 'Car-free Dolomite village in Val Badia · 17 ideas'},
    worldUrl: 'demo/corvara-welt.json', siteUrl: 'demo/corvara-site.json', E: 720325, N: 5159125, g: 'pustertal',
  },
  neumarkt: {
    id: 'neumarkt', icon: '🏛️', aliases: ['neumarkt', 'egna'],
    name: {de: 'Neumarkt', it: 'Egna', en: 'Neumarkt / Egna'},
    tagline: {de: 'Kühle Laubenstadt an der Etsch · 18 Ideen', it: 'Borgo fresco sotto i portici · 18 idee', en: 'Cool arcade town on the Adige · 18 ideas'},
    worldUrl: 'demo/neumarkt-welt.json', siteUrl: 'demo/neumarkt-site.json', E: 674961, N: 5131770, g: 'ueberetsch_unterland',
  },
  aldein: {
    id: 'aldein', icon: '🪨', aliases: ['aldein', 'aldino', 'bletterbach'],
    name: {de: 'Aldein (Bletterbach)', it: 'Aldino (Bletterbach)', en: 'Aldein / Bletterbach'},
    short: {de: 'Aldein', it: 'Aldino', en: 'Aldein'},
    tagline: {de: 'Geoparc-Dorf am Regglberg · 15 Ideen', it: 'Paese Geoparc sul Regglberg · 15 idee', en: 'Geoparc village by Bletterbach · 15 ideas'},
    worldUrl: 'demo/aldein-welt.json', siteUrl: 'demo/aldein-site.json', E: 681084, N: 5137705, g: 'ueberetsch_unterland',
  },
  leifers: {
    id: 'leifers', icon: '🍎', aliases: ['leifers', 'laives'],
    name: {de: 'Leifers / Laives', it: 'Laives', en: 'Laives / Leifers'},
    short: {de: 'Leifers', it: 'Laives', en: 'Laives'},
    tagline: {de: 'Kühle Stadt mit Tram & Solardächern (IT) · 18 Ideen', it: 'Città fresca con tram e tetti solari · 18 idee', en: 'Cool city with tram & solar roofs (IT) · 18 ideas'},
    worldUrl: 'demo/leifers-welt.json', siteUrl: 'demo/leifers-site.json', E: 679402, N: 5143676, g: 'ueberetsch_unterland',
  },
  sand_in_taufers: {
    id: 'sand_in_taufers', icon: '💧', aliases: ['sand in taufers', 'sand_in_taufers', 'campo tures', 'taufers'],
    name: {de: 'Sand in Taufers', it: 'Campo Tures', en: 'Sand in Taufers / Campo Tures'},
    short: {de: 'Sand i. T.', it: 'Campo Tures', en: 'Sand i. T.'},
    tagline: {de: 'Naturpark- & Wasserdorf im Ahrntal · 16 Ideen', it: 'Paese parco naturale in Valle Aurina · 16 idee', en: 'Nature park & river town in Ahrntal · 16 ideas'},
    worldUrl: 'demo/sand_in_taufers-welt.json', siteUrl: 'demo/sand_in_taufers-site.json', E: 725001, N: 5200429, g: 'pustertal',
  },
  st_leonhard: {
    id: 'st_leonhard', icon: '🏞️', aliases: ['st. leonhard', 'st_leonhard', 'san leonardo', 'passeier', 'passeiertal'],
    name: {de: 'St. Leonhard i. P.', it: 'San Leonardo in Passiria', en: 'St. Leonhard (Passeier)'},
    short: {de: 'St. Leonhard', it: 'S. Leonardo', en: 'St. Leonhard'},
    tagline: {de: 'Stilles Bergtal an der Passer · 16 Ideen', it: 'Valle tranquilla sul Passirio · 16 idee', en: 'Quiet Alpine valley on the Passer · 16 ideas'},
    worldUrl: 'demo/st_leonhard-welt.json', siteUrl: 'demo/st_leonhard-site.json', E: 671436, N: 5186713, g: 'burggrafenamt',
  },
  sarntal: {
    id: 'sarntal', icon: '🪵', aliases: ['sarntal', 'sarnthein', 'sarentino'],
    name: {de: 'Sarntal (Sarnthein)', it: 'Sarentino', en: 'Sarntal / Sarentino'},
    short: {de: 'Sarntal', it: 'Sarentino', en: 'Sarntal'},
    tagline: {de: 'Grünes Herz aus Holz & Handwerk · 16 Ideen', it: 'Cuore verde di legno e artigianato · 16 idee', en: 'Green heart of timber & craft · 16 ideas'},
    worldUrl: 'demo/sarntal-welt.json', siteUrl: 'demo/sarntal-site.json', E: 680351, N: 5168190, g: 'salten_schlern',
  },
  ritten: {
    id: 'ritten', icon: '🚋', aliases: ['ritten', 'renon', 'klobenstein', 'collalbo'],
    name: {de: 'Ritten (Klobenstein)', it: 'Renon (Collalbo)', en: 'Ritten / Renon'},
    short: {de: 'Ritten', it: 'Renon', en: 'Ritten'},
    tagline: {de: 'Sonnenplateau der Rittner Bahn · 16 Ideen', it: 'Altopiano del trenino solare · 16 idee', en: 'Sunny plateau of the Ritten railway · 16 ideas'},
    worldUrl: 'demo/ritten-welt.json', siteUrl: 'demo/ritten-site.json', E: 688390, N: 5157024, g: 'salten_schlern',
  },
  lana: {
    id: 'lana', icon: '🌸', aliases: ['lana'],
    name: {de: 'Lana', it: 'Lana', en: 'Lana'},
    tagline: {de: 'Blühendes Apfeldorf am Vigiljoch · 17 Ideen', it: 'Borgo fiorito ai piedi di Monte San Vigilio · 17 idee', en: 'Flowering apple town by Vigiljoch · 17 ideas'},
    worldUrl: 'demo/lana-welt.json', siteUrl: 'demo/lana-site.json', E: 664227, N: 5164730, g: 'burggrafenamt',
  },
  graun: {
    id: 'graun', icon: '🌊', aliases: ['graun', 'curon', 'reschen', 'reschensee', 'lago di resia'],
    name: {de: 'Graun (Reschensee)', it: 'Curon (Lago di Resia)', en: 'Graun / Lake Reschen'},
    short: {de: 'Graun', it: 'Curon', en: 'Graun'},
    tagline: {de: 'Wind-, Wasser- & Dreiländerdorf · 15 Ideen', it: 'Paese del vento e dell’acqua · 15 idee', en: 'Wind, water & three-border village · 15 ideas'},
    worldUrl: 'demo/graun-welt.json', siteUrl: 'demo/graun-site.json', E: 617606, N: 5185055, g: 'vinschgau',
  },
  eppan: {
    id: 'eppan', icon: '🍇', aliases: ['eppan', 'appiano', 'st. michael', 'eppan an der weinstraße', 'appiano sulla strada del vino'],
    name: {de: 'Eppan (Weinstraße)', it: 'Appiano', en: 'Eppan / Appiano'},
    short: {de: 'Eppan', it: 'Appiano', en: 'Eppan'},
    tagline: {de: 'Kühle Burgen- & Gartenstadt im Überetsch · 17 Ideen', it: 'Città fresca dei castelli nell’Oltradige · 17 idee', en: 'Cool castle & garden town in Überetsch · 17 ideas'},
    worldUrl: 'demo/eppan-welt.json', siteUrl: 'demo/eppan-site.json', E: 673486, N: 5147113, g: 'ueberetsch_unterland',
  },
  klausen: {
    id: 'klausen', icon: '🎨', aliases: ['klausen', 'chiusa', 'tluses', 'säben'],
    name: {de: 'Klausen', it: 'Chiusa', en: 'Klausen / Chiusa'},
    short: {de: 'Klausen', it: 'Chiusa', en: 'Klausen'},
    tagline: {de: 'Leises Künstlerstädtchen am Eisack · 16 Ideen', it: 'Borgo degli artisti sull’Isarco · 16 idee', en: 'Quiet artists’ town on the Eisack · 16 ideas'},
    worldUrl: 'demo/klausen-welt.json', siteUrl: 'demo/klausen-site.json', E: 696411, N: 5168351, g: 'eisacktal',
  },
  kastelruth: {
    id: 'kastelruth', icon: '🔔', aliases: ['kastelruth', 'castelrotto', 'ciastel', 'schlern', 'seiser alm'],
    name: {de: 'Kastelruth', it: 'Castelrotto', en: 'Kastelruth / Castelrotto'},
    short: {de: 'Kastelruth', it: 'Castelrotto', en: 'Kastelruth'},
    tagline: {de: 'Autofreies Schlern-Plateau & Seilbahn · 16 Ideen', it: 'Altopiano dello Sciliar senza auto · 16 idee', en: 'Car-free Schlern plateau & cable car · 16 ideas'},
    worldUrl: 'demo/kastelruth-welt.json', siteUrl: 'demo/kastelruth-site.json', E: 696162, N: 5160325, g: 'salten_schlern',
  },
  salurn: {
    id: 'salurn', icon: '🌿', aliases: ['salurn', 'salorno', 'salurn an der weinstraße', 'salorno sulla strada del vino'],
    name: {de: 'Salurn / Salorno', it: 'Salorno', en: 'Salorno / Salurn'},
    short: {de: 'Salurn', it: 'Salorno', en: 'Salorno'},
    tagline: {de: 'Grünes, zweisprachiges Südtor an der Etsch (IT) · 17 Ideen', it: 'Porta verde e bilingue sull’Adige · 17 idee', en: 'Green bilingual southern gateway on the Adige (IT) · 17 ideas'},
    worldUrl: 'demo/salurn-welt.json', siteUrl: 'demo/salurn-site.json', E: 670466, N: 5123046, g: 'ueberetsch_unterland',
  },
  ulten: {
    id: 'ulten', icon: '🌲', aliases: ['ulten', 'ultimo', 'ultental', 'st. walburg', 'st walburg', 'santa valburga'],
    name: {de: 'Ulten (St. Walburg)', it: 'Ultimo (S. Valburga)', en: 'Ulten / Ultimo'},
    short: {de: 'Ulten', it: 'Ultimo', en: 'Ulten'},
    tagline: {de: 'Urwüchsiges Holz- & Wassertal · 16 Ideen', it: 'Valle autentica del legno e dell’acqua · 16 idee', en: 'Ancient timber & hydro valley · 16 ideas'},
    worldUrl: 'demo/ulten-welt.json', siteUrl: 'demo/ulten-site.json', E: 653648, N: 5156953, g: 'burggrafenamt',
  },
  prad: {
    id: 'prad', icon: '🦅', aliases: ['prad', 'prato', 'prad am stilfserjoch', 'prato allo stelvio', 'stilfserjoch', 'ortler'],
    name: {de: 'Prad am Stilfserjoch', it: 'Prato allo Stelvio', en: 'Prad (Stelvio Park)'},
    short: {de: 'Prad', it: 'Prato', en: 'Prad'},
    tagline: {de: 'Nationalpark- & Wasserdorf am Ortler · 16 Ideen', it: 'Paese Parco Nazionale ai piedi dell’Ortles · 16 idee', en: 'National park & river village by Ortler · 16 ideas'},
    worldUrl: 'demo/prad-welt.json', siteUrl: 'demo/prad-site.json', E: 621868, N: 5163844, g: 'vinschgau',
  },
  villnoess: {
    id: 'villnoess', icon: '🐑', aliases: ['villnöß', 'villnoess', 'funes', 'st. peter', 'geisler'],
    name: {de: 'Villnöß (Geisler)', it: 'Funes (Odle)', en: 'Villnöß / Funes'},
    short: {de: 'Villnöß', it: 'Funes', en: 'Villnöß'},
    tagline: {de: 'Stilles Geisler-Tal der sanften Mobilität · 15 Ideen', it: 'Valle tranquilla delle Odle · 15 idee', en: 'Quiet Geisler Dolomites soft-mobility valley · 15 ideas'},
    worldUrl: 'demo/villnoess-welt.json', siteUrl: 'demo/villnoess-site.json', E: 705203, N: 5168970, g: 'eisacktal',
  },
  welschnofen: {
    id: 'welschnofen', icon: '🌹', aliases: ['welschnofen', 'nova levante', 'rosengarten', 'eggental', 'karersee'],
    name: {de: 'Welschnofen (Rosengarten)', it: 'Nova Levante (Catinaccio)', en: 'Welschnofen / Nova Levante'},
    short: {de: 'Welschnofen', it: 'Nova Levante', en: 'Welschnofen'},
    tagline: {de: 'Seilbahn- & Sternendorf unterm Rosengarten · 15 Ideen', it: 'Paese funivia e delle stelle sotto il Catinaccio · 15 idee', en: 'Cable-car & dark-sky village by Rosengarten · 15 ideas'},
    worldUrl: 'demo/welschnofen-welt.json', siteUrl: 'demo/welschnofen-site.json', E: 695062, N: 5144987, g: 'salten_schlern',
  },
  sexten: {
    id: 'sexten', icon: '☀️', aliases: ['sexten', 'sesto', 'drei zinnen', 'helm', 'fischleintal'],
    name: {de: 'Sexten (Drei Zinnen)', it: 'Sesto (Tre Cime)', en: 'Sexten / Sesto'},
    short: {de: 'Sexten', it: 'Sesto', en: 'Sexten'},
    tagline: {de: 'Autofreies Dolomitendorf unterm Helmjet · 16 Ideen', it: 'Paese dolomitico senza auto · 16 idee', en: 'Car-free Dolomite village by Helmjet · 16 ideas'},
    worldUrl: 'demo/sexten-welt.json', siteUrl: 'demo/sexten-site.json', E: 756120, N: 5177491, g: 'pustertal',
  },
  brenner: {
    id: 'brenner', icon: '🚆', aliases: ['brenner', 'brennero', 'gossensaß', 'gossensass', 'colle isarco'],
    name: {de: 'Brenner (Gossensaß)', it: 'Brennero (Colle Isarco)', en: 'Brenner / Gossensaß'},
    short: {de: 'Brenner', it: 'Brennero', en: 'Brenner'},
    tagline: {de: 'Stilles Bahndorf am Brenner-Basistunnel · 15 Ideen', it: 'Paese ferroviario silenzioso al Brennero · 15 idee', en: 'Quiet Alpine rail village at Brenner · 15 ideas'},
    worldUrl: 'demo/brenner-welt.json', siteUrl: 'demo/brenner-site.json', E: 686019, N: 5201176, g: 'wipptal',
  },
  naturns: {
    id: 'naturns', icon: '🌞', aliases: ['naturns', 'naturno', 'unterstell'],
    name: {de: 'Naturns', it: 'Naturno', en: 'Naturns / Naturno'},
    short: {de: 'Naturns', it: 'Naturno', en: 'Naturns'},
    tagline: {de: 'Sonnen- & Seilbahndorf an der Etsch · 16 Ideen', it: 'Paese del sole e della funivia · 16 idee', en: 'Sun & cable-car village on the Adige · 16 ideas'},
    worldUrl: 'demo/naturns-welt.json', siteUrl: 'demo/naturns-site.json', E: 653361, N: 5168209, g: 'burggrafenamt',
  },
  ahrntal: {
    id: 'ahrntal', icon: '⛏️', aliases: ['ahrntal', 'valle aurina', 'steinhaus', 'cadipietra', 'klausberg'],
    name: {de: 'Ahrntal (Steinhaus)', it: 'Valle Aurina (Cadipietra)', en: 'Ahrntal / Valle Aurina'},
    short: {de: 'Ahrntal', it: 'Valle Aurina', en: 'Ahrntal'},
    tagline: {de: 'Gletscher- & Seilbahntal an der Ahr · 15 Ideen', it: 'Valle dei ghiacciai e funivie · 15 idee', en: 'Glacier & gondola valley on the Ahr · 15 ideas'},
    worldUrl: 'demo/ahrntal-welt.json', siteUrl: 'demo/ahrntal-site.json', E: 726660, N: 5209035, g: 'pustertal',
  },
  latsch: {
    id: 'latsch', icon: '🍏', aliases: ['latsch', 'laces', 'st. martin im kofel'],
    name: {de: 'Latsch', it: 'Laces', en: 'Latsch / Laces'},
    short: {de: 'Latsch', it: 'Laces', en: 'Latsch'},
    tagline: {de: 'Bahn-, Seilbahn- & Apfel-Park im Vinschgau · 15 Ideen', it: 'Treno, funivia e meleti in Val Venosta · 15 idee', en: 'Rail, cable car & orchards in Vinschgau · 15 ideas'},
    worldUrl: 'demo/latsch-welt.json', siteUrl: 'demo/latsch-site.json', E: 642377, N: 5164322, g: 'vinschgau',
  },
  vahrn: {
    id: 'vahrn', icon: '🌰', aliases: ['vahrn', 'varna', 'neustift', 'novacella'],
    name: {de: 'Vahrn (Neustift)', it: 'Varna (Novacella)', en: 'Vahrn / Varna'},
    short: {de: 'Vahrn', it: 'Varna', en: 'Vahrn'},
    tagline: {de: 'Kastanien-, Kloster- & Wasserdorf · 15 Ideen', it: 'Paese dei castagni e dell’abbazia · 15 idee', en: 'Chestnut, abbey & stream village · 15 ideas'},
    worldUrl: 'demo/vahrn-welt.json', siteUrl: 'demo/vahrn-site.json', E: 701259, N: 5179686, g: 'eisacktal',
  },
  algund: {
    id: 'algund', icon: '🌺', aliases: ['algund', 'lagundo', 'vellau', 'forst'],
    name: {de: 'Algund', it: 'Lagundo', en: 'Algund / Lagundo'},
    short: {de: 'Algund', it: 'Lagundo', en: 'Algund'},
    tagline: {de: 'Kühles Gartendorf am Waal & Vellau-Lift · 15 Ideen', it: 'Paese giardino sulla roggia · 15 idee', en: 'Cool garden village by Waal & Vellau lift · 15 ideas'},
    worldUrl: 'demo/algund-welt.json', siteUrl: 'demo/algund-site.json', E: 662359, N: 5172074, g: 'burggrafenamt',
  },
  terlan: {
    id: 'terlan', icon: '🌱', aliases: ['terlan', 'terlano', 'neuhaus', 'maultasch'],
    name: {de: 'Terlan', it: 'Terlano', en: 'Terlan / Terlano'},
    short: {de: 'Terlan', it: 'Terlano', en: 'Terlan'},
    tagline: {de: 'Kühles Bahn-, Spargel- & Weindorf · 16 Ideen', it: 'Borgo fresco del treno, asparagi e vino · 16 idee', en: 'Cool rail, asparagus & wine village · 16 ideas'},
    worldUrl: 'demo/terlan-welt.json', siteUrl: 'demo/terlan-site.json', E: 672450, N: 5155316, g: 'ueberetsch_unterland',
  },
  ratschings: {
    id: 'ratschings', icon: '💦', aliases: ['ratschings', 'racines', 'stange', 'gilfenklamm', 'ridnaun'],
    name: {de: 'Ratschings (Stange)', it: 'Racines (Stanghe)', en: 'Ratschings / Racines'},
    short: {de: 'Ratschings', it: 'Racines', en: 'Ratschings'},
    tagline: {de: 'Marmor-Gilfenklamm & leiser Jaufenpass · 15 Ideen', it: 'Cascate di marmo e Passo Giovo silenzioso · 15 idee', en: 'Marble gorge & quiet Alpine pass · 15 ideas'},
    worldUrl: 'demo/ratschings-welt.json', siteUrl: 'demo/ratschings-site.json', E: 681041, N: 5194584, g: 'wipptal',
  },
  laas: {
    id: 'laas', icon: '🏛️', aliases: ['laas', 'lasa', 'marmor'],
    name: {de: 'Laas (Marmordorf)', it: 'Lasa (Marmo)', en: 'Laas / Lasa'},
    short: {de: 'Laas', it: 'Lasa', en: 'Laas'},
    tagline: {de: 'Weißes Marmordorf am grünen Etsch-Band · 15 Ideen', it: 'Paese del marmo bianco sull’Adige · 15 idee', en: 'White marble village on the Adige · 15 ideas'},
    worldUrl: 'demo/laas-welt.json', siteUrl: 'demo/laas-site.json', E: 630176, N: 5163965, g: 'vinschgau',
  },
  deutschnofen: {
    id: 'deutschnofen', icon: '⭐', aliases: ['deutschnofen', 'nova ponente', 'regglberg', 'weißenstein'],
    name: {de: 'Deutschnofen', it: 'Nova Ponente', en: 'Deutschnofen / Nova Ponente'},
    short: {de: 'Deutschnofen', it: 'Nova Ponente', en: 'Deutschnofen'},
    tagline: {de: 'Sonnen-, Wald- & Sternendorf am Regglberg · 15 Ideen', it: 'Paese del sole, bosco e stelle · 15 idee', en: 'Sun, forest & dark-sky plateau village · 15 ideas'},
    worldUrl: 'demo/deutschnofen-welt.json', siteUrl: 'demo/deutschnofen-site.json', E: 686379, N: 5142905, g: 'salten_schlern',
  },
  partschins: {
    id: 'partschins', icon: '🌊', aliases: ['partschins', 'parcines', 'texelbahn', 'wasserfall'],
    name: {de: 'Partschins', it: 'Parcines', en: 'Partschins / Parcines'},
    short: {de: 'Partschins', it: 'Parcines', en: 'Partschins'},
    tagline: {de: 'Wasserfall-, Erfinder- & Seilbahndorf · 16 Ideen', it: 'Paese cascata, inventori e funivia · 16 idee', en: 'Waterfall, inventor & Texelbahn village · 16 ideas'},
    worldUrl: 'demo/partschins-welt.json', siteUrl: 'demo/partschins-site.json', E: 658566, N: 5172120, g: 'burggrafenamt',
  },
  auer: {
    id: 'auer', icon: '🚲', aliases: ['auer', 'ora', 'fleimstal'],
    name: {de: 'Auer / Ora', it: 'Ora', en: 'Auer / Ora'},
    short: {de: 'Auer', it: 'Ora', en: 'Auer'},
    tagline: {de: 'Kühles Bahn- & Garten-Tor ins Fleimstal · 15 Ideen', it: 'Porta verde su ferro e bici · 15 idee', en: 'Cool rail & garden gateway · 15 ideas'},
    worldUrl: 'demo/auer-welt.json', siteUrl: 'demo/auer-site.json', E: 676872, N: 5135125, g: 'ueberetsch_unterland',
  },
  voels: {
    id: 'voels', icon: '⛰️', aliases: ['völs', 'voels', 'völs am schlern', 'fiè', 'fiè allo sciliar', 'völser weiher'],
    name: {de: 'Völs am Schlern', it: 'Fiè allo Sciliar', en: 'Völs / Fiè (Schlern)'},
    short: {de: 'Völs', it: 'Fiè', en: 'Völs'},
    tagline: {de: 'Stilles Naturpark- & Weiherdorf unterm Schlern · 15 Ideen', it: 'Paese tranquillo sotto lo Sciliar · 15 idee', en: 'Quiet lake & nature park village by Schlern · 15 ideas'},
    worldUrl: 'demo/voels-welt.json', siteUrl: 'demo/voels-site.json', E: 691977, N: 5154621, g: 'salten_schlern',
  },
  abtei: {
    id: 'abtei', icon: '🏔️', aliases: ['abtei', 'badia', 'pedraces', 'san linert', 'la crusc'],
    name: {de: 'Abtei (Badia)', it: 'Badia', en: 'Badia / Abtei'},
    short: {de: 'Badia', it: 'Badia', en: 'Badia'},
    tagline: {de: 'Ladinisches Dolomitendorf unter La Crusc · 15 Ideen', it: 'Paese ladino sotto La Crusc · 15 idee', en: 'Ladin Dolomite village below La Crusc · 15 ideas'},
    worldUrl: 'demo/abtei-welt.json', siteUrl: 'demo/abtei-site.json', E: 721569, N: 5165907, g: 'pustertal',
  },
  toblach: {
    id: 'toblach', icon: '🎻', aliases: ['toblach', 'dobbiaco', 'mahler', 'grand hotel'],
    name: {de: 'Toblach', it: 'Dobbiaco', en: 'Toblach / Dobbiaco'},
    short: {de: 'Toblach', it: 'Dobbiaco', en: 'Toblach'},
    tagline: {de: 'Kultur-, Musik- & Naturpark-Tor der Dolomiten · 15 Ideen', it: 'Porta musicale e naturale delle Dolomiti · 15 idee', en: 'Music, culture & Dolomites park gateway · 15 ideas'},
    worldUrl: 'demo/toblach-welt.json', siteUrl: 'demo/toblach-site.json', E: 746227, N: 5180820, g: 'pustertal',
  },
  tramin: {
    id: 'tramin', icon: '🍇', aliases: ['tramin', 'termeno', 'tramin an der weinstraße', 'termeno sulla strada del vino'],
    name: {de: 'Tramin', it: 'Termeno', en: 'Tramin / Termeno'},
    short: {de: 'Tramin', it: 'Termeno', en: 'Tramin'},
    tagline: {de: 'Kühles Gewürztraminer- & Gartendorf · 15 Ideen', it: 'Borgo fresco del Gewürztraminer · 15 idee', en: 'Cool Gewürztraminer & garden village · 15 ideas'},
    worldUrl: 'demo/tramin-welt.json', siteUrl: 'demo/tramin-site.json', E: 672551, N: 5134436, g: 'ueberetsch_unterland',
  },
  muehlbach: {
    id: 'muehlbach', icon: '⚡', aliases: ['mühlbach', 'muehlbach', 'rio di pusteria', 'meransen'],
    name: {de: 'Mühlbach', it: 'Rio di Pusteria', en: 'Mühlbach / Rio di Pusteria'},
    short: {de: 'Mühlbach', it: 'Rio di Pusteria', en: 'Mühlbach'},
    tagline: {de: 'Bahn-, Wasser- & Schul-Tor ins Pustertal · 15 Ideen', it: 'Porta su ferro e acqua della Pusteria · 15 idee', en: 'Rail, hydro & school gateway to Puster Valley · 15 ideas'},
    worldUrl: 'demo/muehlbach-welt.json', siteUrl: 'demo/muehlbach-site.json', E: 703513, N: 5185942, g: 'eisacktal',
  },
  olang: {
    id: 'olang', icon: '🚠', aliases: ['olang', 'valdaora', 'kronplatz', 'mitterolang'],
    name: {de: 'Olang', it: 'Valdaora', en: 'Olang / Valdaora'},
    short: {de: 'Olang', it: 'Valdaora', en: 'Olang'},
    tagline: {de: 'Familien-, Seilbahn- & Bahndorf am Kronplatz · 15 Ideen', it: 'Paese funivia e treno al Plan de Corones · 15 idee', en: 'Family, gondola & rail town by Kronplatz · 15 ideas'},
    worldUrl: 'demo/olang-welt.json', siteUrl: 'demo/olang-site.json', E: 731341, N: 5183093, g: 'pustertal',
  },
  branzoll: {
    id: 'branzoll', icon: '☀️', aliases: ['branzoll', 'bronzolo'],
    name: {de: 'Branzoll / Bronzolo', it: 'Bronzolo', en: 'Bronzolo / Branzoll'},
    short: {de: 'Branzoll', it: 'Bronzolo', en: 'Bronzolo'},
    tagline: {de: 'Solares Bahndorf & grünes Etschtal (IT) · 15 Ideen', it: 'Borgo solare e verde sull’Adige · 15 idee', en: 'Solar rail town on the Adige (IT) · 15 ideas'},
    worldUrl: 'demo/branzoll-welt.json', siteUrl: 'demo/branzoll-site.json', E: 678311, N: 5141621, g: 'ueberetsch_unterland',
  },
  wolkenstein: {
    id: 'wolkenstein', icon: '🏔️', aliases: ['wolkenstein', 'selva', 'selva di val gardena', 'sëlva', 'sella', 'ciampinoi'],
    name: {de: 'Wolkenstein (Sëlva)', it: 'Selva Val Gardena (Sëlva)', en: 'Selva / Sëlva (Val Gardena)'},
    short: {de: 'Sëlva', it: 'Selva', en: 'Sëlva'},
    tagline: {de: 'Autofreies Dolomiten-Herz unter Sella & Langkofel · 16 Ideen', it: 'Cuore dolomitico senza auto · 16 idee', en: 'Car-free Dolomite heart below Sella · 16 ideas'},
    worldUrl: 'demo/wolkenstein-welt.json', siteUrl: 'demo/wolkenstein-site.json', E: 711569, N: 5159437, g: 'salten_schlern',
  },
  franzensfeste: {
    id: 'franzensfeste', icon: '🏰', aliases: ['franzensfeste', 'fortezza', 'bbt', 'brennerbasistunnel'],
    name: {de: 'Franzensfeste / Fortezza', it: 'Fortezza', en: 'Fortezza / Franzensfeste'},
    short: {de: 'Fortezza', it: 'Fortezza', en: 'Fortezza'},
    tagline: {de: 'Grüne Bahn-Hauptstadt am Basistunnel (IT) · 15 Ideen', it: 'Capitale verde dei treni alpini · 15 idee', en: 'Green Alpine rail capital at BBT (IT) · 15 ideas'},
    worldUrl: 'demo/franzensfeste-welt.json', siteUrl: 'demo/franzensfeste-site.json', E: 699429, N: 5184758, g: 'wipptal',
  },
  st_lorenzen: {
    id: 'st_lorenzen', icon: '🏛️', aliases: ['st_lorenzen', 'st. lorenzen', 'san lorenzo', 'san lorenzo di sebato', 'san laurënz', 'sebatum'],
    name: {de: 'St. Lorenzen', it: 'San Lorenzo di Sebato', en: 'St. Lorenzen / Sebatum'},
    short: {de: 'St. Lorenzen', it: 'S. Lorenzo', en: 'St. Lorenzen'},
    tagline: {de: 'Römer-, Fluss- & Rad-Tor ins Gadertal · 15 Ideen', it: 'Porta romana, fluviale e ciclabile · 15 idee', en: 'Roman, river & bike gateway to Val Badia · 15 ideas'},
    worldUrl: 'demo/st_lorenzen-welt.json', siteUrl: 'demo/st_lorenzen-site.json', E: 721539, N: 5185169, g: 'pustertal',
  },
  natz_schabs: {
    id: 'natz_schabs', icon: '🍎', aliases: ['natz_schabs', 'natz-schabs', 'natz', 'schabs', 'naz-sciaves', 'naz', 'sciaves'],
    name: {de: 'Natz-Schabs', it: 'Naz-Sciaves', en: 'Natz-Schabs / Naz-Sciaves'},
    short: {de: 'Natz-Schabs', it: 'Naz-Sciaves', en: 'Natz-Schabs'},
    tagline: {de: 'Sonniges Apfelhochplateau & Biotope · 15 Ideen', it: 'Altopiano solare delle mele e biotopi · 15 idee', en: 'Sunny apple plateau & wetland biotopes · 15 ideas'},
    worldUrl: 'demo/natz_schabs-welt.json', siteUrl: 'demo/natz_schabs-site.json', E: 703543, N: 5183004, g: 'eisacktal',
  },
  enneberg: {
    id: 'enneberg', icon: '🚠', aliases: ['enneberg', 'marebbe', 'marèo', 'mareo', 'st. vigil', 'san vigilio', 'al plan'],
    name: {de: 'Enneberg / St. Vigil (Marèo)', it: 'Marebbe / San Vigilio', en: 'Marebbe / St. Vigil (Marèo)'},
    short: {de: 'Marèo', it: 'Marebbe', en: 'Marèo'},
    tagline: {de: 'Ladinisches Fanes-Sennes-Prags-Tor · 15 Ideen', it: 'Porta ladina di Fanes-Senes-Braies · 15 idee', en: 'Ladin Fanes-Sennes-Prags Dolomites gateway · 15 ideas'},
    worldUrl: 'demo/enneberg-welt.json', siteUrl: 'demo/enneberg-site.json', E: 724095, N: 5175778, g: 'pustertal',
  },
  jenesien: {
    id: 'jenesien', icon: '🐴', aliases: ['jenesien', 'san genesio', 'san genesio atesino', 'salten'],
    name: {de: 'Jenesien (Salten)', it: 'San Genesio Atesino', en: 'Jenesien / San Genesio'},
    short: {de: 'Jenesien', it: 'S. Genesio', en: 'Jenesien'},
    tagline: {de: 'Lärchenwiesen, Haflinger & Bozen-Seilbahn · 15 Ideen', it: 'Prati di larici e altopiano sopra Bolzano · 15 idee', en: 'Larch meadows & sunny plateau above Bolzano · 15 ideas'},
    worldUrl: 'demo/jenesien-welt.json', siteUrl: 'demo/jenesien-site.json', E: 678774, N: 5156137, g: 'salten_schlern',
  },
  schenna: {
    id: 'schenna', icon: '🌅', aliases: ['schenna', 'scena', 'taser'],
    name: {de: 'Schenna', it: 'Scena', en: 'Schenna / Scena'},
    short: {de: 'Schenna', it: 'Scena', en: 'Schenna'},
    tagline: {de: 'Sonnenterrasse, Waale & Taser-Seilbahn · 15 Ideen', it: 'Terrazza del sole, rogge e funivia Taser · 15 idee', en: 'Sunny terrace, Waalwege & Taser cable car · 15 ideas'},
    worldUrl: 'demo/schenna-welt.json', siteUrl: 'demo/schenna-site.json', E: 667243, N: 5173037, g: 'burggrafenamt',
  },
  tirol: {
    id: 'tirol', icon: '🦅', aliases: ['tirol', 'dorf tirol', 'tirolo', 'schloss tirol', 'hochmuth'],
    name: {de: 'Dorf Tirol', it: 'Tirolo', en: 'Dorf Tirol / Tirolo'},
    short: {de: 'Dorf Tirol', it: 'Tirolo', en: 'Dorf Tirol'},
    tagline: {de: 'Schloss Tirol, Hochmuth-Bahn & Texelgruppe · 15 Ideen', it: 'Castel Tirolo, funivia Alta Muta e parco · 15 idee', en: 'Tyrol Castle, Hochmuth cable car & park · 15 ideas'},
    worldUrl: 'demo/tirol-welt.json', siteUrl: 'demo/tirol-site.json', E: 664715, N: 5173092, g: 'burggrafenamt',
  },
  rasen_antholz: {
    id: 'rasen_antholz', icon: '🎿', aliases: ['rasen_antholz', 'rasen-antholz', 'rasen', 'antholz', 'rasun', 'anterselva', 'rasun-anterselva'],
    name: {de: 'Rasen-Antholz', it: 'Rasun-Anterselva', en: 'Rasen-Antholz / Anterselva'},
    short: {de: 'Antholz', it: 'Anterselva', en: 'Antholz'},
    tagline: {de: 'Biotop Rasner Möser & grünes Biathlontal · 15 Ideen', it: 'Biotopo Torbiera e valle green del biathlon · 15 idee', en: 'Peat-bog biotope & green biathlon valley · 15 ideas'},
    worldUrl: 'demo/rasen_antholz-welt.json', siteUrl: 'demo/rasen_antholz-site.json', E: 732729, N: 5185442, g: 'pustertal',
  },
  gsies: {
    id: 'gsies', icon: '🐄', aliases: ['gsies', 'gsiesertal', 'valle di casies', 'casies', 'st. martin in gsies'],
    name: {de: 'Gsies (St. Martin)', it: 'Valle di Casies', en: 'Gsies / Valle di Casies'},
    short: {de: 'Gsies', it: 'Casies', en: 'Gsies'},
    tagline: {de: 'Stilles Alm-, Holz- & Bauernhof-Tal · 15 Ideen', it: 'Valle tranquilla di malghe, legno e masi · 15 idee', en: 'Quiet Alpine meadow, timber & farm valley · 15 ideas'},
    worldUrl: 'demo/gsies-welt.json', siteUrl: 'demo/gsies-site.json', E: 746311, N: 5189338, g: 'pustertal',
  },
  welsberg_taisten: {
    id: 'welsberg_taisten', icon: '🚉', aliases: ['welsberg_taisten', 'welsberg-taisten', 'welsberg', 'taisten', 'monguelfo', 'tesido', 'monguelfo-tesido'],
    name: {de: 'Welsberg-Taisten', it: 'Monguelfo-Tesido', en: 'Welsberg-Taisten / Monguelfo'},
    short: {de: 'Welsberg', it: 'Monguelfo', en: 'Welsberg'},
    tagline: {de: 'Schloss, Pustertaler Bahn & Rienz-Park · 15 Ideen', it: 'Castello, ferrovia della Pusteria e Rienza · 15 idee', en: 'Castle, Puster Valley rail & Rienz park · 15 ideas'},
    worldUrl: 'demo/welsberg_taisten-welt.json', siteUrl: 'demo/welsberg_taisten-site.json', E: 737072, N: 5182830, g: 'pustertal',
  },
  prags: {
    id: 'prags', icon: '💎', aliases: ['prags', 'braies', 'pragser wildsee', 'lago di braies'],
    name: {de: 'Prags (Braies)', it: 'Braies', en: 'Prags / Braies'},
    short: {de: 'Prags', it: 'Braies', en: 'Prags'},
    tagline: {de: 'Autofreies Naturpark-Tal am Pragser Wildsee · 15 Ideen', it: 'Valle parco naturale senza auto a Braies · 15 idee', en: 'Car-free nature park valley by Lake Braies · 15 ideas'},
    worldUrl: 'demo/prags-welt.json', siteUrl: 'demo/prags-site.json', E: 739412, N: 5178856, g: 'pustertal',
  },
  prettau: {
    id: 'prettau', icon: '🧭', aliases: ['prettau', 'predoi', 'kasern', 'casere'],
    name: {de: 'Prettau (Nordspitze)', it: 'Predoi (Estremo Nord)', en: 'Prettau / Predoi (North Tip)'},
    short: {de: 'Prettau', it: 'Predoi', en: 'Prettau'},
    tagline: {de: 'Nördlichstes Dorf Italiens, Klimastollen & Ahr · 15 Ideen', it: 'Comune più a nord d’Italia, miniera e Aurino · 15 idee', en: 'Italy’s northernmost village, mine & Ahr · 15 ideas'},
    worldUrl: 'demo/prettau-welt.json', siteUrl: 'demo/prettau-site.json', E: 735939, N: 5214374, g: 'pustertal',
  },
  st_christina: {
    id: 'st_christina', icon: '⛷️', aliases: ['st_christina', 'st. christina', 'st. christina in gröden', 'st_christina_in_groeden', 'santa cristina', 'santa cristina valgardena', 'saslong'],
    name: {de: 'St. Christina (S. Cristina)', it: 'Santa Cristina Valgardena', en: 'St. Christina (Val Gardena)'},
    short: {de: 'S. Cristina', it: 'S. Cristina', en: 'S. Cristina'},
    tagline: {de: 'Ladinisches Saslong- & Langkofel-Dorf · 15 Ideen', it: 'Paese ladino sotto Sassolungo e Saslong · 15 idee', en: 'Ladin village below Langkofel & Saslong · 15 ideas'},
    worldUrl: 'demo/st_christina-welt.json', siteUrl: 'demo/st_christina-site.json', E: 708135, N: 5159750, g: 'salten_schlern',
  },
  st_martin_in_thurn: {
    id: 'st_martin_in_thurn', icon: '🏛️', aliases: ['st_martin_in_thurn', 'st. martin in thurn', 'san martino in badia', 'san martin de tor', 'pikolein', 'piculin'],
    name: {de: 'St. Martin i. T. (San Martin)', it: 'San Martino in Badia', en: 'San Martin de Tor / Badia'},
    short: {de: 'San Martin', it: 'S. Martino', en: 'San Martin'},
    tagline: {de: 'Museum Ladin, Peitlerkofel & Piculin-Bahn · 15 Ideen', it: 'Museum Ladin, Putia e cabinovia Piculin · 15 idee', en: 'Museum Ladin, Peitlerkofel & Piculin · 15 ideas'},
    worldUrl: 'demo/st_martin_in_thurn-welt.json', siteUrl: 'demo/st_martin_in_thurn-site.json', E: 721647, N: 5173906, g: 'pustertal',
  },
  schnals: {
    id: 'schnals', icon: '❄️', aliases: ['schnals', 'schnalstal', 'senales', 'karthaus', 'certosa', 'vernagt'],
    name: {de: 'Schnals (Karthaus)', it: 'Senales (Certosa)', en: 'Schnals / Senales'},
    short: {de: 'Schnals', it: 'Senales', en: 'Schnals'},
    tagline: {de: 'Stilles Kloster-, Ötzi- & Gletschertal · 15 Ideen', it: 'Valle silenziosa della Certosa e di Ötzi · 15 idee', en: 'Quiet Carthusian, Ötzi & glacier valley · 15 ideas'},
    worldUrl: 'demo/schnals-welt.json', siteUrl: 'demo/schnals-site.json', E: 646053, N: 5174104, g: 'vinschgau',
  },
  glurns: {
    id: 'glurns', icon: '🛡️', aliases: ['glurns', 'glorenza'],
    name: {de: 'Glurns', it: 'Glorenza', en: 'Glurns / Glorenza'},
    short: {de: 'Glurns', it: 'Glorenza', en: 'Glurns'},
    tagline: {de: 'Autofreie kleinste Stadt der Alpen · 16 Ideen', it: 'La più piccola città murata delle Alpi · 16 idee', en: 'Car-free tiniest walled city in the Alps · 16 ideas'},
    worldUrl: 'demo/glurns-welt.json', siteUrl: 'demo/glurns-site.json', E: 618858, N: 5169832, g: 'vinschgau',
  },
  taufers_im_muenstertal: {
    id: 'taufers_im_muenstertal', icon: '🇨🇭', aliases: ['taufers_im_muenstertal', 'taufers im münstertal', 'taufers i.m.', 'tubre', 'münstertal', 'val müstair'],
    name: {de: 'Taufers i. M. (Westtor)', it: 'Tubre (Val Monastero)', en: 'Taufers i. M. / Tubre (West)'},
    short: {de: 'Taufers i. M.', it: 'Tubre', en: 'Taufers i. M.'},
    tagline: {de: 'Grünes Westtor zur UNESCO Biosfera Val Müstair · 15 Ideen', it: 'Porta verde verso la Biosfera Val Müstair · 15 idee', en: 'Green western border to Swiss Val Müstair · 15 ideas'},
    worldUrl: 'demo/taufers_im_muenstertal-welt.json', siteUrl: 'demo/taufers_im_muenstertal-site.json', E: 612046, N: 5166825, g: 'vinschgau',
  },
  martell: {
    id: 'martell', icon: '🍓', aliases: ['martell', 'martelltal', 'martello'],
    name: {de: 'Martell (Erdbeertal)', it: 'Martello (Val Martello)', en: 'Martell / Martello'},
    short: {de: 'Martell', it: 'Martello', en: 'Martell'},
    tagline: {de: 'Nationalpark- & Bio-Erdbeertal an der Plima · 15 Ideen', it: 'Parco Nazionale e valle delle fragole · 15 idee', en: 'Stelvio Park & alpine strawberry valley · 15 ideas'},
    worldUrl: 'demo/martell-welt.json', siteUrl: 'demo/martell-site.json', E: 636648, N: 5158436, g: 'vinschgau',
  },
  tiers: {
    id: 'tiers', icon: '🥾', aliases: ['tiers', 'tiers am rosengarten', 'tires', 'tires al catinaccio', 'st. zyprian'],
    name: {de: 'Tiers am Rosengarten', it: 'Tires al Catinaccio', en: 'Tiers / Tires (Rosengarten)'},
    short: {de: 'Tiers', it: 'Tires', en: 'Tiers'},
    tagline: {de: 'Stilles Bergsteigerdorf unterm Rosengarten · 15 Ideen', it: 'Villaggio degli alpinisti sotto il Catinaccio · 15 idee', en: 'Quiet mountaineering village by Rosengarten · 15 ideas'},
    worldUrl: 'demo/tiers-welt.json', siteUrl: 'demo/tiers-site.json', E: 694051, N: 5149079, g: 'salten_schlern',
  },
  luesen: {
    id: 'luesen', icon: '🐝', aliases: ['lüsen', 'luesen', 'luson', 'lujon', 'lüsner alm'],
    name: {de: 'Lüsen', it: 'Luson', en: 'Lüsen / Luson'},
    short: {de: 'Lüsen', it: 'Luson', en: 'Lüsen'},
    tagline: {de: 'Stilles Naturbad-, Bienen- & Almtal · 15 Ideen', it: 'Valle tranquilla del laghetto e delle api · 15 idee', en: 'Quiet natural-lake, bee & alpine valley · 15 ideas'},
    worldUrl: 'demo/luesen-welt.json', siteUrl: 'demo/luesen-site.json', E: 710899, N: 5180693, g: 'eisacktal',
  },
  pfatten: {
    id: 'pfatten', icon: '🌳', aliases: ['pfatten', 'vadena', 'laimburg'],
    name: {de: 'Pfatten / Vadena', it: 'Vadena', en: 'Vadena / Pfatten'},
    short: {de: 'Vadena', it: 'Vadena', en: 'Vadena'},
    tagline: {de: 'Grünes Dorf am Montiggler Wald & Adige (IT) · 15 Ideen', it: 'Borgo verde tra Bosco di Monticolo e Adige · 15 idee', en: 'Green village by Monticolo Forest & Adige (IT) · 15 ideas'},
    worldUrl: 'demo/pfatten-welt.json', siteUrl: 'demo/pfatten-site.json', E: 677149, N: 5142629, g: 'ueberetsch_unterland',
  },
  karneid: {
    id: 'karneid', icon: '🔭', aliases: ['karneid', 'cornedo', "cornedo all'isarco", 'kardaun', 'steinegg', 'gummer'],
    name: {de: 'Karneid', it: 'Cornedo all’Isarco', en: 'Karneid / Cornedo'},
    short: {de: 'Karneid', it: 'Cornedo', en: 'Karneid'},
    tagline: {de: 'Schloss, Sternendorf & Wasserkraft Kardaun · 15 Ideen', it: 'Castello, stelle e idroelettrico · 15 idee', en: 'Castle, dark-sky & Kardaun hydro · 15 ideas'},
    worldUrl: 'demo/karneid-welt.json', siteUrl: 'demo/karneid-site.json', E: 684825, N: 5151313, g: 'salten_schlern',
  },
  moelten: {
    id: 'moelten', icon: '🦕', aliases: ['mölten', 'moelten', 'meltina', 'tschögglberg'],
    name: {de: 'Mölten', it: 'Meltina', en: 'Mölten / Meltina'},
    short: {de: 'Mölten', it: 'Meltina', en: 'Mölten'},
    tagline: {de: 'Lärchenwiesen, Fossilien & Tschögglberg · 15 Ideen', it: 'Prati di larici e museo fossili · 15 idee', en: 'Larch plateau & fossils museum · 15 ideas'},
    worldUrl: 'demo/moelten-welt.json', siteUrl: 'demo/moelten-site.json', E: 672842, N: 5161676, g: 'salten_schlern',
  },
  pfitsch: {
    id: 'pfitsch', icon: '🧊', aliases: ['pfitsch', 'pfitschtal', 'val di vizze', 'wiesen'],
    name: {de: 'Pfitsch (Wiesen)', it: 'Val di Vizze (Prati)', en: 'Pfitsch / Val di Vizze'},
    short: {de: 'Pfitsch', it: 'Val di Vizze', en: 'Pfitsch'},
    tagline: {de: 'Wildes Gletscher-, Bahn- & Wiesental · 15 Ideen', it: 'Valle dei ghiacciai, treno e prati · 15 idee', en: 'Glacier stream, rail & meadow valley · 15 ideas'},
    worldUrl: 'demo/pfitsch-welt.json', siteUrl: 'demo/pfitsch-site.json', E: 687337, N: 5196985, g: 'wipptal',
  },
  freienfeld: {
    id: 'freienfeld', icon: '🚆', aliases: ['freienfeld', 'campo di trens', 'trens', 'maria trens', 'stilfes'],
    name: {de: 'Freienfeld (Trens)', it: 'Campo di Trens', en: 'Freienfeld / Campo di Trens'},
    short: {de: 'Freienfeld', it: 'Campo di Trens', en: 'Freienfeld'},
    tagline: {de: 'Stilles Bahn-, Solar- & Wiesental am Eisack · 15 Ideen', it: 'Valle silenziosa del treno e solare · 15 idee', en: 'Quiet rail, solar & meadow valley · 15 ideas'},
    worldUrl: 'demo/freienfeld-welt.json', siteUrl: 'demo/freienfeld-site.json', E: 689402, N: 5194399, g: 'wipptal',
  },
  stilfs: {
    id: 'stilfs', icon: '🏔️', aliases: ['stilfs', 'stelvio', 'sulden', 'trafoi'],
    name: {de: 'Stilfs (Ortler)', it: 'Stelvio (Ortles)', en: 'Stilfs / Stelvio (Ortler)'},
    short: {de: 'Stilfs', it: 'Stelvio', en: 'Stilfs'},
    tagline: {de: 'Terrassendorf & leises E-Stilfserjoch unterm Ortler · 15 Ideen', it: 'Borgo terrazzato sotto l’Ortles · 15 idee', en: 'Terraced village below 3,905 m Ortler · 15 ideas'},
    worldUrl: 'demo/stilfs-welt.json', siteUrl: 'demo/stilfs-site.json', E: 618400, N: 5161660, g: 'vinschgau',
  },
  schluderns: {
    id: 'schluderns', icon: '🏰', aliases: ['schluderns', 'sluderno', 'churburg'],
    name: {de: 'Schluderns', it: 'Sluderno', en: 'Schluderns / Sluderno'},
    short: {de: 'Schluderns', it: 'Sluderno', en: 'Schluderns'},
    tagline: {de: 'Churburg, Vinschger Bahn & Biogas-Kreislauf · 15 Ideen', it: 'Castel Coira, treno e biogas · 15 idee', en: 'Churburg castle, rail & biogas loop · 15 ideas'},
    worldUrl: 'demo/schluderns-welt.json', siteUrl: 'demo/schluderns-site.json', E: 621238, N: 5169106, g: 'vinschgau',
  },
  kastelbell_tschars: {
    id: 'kastelbell_tschars', icon: '🏯', aliases: ['kastelbell_tschars', 'kastelbell-tschars', 'kastelbell', 'tschars', 'castelbello', 'ciardes', 'castelbello-ciardes'],
    name: {de: 'Kastelbell-Tschars', it: 'Castelbello-Ciardes', en: 'Kastelbell-Tschars'},
    short: {de: 'Kastelbell', it: 'Castelbello', en: 'Kastelbell'},
    tagline: {de: 'Schloss Kastelbell, Latschanderwaal & Bahn · 15 Ideen', it: 'Castello, roggia e ferrovia · 15 idee', en: 'Castle, Waalweg & Vinschgau rail · 15 ideas'},
    worldUrl: 'demo/kastelbell_tschars-welt.json', siteUrl: 'demo/kastelbell_tschars-site.json', E: 645578, N: 5165617, g: 'vinschgau',
  },
  wengen: {
    id: 'wengen', icon: '🥾', aliases: ['wengen', 'la val', 'la valle', 'armentara'],
    name: {de: 'Wengen (La Val)', it: 'La Valle (La Val)', en: 'La Val / Wengen'},
    short: {de: 'La Val', it: 'La Valle', en: 'La Val'},
    tagline: {de: 'Ladinisches Wanderdorf & Armentara-Wiesen · 15 Ideen', it: 'Paese escursionistico ladino · 15 idee', en: 'Ladin hiking village & Armentara meadows · 15 ideas'},
    worldUrl: 'demo/wengen-welt.json', siteUrl: 'demo/wengen-site.json', E: 723734, N: 5171283, g: 'pustertal',
  },
  niederdorf: {
    id: 'niederdorf', icon: '💧', aliases: ['niederdorf', 'villabassa'],
    name: {de: 'Niederdorf', it: 'Villabassa', en: 'Niederdorf / Villabassa'},
    short: {de: 'Niederdorf', it: 'Villabassa', en: 'Niederdorf'},
    tagline: {de: 'Kneipp-Kurpark, Bahn-Tor & junge Rienz · 15 Ideen', it: 'Parco Kneipp, treno e Rienza · 15 idee', en: 'Kneipp spa park, rail & Rienz · 15 ideas'},
    worldUrl: 'demo/niederdorf-welt.json', siteUrl: 'demo/niederdorf-site.json', E: 742107, N: 5180917, g: 'pustertal',
  },
  percha: {
    id: 'percha', icon: '🚠', aliases: ['percha', 'perca', 'ried'],
    name: {de: 'Percha', it: 'Perca', en: 'Percha / Perca'},
    short: {de: 'Percha', it: 'Perca', en: 'Percha'},
    tagline: {de: 'Europas Zug-zur-Gondel-Dorf & Erdpyramiden · 15 Ideen', it: 'Treno diretto alla cabinovia & piramidi · 15 idee', en: 'Train-to-gondola village & earth pyramids · 15 ideas'},
    worldUrl: 'demo/percha-welt.json', siteUrl: 'demo/percha-site.json', E: 727600, N: 5186626, g: 'pustertal',
  },
  gais: {
    id: 'gais', icon: '🏊', aliases: ['gais', 'uttenheim'],
    name: {de: 'Gais', it: 'Gais', en: 'Gais'},
    short: {de: 'Gais', it: 'Gais', en: 'Gais'},
    tagline: {de: 'Park Gais, wilde Ahr & 16 ha Solar-Gewerbe · 15 Ideen', it: 'Parco Gais, Aurino e 16 ha solari · 15 idee', en: 'Park Gais, wild Ahr & 16 ha solar roofs · 15 ideas'},
    worldUrl: 'demo/gais-welt.json', siteUrl: 'demo/gais-site.json', E: 724775, N: 5190842, g: 'pustertal',
  },
  pfalzen: {
    id: 'pfalzen', icon: '☀️', aliases: ['pfalzen', 'falzes', 'issing'],
    name: {de: 'Pfalzen', it: 'Falzes', en: 'Pfalzen / Falzes'},
    short: {de: 'Pfalzen', it: 'Falzes', en: 'Pfalzen'},
    tagline: {de: 'Sonnenplateau, 7,5 ha Solar & Bergwiesen · 15 Ideen', it: 'Altopiano del sole, 7,5 ha solari · 15 idee', en: 'Sun plateau, 7.5 ha solar & meadows · 15 ideas'},
    worldUrl: 'demo/pfalzen-welt.json', siteUrl: 'demo/pfalzen-site.json', E: 720020, N: 5188310, g: 'pustertal',
  },
  kiens: {
    id: 'kiens', icon: '⚡', aliases: ['kiens', 'chienes', 'ehrenburg', 'st. sigmund'],
    name: {de: 'Kiens (Ehrenburg)', it: 'Chienes (Casteldarne)', en: 'Kiens / Chienes'},
    short: {de: 'Kiens', it: 'Chienes', en: 'Kiens'},
    tagline: {de: 'Schloss & Bahnhof Ehrenburg, 18 ha Solar · 15 Ideen', it: 'Casteldarne, treno e 18 ha solari · 15 idee', en: 'Ehrenburg castle, rail & 18 ha solar · 15 ideas'},
    worldUrl: 'demo/kiens-welt.json', siteUrl: 'demo/kiens-site.json', E: 716665, N: 5187814, g: 'pustertal',
  },
  vintl: {
    id: 'vintl', icon: '🥬', aliases: ['vintl', 'vandoies', 'niedervintl', 'pfunders', 'weitental'],
    name: {de: 'Vintl', it: 'Vandoies', en: 'Vintl / Vandoies'},
    short: {de: 'Vintl', it: 'Vandoies', en: 'Vintl'},
    tagline: {de: 'Bahnhof im Dorf, 10 ha Bio-Gewächshäuser & Rienz · 15 Ideen', it: 'Stazione in centro, serre bio e Rienza · 15 idee', en: 'Village rail, 10 ha greenhouses & Rienz · 15 ideas'},
    worldUrl: 'demo/vintl-welt.json', siteUrl: 'demo/vintl-site.json', E: 707556, N: 5188221, g: 'pustertal',
  },
  terenten: {
    id: 'terenten', icon: '🌻', aliases: ['terenten', 'terento', 'sonnendorf'],
    name: {de: 'Terenten', it: 'Terento', en: 'Terenten / Terento'},
    short: {de: 'Terenten', it: 'Terento', en: 'Terenten'},
    tagline: {de: 'Sonnendorf der Mühlen, Erdpyramiden & Solar · 15 Ideen', it: 'Paese del sole, mulini e piramidi · 15 idee', en: 'Sun village of mills, pyramids & solar · 15 ideas'},
    worldUrl: 'demo/terenten-welt.json', siteUrl: 'demo/terenten-site.json', E: 711716, N: 5189882, g: 'pustertal',
  },
  muehlwald: {
    id: 'muehlwald', icon: '🌊', aliases: ['mühlwald', 'muehlwald', 'selva dei molini', 'lappach'],
    name: {de: 'Mühlwald', it: 'Selva dei Molini', en: 'Mühlwald / Selva dei Molini'},
    short: {de: 'Mühlwald', it: 'Selva d. Molini', en: 'Mühlwald'},
    tagline: {de: 'Kraft des Wassers & 853 ha Zillertaler Wald · 15 Ideen', it: 'Forza dell’acqua e 853 ha di bosco · 15 idee', en: 'Power of water & 853 ha Alpine forest · 15 ideas'},
    worldUrl: 'demo/muehlwald-welt.json', siteUrl: 'demo/muehlwald-site.json', E: 717616, N: 5196985, g: 'pustertal',
  },
  waidbruck: {
    id: 'waidbruck', icon: '🚉', aliases: ['waidbruck', 'ponte gardena', 'pruca', 'trostburg'],
    name: {de: 'Waidbruck', it: 'Ponte Gardena', en: 'Waidbruck / Ponte Gardena'},
    short: {de: 'Waidbruck', it: 'Ponte Gardena', en: 'Waidbruck'},
    tagline: {de: 'Trostburg, Dolomiten-Bahnhof & A22-Solar-Dach · 15 Ideen', it: 'Trostburg, stazione Dolomiti e A22 solare · 15 idee', en: 'Trostburg, Dolomites rail hub & solar A22 · 15 ideas'},
    worldUrl: 'demo/waidbruck-welt.json', siteUrl: 'demo/waidbruck-site.json', E: 693924, N: 5163636, g: 'eisacktal',
  },
  villanders: {
    id: 'villanders', icon: '🍷', aliases: ['villanders', 'villandro', 'olaneres', 'villanderer alm'],
    name: {de: 'Villanders', it: 'Villandro', en: 'Villanders / Villandro'},
    short: {de: 'Villanders', it: 'Villandro', en: 'Villanders'},
    tagline: {de: 'Archeoparc, Villanderer Alm & Bio-Weißwein · 15 Ideen', it: 'Archeoparc, Alpe di Villandro e vino · 15 idee', en: 'Archeoparc, Villanders Alp & white wine · 15 ideas'},
    worldUrl: 'demo/villanders-welt.json', siteUrl: 'demo/villanders-site.json', E: 694428, N: 5167509, g: 'eisacktal',
  },
  feldthurns: {
    id: 'feldthurns', icon: '🌰', aliases: ['feldthurns', 'velturno', 'schloss velthurns'],
    name: {de: 'Feldthurns', it: 'Velturno', en: 'Feldthurns / Velturno'},
    short: {de: 'Feldthurns', it: 'Velturno', en: 'Feldthurns'},
    tagline: {de: 'Kastaniendorf, Schloss Velthurns & Keschtnweg · 15 Ideen', it: 'Paese delle castagne e Castel Velturno · 15 idee', en: 'Chestnut village & Velthurns Castle · 15 ideas'},
    worldUrl: 'demo/feldthurns-welt.json', siteUrl: 'demo/feldthurns-site.json', E: 698762, N: 5171626, g: 'eisacktal',
  },
  lajen: {
    id: 'lajen', icon: '🎻', aliases: ['lajen', 'laion', 'vogelweide'],
    name: {de: 'Lajen', it: 'Laion', en: 'Lajen / Laion'},
    short: {de: 'Lajen', it: 'Laion', en: 'Lajen'},
    tagline: {de: 'Sonnenbalkon & Walther-von-der-Vogelweide-Dorf · 15 Ideen', it: 'Balcone del sole all’ingresso Gardena · 15 idee', en: 'Sun balcony & poet village by Val Gardena · 15 ideas'},
    worldUrl: 'demo/lajen-welt.json', siteUrl: 'demo/lajen-site.json', E: 696363, N: 5164935, g: 'eisacktal',
  },
  hafling: {
    id: 'hafling', icon: '🐴', aliases: ['hafling', 'avelengo', 'falzeben', 'meran 2000'],
    name: {de: 'Hafling', it: 'Avelengo', en: 'Hafling / Avelengo'},
    short: {de: 'Hafling', it: 'Avelengo', en: 'Hafling'},
    tagline: {de: 'Haflinger-Weiden, St. Kathrein & Meran 2000 · 15 Ideen', it: 'Cavalli Haflinger, S. Caterina e Merano 2000 · 15 idee', en: 'Haflinger meadows & sunny plateau · 15 ideas'},
    worldUrl: 'demo/hafling-welt.json', siteUrl: 'demo/hafling-site.json', E: 670233, N: 5167985, g: 'burggrafenamt',
  },
  st_martin_in_passeier: {
    id: 'st_martin_in_passeier', icon: '🎨', aliases: ['st_martin_in_passeier', 'st. martin in passeier', 'san martino in passiria', 'st. martin i. p.'],
    name: {de: 'St. Martin i. P.', it: 'San Martino in Passiria', en: 'St. Martin (Passeier)'},
    short: {de: 'St. Martin i. P.', it: 'S. Martino i. P.', en: 'St. Martin i. P.'},
    tagline: {de: 'Malerweg, wilde Passer & Rad-Express nach Meran · 15 Ideen', it: 'Borgo degli artisti sul Passirio · 15 idee', en: 'Painters’ trail, wild Passer & bike express · 15 ideas'},
    worldUrl: 'demo/st_martin_in_passeier-welt.json', siteUrl: 'demo/st_martin_in_passeier-site.json', E: 669972, N: 5183562, g: 'burggrafenamt',
  },
  moos_in_passeier: {
    id: 'moos_in_passeier', icon: '💦', aliases: ['moos_in_passeier', 'moos in passeier', 'moso in passiria', 'pfelders', 'timmelsjoch'],
    name: {de: 'Moos in Passeier', it: 'Moso in Passiria', en: 'Moos / Moso (Passeier)'},
    short: {de: 'Moos i. P.', it: 'Moso i. P.', en: 'Moos i. P.'},
    tagline: {de: 'Bunker Mooseum, Stieber Wasserfall & E-Timmelsjoch · 15 Ideen', it: 'Bunker Mooseum, cascate e Passo Rombo · 15 idee', en: 'Bunker Mooseum, waterfalls & E-Timmelsjoch · 15 ideas'},
    worldUrl: 'demo/moos_in_passeier-welt.json', siteUrl: 'demo/moos_in_passeier-site.json', E: 665284, N: 5188757, g: 'burggrafenamt',
  },
  barbian: {
    id: 'barbian', icon: '⛪', aliases: ['barbian', 'barbiano', 'perbian', 'dreikirchen'],
    name: {de: 'Barbian', it: 'Barbiano', en: 'Barbian / Barbiano'},
    short: {de: 'Barbian', it: 'Barbiano', en: 'Barbian'},
    tagline: {de: 'Schiefer Kirchturm, Wasserfälle, Dreikirchen & Kastanien · 15 Ideen', it: 'Campanile pendente, cascate e castagni · 15 idee', en: 'Leaning spire, waterfalls & chestnuts · 15 ideas'},
    worldUrl: 'demo/barbian-welt.json', siteUrl: 'demo/barbian-site.json', E: 692994, N: 5164198, g: 'eisacktal',
  },
  rodeneck: {
    id: 'rodeneck', icon: '🏰', aliases: ['rodeneck', 'rodengo', 'schloss rodeneck', 'rodenecker alm'],
    name: {de: 'Rodeneck', it: 'Rodengo', en: 'Rodeneck / Rodengo'},
    short: {de: 'Rodeneck', it: 'Rodengo', en: 'Rodeneck'},
    tagline: {de: 'Schloss Rodeneck, wilde Rienz-Schlucht & Hochalm · 15 Ideen', it: 'Castel Rodengo, gola della Rienza e alpe · 15 idee', en: 'Rodeneck Castle, Rienz gorge & high alp · 15 ideas'},
    worldUrl: 'demo/rodeneck-welt.json', siteUrl: 'demo/rodeneck-site.json', E: 705397, N: 5183946, g: 'eisacktal',
  },
  kurtatsch: {
    id: 'kurtatsch', icon: '🍇', aliases: ['kurtatsch', 'kurtatsch_an_der_weinstrasse', 'kurtatsch an der weinstraße', 'cortaccia', 'cortaccia sulla strada del vino', 'fennberg'],
    name: {de: 'Kurtatsch a. d. W.', it: 'Cortaccia s. S. d. V.', en: 'Kurtatsch / Cortaccia'},
    short: {de: 'Kurtatsch', it: 'Cortaccia', en: 'Kurtatsch'},
    tagline: {de: 'Sonnen-Weindorf, Bio-Reben & kühle Weinstraße · 15 Ideen', it: 'Borgo del vino solare e strada fresca · 15 idee', en: 'Sunny wine village & cool Wine Road · 15 ideas'},
    worldUrl: 'demo/kurtatsch-welt.json', siteUrl: 'demo/kurtatsch-site.json', E: 671194, N: 5131280, g: 'ueberetsch_unterland',
  },
  montan: {
    id: 'montan', icon: '🏛️', aliases: ['montan', 'montan_an_der_weinstrasse', 'montan an der weinstraße', 'montagna', 'montagna sulla strada del vino', 'castelfeder', 'gleno'],
    name: {de: 'Montan a. d. W.', it: 'Montagna s. S. d. V.', en: 'Montan / Montagna'},
    short: {de: 'Montan', it: 'Montagna', en: 'Montan'},
    tagline: {de: 'Schloss Enn, Castelfeder & Fleimstaler Rad-Allee · 15 Ideen', it: 'Castel Enna, Castelfeder e ciclabile · 15 idee', en: 'Enn Castle, Castelfeder & bike trail · 15 ideas'},
    worldUrl: 'demo/montan-welt.json', siteUrl: 'demo/montan-site.json', E: 677384, N: 5133388, g: 'ueberetsch_unterland',
  },
  margreid: {
    id: 'margreid', icon: '🍷', aliases: ['margreid', 'margreid_an_der_weinstrasse', 'margreid an der weinstraße', 'magrè', 'magre', 'magrè sulla strada del vino'],
    name: {de: 'Margreid a. d. W.', it: 'Magrè s. S. d. V.', en: 'Margreid / Magrè'},
    short: {de: 'Margreid', it: 'Magrè', en: 'Margreid'},
    tagline: {de: 'Ur-Rebe von 1601, kühle Gassen & Bahn-Tor Unterland · 15 Ideen', it: 'Vite storica del 1601, vicoli freschi e treno · 15 idee', en: '1601 historic vine, cool alleys & rail · 15 ideas'},
    worldUrl: 'demo/margreid-welt.json', siteUrl: 'demo/margreid-site.json', E: 670224, N: 5128352, g: 'ueberetsch_unterland',
  },
  truden: {
    id: 'truden', icon: '🌲', aliases: ['truden', 'truden_im_naturpark', 'truden im naturpark', 'trodena', 'trodena nel parco naturale', 'trudner horn'],
    name: {de: 'Truden im Naturpark', it: 'Trodena nel Parco Nat.', en: 'Truden / Trodena'},
    short: {de: 'Truden', it: 'Trodena', en: 'Truden'},
    tagline: {de: 'Naturpark Trudner Horn, 922 ha Wald & Mühlen · 15 Ideen', it: 'Parco Monte Corno, 922 ha bosco e mulini · 15 idee', en: 'Trudner Horn Park, 922 ha forest & mills · 15 ideas'},
    worldUrl: 'demo/truden-welt.json', siteUrl: 'demo/truden-site.json', E: 680890, N: 5132524, g: 'ueberetsch_unterland',
  },
  andrian: {
    id: 'andrian', icon: '🍎', aliases: ['andrian', 'andriano', 'festenstein'],
    name: {de: 'Andrian', it: 'Andriano', en: 'Andrian / Andriano'},
    short: {de: 'Andrian', it: 'Andriano', en: 'Andrian'},
    tagline: {de: 'Erste Kellerei, Etsch-Auen & kühle Obstgärten · 15 Ideen', it: 'Prima cantina, golene Adige e frutteti · 15 idee', en: 'Historic winery, Adige wetlands & orchards · 15 ideas'},
    worldUrl: 'demo/andrian-welt.json', siteUrl: 'demo/andrian-site.json', E: 671160, N: 5153980, g: 'ueberetsch_unterland',
  },
  kurtinig: {
    id: 'kurtinig', icon: '🌊', aliases: ['kurtinig', 'kurtinig_an_der_weinstrasse', 'kurtinig an der weinstraße', 'cortina', 'cortina sulla strada del vino'],
    name: {de: 'Kurtinig a. d. W.', it: 'Cortina s. S. d. V.', en: 'Kurtinig / Cortina'},
    short: {de: 'Kurtinig', it: 'Cortina', en: 'Kurtinig'},
    tagline: {de: 'Schwamm- & Flussdorf am tiefsten Punkt Südtirols · 15 Ideen', it: 'Borgo spugna sull’Adige a 211 m · 15 idee', en: 'Sponge & river village at 211 m · 15 ideas'},
    worldUrl: 'demo/kurtinig-welt.json', siteUrl: 'demo/kurtinig-site.json', E: 671271, N: 5126304, g: 'ueberetsch_unterland',
  },
  altrei: {
    id: 'altrei', icon: '☕', aliases: ['altrei', 'anterivo', 'altreier kaffee'],
    name: {de: 'Altrei', it: 'Anterivo', en: 'Altrei / Anterivo'},
    short: {de: 'Altrei', it: 'Anterivo', en: 'Altrei'},
    tagline: {de: 'Altreier Lupinen-Kaffee, Naturpark & 802 ha Wald · 15 Ideen', it: 'Caffè di lupino, parco e 802 ha di bosco · 15 idee', en: 'Lupin coffee, nature park & 802 ha forest · 15 ideas'},
    worldUrl: 'demo/altrei-welt.json', siteUrl: 'demo/altrei-site.json', E: 682341, N: 5127625, g: 'ueberetsch_unterland',
  },
  marling: {
    id: 'marling', icon: '💧', aliases: ['marling', 'marlengo', 'marlinger waalweg'],
    name: {de: 'Marling', it: 'Marlengo', en: 'Marling / Marlengo'},
    short: {de: 'Marling', it: 'Marlengo', en: 'Marling'},
    tagline: {de: 'Marlinger Waalweg, Bahn-Tor & kühle Obstterrassen · 15 Ideen', it: 'Sentiero della roggia, treno e terrazze · 15 idee', en: 'Waalweg water trail, rail & green terraces · 15 ideas'},
    worldUrl: 'demo/marling-welt.json', siteUrl: 'demo/marling-site.json', E: 663776, N: 5169122, g: 'burggrafenamt',
  },
  tisens: {
    id: 'tisens', icon: '🌰', aliases: ['tisens', 'tesimo', 'prissian', 'fahlburg'],
    name: {de: 'Tisens', it: 'Tesimo', en: 'Tisens / Tesimo'},
    short: {de: 'Tisens', it: 'Tesimo', en: 'Tisens'},
    tagline: {de: 'Kastanien-, Filzkunst- & Burgendörfer am Mittelgebirge · 15 Ideen', it: 'Castagne, feltro e castelli sull’altopiano · 15 idee', en: 'Chestnuts, felt craft & castle plateau · 15 ideas'},
    worldUrl: 'demo/tisens-welt.json', siteUrl: 'demo/tisens-site.json', E: 666272, N: 5158990, g: 'burggrafenamt',
  },
  nals: {
    id: 'nals', icon: '🌹', aliases: ['nals', 'nalles', 'schwanburg', 'sirmian'],
    name: {de: 'Nals', it: 'Nalles', en: 'Nals / Nalles'},
    short: {de: 'Nals', it: 'Nalles', en: 'Nals'},
    tagline: {de: 'Rosendorf, Schwanburg, Bahn & Etschtal-Radweg · 15 Ideen', it: 'Paese delle rose, Schwanburg e ferrovia · 15 idee', en: 'Rose village, Schwanburg & Adige rail · 15 ideas'},
    worldUrl: 'demo/nals-welt.json', siteUrl: 'demo/nals-site.json', E: 669028, N: 5156797, g: 'burggrafenamt',
  },
  burgstall: {
    id: 'burgstall', icon: '🚠', aliases: ['burgstall', 'postal'],
    name: {de: 'Burgstall', it: 'Postal', en: 'Burgstall / Postal'},
    short: {de: 'Burgstall', it: 'Postal', en: 'Burgstall'},
    tagline: {de: 'Bahnhof Lana-Burgstall & Seilbahn Vöran perfekt vernetzt · 15 Ideen', it: 'Stazione Lana-Postal e funivia Verano · 15 idee', en: 'Rail & Vöran cable car mobility hub · 15 ideas'},
    worldUrl: 'demo/burgstall-welt.json', siteUrl: 'demo/burgstall-site.json', E: 667963, N: 5163894, g: 'burggrafenamt',
  },
  gargazon: {
    id: 'gargazon', icon: '🏊', aliases: ['gargazon', 'gargazzone', 'naturbad gargazon'],
    name: {de: 'Gargazon', it: 'Gargazzone', en: 'Gargazon / Gargazzone'},
    short: {de: 'Gargazon', it: 'Gargazzone', en: 'Gargazon'},
    tagline: {de: 'Naturbad Gargazon, Bahnhof, Orchideen & Etsch-Auen · 15 Ideen', it: 'Piscina naturale, stazione e orchidee · 15 idee', en: 'Natural pool, rail, orchids & Adige wetlands · 15 ideas'},
    worldUrl: 'demo/gargazon-welt.json', siteUrl: 'demo/gargazon-site.json', E: 668754, N: 5161381, g: 'burggrafenamt',
  },
  tscherms: {
    id: 'tscherms', icon: '🏰', aliases: ['tscherms', 'cermes', 'lebenberg', 'schloss lebenberg'],
    name: {de: 'Tscherms', it: 'Cermes', en: 'Tscherms / Cermes'},
    short: {de: 'Tscherms', it: 'Cermes', en: 'Tscherms'},
    tagline: {de: 'Schloss Lebenberg, Kränzel-Gärten & Vigiljoch-Seilbahn · 15 Ideen', it: 'Castel Monteleone, giardini e funivia · 15 idee', en: 'Lebenberg Castle, gardens & Vigiljoch lift · 15 ideas'},
    worldUrl: 'demo/tscherms-welt.json', siteUrl: 'demo/tscherms-site.json', E: 664301, N: 5166800, g: 'burggrafenamt',
  },
  st_pankraz: {
    id: 'st_pankraz', icon: '🪵', aliases: ['st_pankraz', 'sankt_pankraz', 'sankt pankraz', 'st. pankraz', 'san pancrazio'],
    name: {de: 'St. Pankraz', it: 'San Pancrazio', en: 'St. Pankraz / San Pancrazio'},
    short: {de: 'St. Pankraz', it: 'S. Pancrazio', en: 'St. Pankraz'},
    tagline: {de: 'Holz-, Wasser- & Eschenloch-Tor ins Ultental · 15 Ideen', it: 'Porta di legno e acqua della Val d’Ultimo · 15 idee', en: 'Timber, hydro & gorge gateway to Ulten · 15 ideas'},
    worldUrl: 'demo/st_pankraz-welt.json', siteUrl: 'demo/st_pankraz-site.json', E: 659834, N: 5161331, g: 'burggrafenamt',
  },
  riffian: {
    id: 'riffian', icon: '🌊', aliases: ['riffian', 'rifiano'],
    name: {de: 'Riffian', it: 'Rifiano', en: 'Riffian / Rifiano'},
    short: {de: 'Riffian', it: 'Rifiano', en: 'Riffian'},
    tagline: {de: 'Maiser Waal, wilde Passer, Taser-Seilbahn & Kirchweg · 15 Ideen', it: 'Roggia di Maia, Passirio e funivia · 15 idee', en: 'Maiser Waal, wild Passer & Taser lift · 15 ideas'},
    worldUrl: 'demo/riffian-welt.json', siteUrl: 'demo/riffian-site.json', E: 666758, N: 5174543, g: 'burggrafenamt',
  },
  voeran: {
    id: 'voeran', icon: '🎬', aliases: ['voeran', 'vöran', 'verano', 'knottnkino'],
    name: {de: 'Vöran', it: 'Verano', en: 'Vöran / Verano'},
    short: {de: 'Vöran', it: 'Verano', en: 'Vöran'},
    tagline: {de: 'Seilbahn Vöran, Knottnkino & 809 ha Lärchenwald · 15 Ideen', it: 'Funivia Verano, Knottnkino e 809 ha bosco · 15 idee', en: 'Vöran cable car, Knottnkino & larch forest · 15 ideas'},
    worldUrl: 'demo/voeran-welt.json', siteUrl: 'demo/voeran-site.json', E: 670493, N: 5163719, g: 'burggrafenamt',
  },
  st_felix: {
    id: 'st_felix', icon: '🌲', aliases: ['st_felix', 'unsere_liebe_frau_im_walde_st_felix', 'unsere liebe frau im walde', 'unsere liebe frau im walde-st. felix', 'st. felix', 'senale-san felice', 'senale', 'san felice', 'deutschnonsberg'],
    name: {de: 'U. L. Frau i. W.-St. Felix', it: 'Senale-San Felice', en: 'St. Felix / Senale'},
    short: {de: 'St. Felix', it: 'San Felice', en: 'St. Felix'},
    tagline: {de: 'Deutschnonsberg, 855 ha Wald, Föhrenhain-Solar & Weiher · 15 Ideen', it: 'Alta Val di Non, 855 ha bosco e solare · 15 idee', en: 'Deutschnonsberg, 855 ha forest & solar · 15 ideas'},
    worldUrl: 'demo/st_felix-welt.json', siteUrl: 'demo/st_felix-site.json', E: 663476, N: 5150953, g: 'burggrafenamt',
  },
  plaus: {
    id: 'plaus', icon: '🎨', aliases: ['plaus', 'totentanz'],
    name: {de: 'Plaus', it: 'Plaus', en: 'Plaus'},
    short: {de: 'Plaus', it: 'Plaus', en: 'Plaus'},
    tagline: {de: 'Plauser Totentanz, E-Bahnhof, Etschradweg & 7,6 ha Solar · 15 Ideen', it: 'Danza Macabra, stazione e 7,6 ha solari · 15 idee', en: 'Totentanz art, rail station & 7.6 ha solar · 15 ideas'},
    worldUrl: 'demo/plaus-welt.json', siteUrl: 'demo/plaus-site.json', E: 656196, N: 5169026, g: 'burggrafenamt',
  },
  kuens: {
    id: 'kuens', icon: '🚜', aliases: ['kuens', 'caines', 'ungerichthof'],
    name: {de: 'Kuens', it: 'Caines', en: 'Kuens / Caines'},
    short: {de: 'Kuens', it: 'Caines', en: 'Kuens'},
    tagline: {de: 'E-Traktoren-Werkstatt, Spronserbach & Naturpark Texel · 15 Ideen', it: 'Officina e-trattori, Rio Sopranes e parco · 15 idee', en: 'E-tractor makerspace, Spronserbach & park · 15 ideas'},
    worldUrl: 'demo/kuens-welt.json', siteUrl: 'demo/kuens-site.json', E: 665857, N: 5174055, g: 'burggrafenamt',
  },
  laurein: {
    id: 'laurein', icon: '🌳', aliases: ['laurein', 'lauregno', 'lauréin'],
    name: {de: 'Laurein', it: 'Lauregno', en: 'Laurein / Lauregno'},
    short: {de: 'Laurein', it: 'Lauregno', en: 'Laurein'},
    tagline: {de: '957 ha Wald, Eichenhain Buchern & Schul-Herz Nonsberg · 15 Ideen', it: '957 ha di bosco, querceto e scuola · 15 idee', en: '957 ha forest, oak grove & mountain school · 15 ideas'},
    worldUrl: 'demo/laurein-welt.json', siteUrl: 'demo/laurein-site.json', E: 658353, N: 5146604, g: 'burggrafenamt',
  },
  proveis: {
    id: 'proveis', icon: '🧵', aliases: ['proveis', 'proves', 'proés'],
    name: {de: 'Proveis', it: 'Proves', en: 'Proveis / Proves'},
    short: {de: 'Proveis', it: 'Proves', en: 'Proveis'},
    tagline: {de: 'Klöppelkunst, 807 ha Bergwald & Hochdorf auf 1.410 m · 15 Ideen', it: 'Merletto a tombolo, 807 ha bosco a 1.410 m · 15 idee', en: 'Bobbin lace, 807 ha forest at 1,410 m · 15 ideas'},
    worldUrl: 'demo/proveis-welt.json', siteUrl: 'demo/proveis-site.json', E: 655248, N: 5149082, g: 'burggrafenamt',
  },
};

export function demoFor(key) {
  if (!key) return null;
  const k = String(key).trim().toLowerCase();
  const list = Object.values(DEMOS);
  return list.find(d => d.id === k) || list.find(d => d.aliases.includes(k)) || null;
}

const muniPromise = {};
/** The municipalities of a land, each with its `region` and, if there is one, its example world. */
export function loadGemeinden(region = 'suedtirol') {
  if (!muniPromise[region]) {
    muniPromise[region] = fetch(REGIONS[region].towns).then(r => r.json()).then(list => {
      for (const m of list) {
        m.region = region;
        let best = null, bd = 960;
        for (const x of Object.values(DEMOS)) {
          if ((DISTRICTS[x.g].r || 'suedtirol') !== region) continue;
          if (x.id === m.id || x.aliases.includes(m.id)) { best = x; break; }
          if (region === 'tirol') continue; // the ids are the same there, and Breitenwang is not Reutte
          const d = Math.hypot(x.E - m.E, x.N - m.N);
          if (d < bd) { bd = d; best = x; }
        }
        if (best) m.demo = best.id;
      }
      return list;
    });
    muniPromise[region].catch(() => { delete muniPromise[region]; });
  }
  return muniPromise[region];
}
export const loadAllGemeinden = () => Promise.all(Object.keys(REGIONS).map(r => loadGemeinden(r).catch(() => []))).then(l => l.flat());

export function townLabel(m, lang = 'de') {
  if (!m) return '';
  if (lang === 'it') return m.it || m.de;
  if (lang === 'en') return m.de !== m.it ? `${m.de} / ${m.it}` : m.de;
  return m.lld && /^(St\. Ulrich|St\. Christina|Wolkenstein|Corvara|Abtei|Enneberg|St\. Martin in Thurn|Wengen)/.test(m.de)
    ? `${m.de} (${m.lld})` : m.de;
}

export function compassDir(dx, dz) {
  const dirs = ['N', 'NO', 'O', 'SO', 'S', 'SW', 'W', 'NW'];
  const ang = (Math.atan2(dx, -dz) * 180 / Math.PI + 360) % 360;
  return dirs[Math.round(ang / 45) % 8];
}

export async function nearbyTowns(E, N, count = 6) {
  const list = await loadAllGemeinden();
  return list
    .map(m => ({m, d: Math.hypot(m.E - E, m.N - N), dx: m.E - E, dz: N - m.N}))
    .filter(x => x.d > 2200)
    .sort((a, b) => a.d - b.d)
    .slice(0, count);
}

// Build a clean live-exploration bundle for any coordinate in the two lands (Today real 3D mode)
export function exploreBundle({name, school = '', E, N, lang = 'de'}) {
  const land = regionAt(E, N), label = name || land.name[lang] || land.name.de, credit = (land.credit[lang] || land.credit.de).split(' – ')[0];
  const sub = {
    de: `Echter Ort heute (OpenStreetMap & ${credit}) – bereit für eure Ideen für 2050`,
    it: `Luogo reale oggi (OpenStreetMap e ${credit}) – pronto per le vostre idee 2050`,
    en: `Real place today (OpenStreetMap & ${credit}) – ready for your 2050 ideas`,
  }[lang];
  return {
    lang,
    exploreOnly: true,
    place: {name: label, school, region: land.prompt, E: Math.round(E), N: Math.round(N), realMap: true},
    plan: {
      title: label, tagline: sub, summary: sub,
      setting: {terrain: 'valley', river: true, lake: false, size: 'town', season: 'summer', weather: 'sunny'},
      streets: {car_level: 'some', car_free_center: false, tram: false, cable_car: false, bike_paths: false, e_buses: false},
      districts: [{id: 'd1', name: label, kind: 'center', direction: 'center', size: 'medium', features: [], description: sub, anchor: null}],
      places: [], changes: [], energy: [], tour: [], voices: [], tensions: [], missing: [],
    },
  };
}

// Tiny IndexedDB cache for live-fetched sites & WCS terrain grids (50 m grid cell)
const DB_NAME = 'zk-sites-v1', STORE_NAME = 'sites', TERRAIN_STORE = 'terrain';
const siteKey = (E, N) => `${Math.round(E / 50)},${Math.round(N / 50)}`;

function openDb() {
  if (typeof indexedDB === 'undefined') return Promise.resolve(null);
  return new Promise(res => {
    const req = indexedDB.open(DB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
      if (!db.objectStoreNames.contains(TERRAIN_STORE)) db.createObjectStore(TERRAIN_STORE);
    };
    req.onsuccess = () => res(req.result);
    req.onerror = () => res(null);
  });
}

export async function getCachedSite(E, N) {
  const db = await openDb();
  if (!db) return null;
  const hit = await new Promise(res => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(siteKey(E, N));
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => res(null);
  });
  if (!hit || Date.now() - (hit.at || 0) > 14 * 86400e3) return null;
  try { const {unpackSite} = await import('./geo.js'); return unpackSite(hit.site); } catch { return null; }
}

export async function putCachedSite(E, N, site) {
  const db = await openDb();
  if (!db || !site) return;
  const {packSite} = await import('./geo.js');
  const packed = packSite(site);
  return new Promise(res => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put({at: Date.now(), site: packed}, siteKey(E, N));
    tx.oncomplete = () => res();
    tx.onerror = () => res();
  });
}

// Compact 0.1 m quantized Uint16 encoding for WCS terrain grids (range -500 m .. +6053 m, 2x smaller than Float32)
function packGrid(g) {
  if (!g?.data) return null;
  const src = g.data, q = new Uint16Array(src.length);
  for (let i = 0; i < src.length; i++) {
    const v = src[i];
    q[i] = Number.isFinite(v) ? Math.max(0, Math.min(65534, Math.round((v + 500) * 10))) : 65535;
  }
  return {w: g.w, h: g.h, E0: g.E0, N1: g.N1, res: g.res, q};
}
function unpackGrid(p) {
  if (!p?.q) return null;
  const q = p.q, data = new Float32Array(q.length);
  for (let i = 0; i < q.length; i++) data[i] = q[i] === 65535 ? NaN : q[i] * .1 - 500;
  return {w: p.w, h: p.h, E0: p.E0, N1: p.N1, res: p.res, data};
}

export async function getCachedTerrain(E, N, lite = false) {
  const db = await openDb();
  if (!db || !db.objectStoreNames.contains(TERRAIN_STORE)) return null;
  const key = `${siteKey(E, N)}:${lite ? 1 : 0}`;
  const hit = await new Promise(res => {
    const tx = db.transaction(TERRAIN_STORE, 'readonly');
    const req = tx.objectStore(TERRAIN_STORE).get(key);
    req.onsuccess = () => res(req.result || null);
    req.onerror = () => res(null);
  });
  if (!hit || Date.now() - (hit.at || 0) > 30 * 86400e3) return null;
  try {
    return {core: unpackGrid(hit.core), wide: unpackGrid(hit.wide)};
  } catch { return null; }
}

export async function putCachedTerrain(E, N, lite, terrain) {
  const db = await openDb();
  if (!db || !terrain || (!terrain.core && !terrain.wide) || !db.objectStoreNames.contains(TERRAIN_STORE)) return;
  const key = `${siteKey(E, N)}:${lite ? 1 : 0}`;
  const rec = {at: Date.now(), core: packGrid(terrain.core), wide: packGrid(terrain.wide)};
  return new Promise(res => {
    const tx = db.transaction(TERRAIN_STORE, 'readwrite');
    tx.objectStore(TERRAIN_STORE).put(rec, key);
    tx.oncomplete = () => res();
    tx.onerror = () => res();
  });
}

// The map that comes with this website for the nearest municipality, moved so
// that (E, N) is its middle. No outside service is asked; null if the nearest
// one is further than `reach` metres.
export async function shippedSite(E, N, {reach = 1300, schoolName = null} = {}) {
  const maps = Object.values(DEMOS);
  if (regionOf(E, N) === 'tirol') maps.push(...(await loadGemeinden('tirol').catch(() => [])).map(m => ({E: m.E, N: m.N, siteUrl: tyrolMap(m.id)})));
  const [d, far] = maps.map(d => [d, Math.hypot(d.E - E, d.N - N)]).sort((a, b) => a[1] - b[1])[0];
  if (far > reach) return null;
  const [{moveSite}, r] = await Promise.all([import('./geo.js'), fetch(d.siteUrl)]);
  return r.ok ? moveSite(await r.json(), E, N, schoolName) : null;
}

// Layered live site fetch for any spot in the two lands:
// 0. Exactly the middle of a shipped map -> 1. Browser IndexedDB cache -> 2. Classroom server /api/site cache -> 3. Direct Overpass + WCS
export async function loadLiveSite(E, N, {schoolName = null, onStep} = {}) {
  const shipped = await shippedSite(E, N, {reach: 1, schoolName}).catch(() => null);
  if (shipped) return shipped;
  const localHit = await getCachedSite(E, N);
  if (localHit) return localHit;
  const {unpackSite, fetchSite} = await import('./geo.js');
  if (document.documentElement.hasAttribute('data-server')) try {
    const q = new URLSearchParams({E: String(Math.round(E)), N: String(Math.round(N))});
    if (schoolName) q.set('school', schoolName);
    const r = await fetch(`api/site?${q}`);
    if (r.ok && (r.headers.get('content-type') || '').includes('json')) {
      const s = unpackSite(await r.json());
      if (s?.buildings) { putCachedSite(E, N, s).catch(() => {}); return s; }
    }
  } catch { /* ask OpenStreetMap directly */ }
  const s = await fetchSite(E, N, {schoolName, onStep});
  putCachedSite(E, N, s).catch(() => {});
  return s;
}
