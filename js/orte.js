// South Tyrol place registry. These 116 map centres and example worlds
// correspond to the municipalities in data/gemeinden.json.

// The finder needs only the town index. Keep the map decoder out of its startup path.
const attachSpots = async site => (await import('./entdecken.js')).attachSpots(site);

// The capital is a district of its own.
export const DISTRICTS = {
  bozen: {de: 'Bozen', it: 'Bolzano', en: 'Bolzano'},
  burggrafenamt: {de: 'Burggrafenamt', it: 'Burgraviato', en: 'Burggrafenamt'},
  eisacktal: {de: 'Eisacktal', it: 'Valle Isarco', en: 'Eisacktal'},
  pustertal: {de: 'Pustertal', it: 'Val Pusteria', en: 'Puster Valley'},
  vinschgau: {de: 'Vinschgau', it: 'Val Venosta', en: 'Vinschgau'},
  salten_schlern: {de: 'Salten-Schlern', it: 'Salto-Sciliar', en: 'Salten-Schlern'},
  ueberetsch_unterland: {de: 'Überetsch-Unterland', it: 'Oltradige-Bassa Atesina', en: 'Überetsch-Unterland'},
  wipptal: {de: 'Wipptal', it: 'Alta Valle Isarco', en: 'Wipptal'},
};

export const DEMOS = {
  bozen: {
    id: 'bozen', aliases: ['bozen', 'bolzano', 'bz'],
    name: {de: 'Bozen', it: 'Bolzano', en: 'Bolzano / Bozen'},
    worldUrl: 'demo/bozen-welt.json', siteUrl: 'demo/bozen-site.json', E: 680297, N: 5152156, g: 'bozen',
  },
  brixen: {
    id: 'brixen', aliases: ['brixen', 'bressanone', 'bx'],
    name: {de: 'Brixen', it: 'Bressanone', en: 'Brixen / Bressanone'},
    worldUrl: 'demo/welt.json', siteUrl: 'demo/site.json', E: 702925, N: 5176182, g: 'eisacktal',
  },
  meran: {
    id: 'meran', aliases: ['meran', 'merano'],
    name: {de: 'Meran', it: 'Merano', en: 'Merano / Meran'},
    worldUrl: 'demo/meran-welt.json', siteUrl: 'demo/meran-site.json', E: 665171, N: 5170903, g: 'burggrafenamt',
  },
  bruneck: {
    id: 'bruneck', aliases: ['bruneck', 'brunico'],
    name: {de: 'Bruneck', it: 'Brunico', en: 'Bruneck / Brunico'},
    worldUrl: 'demo/bruneck-welt.json', siteUrl: 'demo/bruneck-site.json', E: 723979, N: 5186632, g: 'pustertal',
  },
  schlanders: {
    id: 'schlanders', aliases: ['schlanders', 'silandro'],
    name: {de: 'Schlanders', it: 'Silandro', en: 'Schlanders / Silandro'},
    worldUrl: 'demo/schlanders-welt.json', siteUrl: 'demo/schlanders-site.json', E: 635687, N: 5165515, g: 'vinschgau',
  },
  urtijei: {
    id: 'urtijei', aliases: ['st_ulrich_in_groeden', 'urtijei', 'urtijëi', 'ortisei', 'st_ulrich', 'st-ulrich', 'st. ulrich'],
    name: {de: 'St. Ulrich (Urtijëi)', it: 'Ortisei (Urtijëi)', en: 'Ortisei / Urtijëi'},
    worldUrl: 'demo/urtijei-welt.json', siteUrl: 'demo/urtijei-site.json', E: 704602, N: 5161685, g: 'salten_schlern',
  },
  sterzing: {
    id: 'sterzing', aliases: ['sterzing', 'vipiteno'],
    name: {de: 'Sterzing', it: 'Vipiteno', en: 'Sterzing / Vipiteno'},
    worldUrl: 'demo/sterzing-welt.json', siteUrl: 'demo/sterzing-site.json', E: 684936, N: 5196861, g: 'wipptal',
  },
  kaltern: {
    id: 'kaltern', aliases: ['kaltern_an_der_weinstrasse', 'kaltern', 'caldaro', 'kaltern an der weinstraße', 'caldaro sulla strada del vino'],
    name: {de: 'Kaltern', it: 'Caldaro', en: 'Kaltern / Caldaro'},
    worldUrl: 'demo/kaltern-welt.json', siteUrl: 'demo/kaltern-site.json', E: 672681, N: 5142441, g: 'ueberetsch_unterland',
  },
  innichen: {
    id: 'innichen', aliases: ['innichen', 'san candido', 'sancandido'],
    name: {de: 'Innichen', it: 'San Candido', en: 'Innichen / San Candido'},
    worldUrl: 'demo/innichen-welt.json', siteUrl: 'demo/innichen-site.json', E: 750572, N: 5180719, g: 'pustertal',
  },
  mals: {
    id: 'mals', aliases: ['mals', 'malles', 'malles venosta'],
    name: {de: 'Mals', it: 'Malles', en: 'Mals / Malles'},
    worldUrl: 'demo/mals-welt.json', siteUrl: 'demo/mals-site.json', E: 618259, N: 5171646, g: 'vinschgau',
  },
  corvara: {
    id: 'corvara', aliases: ['corvara', 'corvara in badia'],
    name: {de: 'Corvara (Badia)', it: 'Corvara in Badia', en: 'Corvara (Badia)'},
    worldUrl: 'demo/corvara-welt.json', siteUrl: 'demo/corvara-site.json', E: 720325, N: 5159125, g: 'pustertal',
  },
  neumarkt: {
    id: 'neumarkt', aliases: ['neumarkt', 'egna'],
    name: {de: 'Neumarkt', it: 'Egna', en: 'Neumarkt / Egna'},
    worldUrl: 'demo/neumarkt-welt.json', siteUrl: 'demo/neumarkt-site.json', E: 674961, N: 5131770, g: 'ueberetsch_unterland',
  },
  aldein: {
    id: 'aldein', aliases: ['aldein', 'aldino', 'bletterbach'],
    name: {de: 'Aldein (Bletterbach)', it: 'Aldino (Bletterbach)', en: 'Aldein / Bletterbach'},
    short: {de: 'Aldein', it: 'Aldino', en: 'Aldein'},
    worldUrl: 'demo/aldein-welt.json', siteUrl: 'demo/aldein-site.json', E: 681084, N: 5137705, g: 'ueberetsch_unterland',
  },
  leifers: {
    id: 'leifers', aliases: ['leifers', 'laives'],
    name: {de: 'Leifers / Laives', it: 'Laives', en: 'Laives / Leifers'},
    short: {de: 'Leifers', it: 'Laives', en: 'Laives'},
    worldUrl: 'demo/leifers-welt.json', siteUrl: 'demo/leifers-site.json', E: 679402, N: 5143676, g: 'ueberetsch_unterland',
  },
  sand_in_taufers: {
    id: 'sand_in_taufers', aliases: ['sand in taufers', 'sand_in_taufers', 'campo tures', 'taufers'],
    name: {de: 'Sand in Taufers', it: 'Campo Tures', en: 'Sand in Taufers / Campo Tures'},
    short: {de: 'Sand i. T.', it: 'Campo Tures', en: 'Sand i. T.'},
    worldUrl: 'demo/sand_in_taufers-welt.json', siteUrl: 'demo/sand_in_taufers-site.json', E: 725001, N: 5200429, g: 'pustertal',
  },
  st_leonhard: {
    id: 'st_leonhard', aliases: ['st_leonhard_in_passeier', 'st. leonhard', 'st_leonhard', 'san leonardo', 'passeier', 'passeiertal'],
    name: {de: 'St. Leonhard i. P.', it: 'San Leonardo in Passiria', en: 'St. Leonhard (Passeier)'},
    short: {de: 'St. Leonhard', it: 'S. Leonardo', en: 'St. Leonhard'},
    worldUrl: 'demo/st_leonhard-welt.json', siteUrl: 'demo/st_leonhard-site.json', E: 671436, N: 5186713, g: 'burggrafenamt',
  },
  sarntal: {
    id: 'sarntal', aliases: ['sarntal', 'sarnthein', 'sarentino'],
    name: {de: 'Sarntal (Sarnthein)', it: 'Sarentino', en: 'Sarntal / Sarentino'},
    short: {de: 'Sarntal', it: 'Sarentino', en: 'Sarntal'},
    worldUrl: 'demo/sarntal-welt.json', siteUrl: 'demo/sarntal-site.json', E: 680351, N: 5168190, g: 'salten_schlern',
  },
  ritten: {
    id: 'ritten', aliases: ['ritten', 'renon', 'klobenstein', 'collalbo'],
    name: {de: 'Ritten (Klobenstein)', it: 'Renon (Collalbo)', en: 'Ritten / Renon'},
    short: {de: 'Ritten', it: 'Renon', en: 'Ritten'},
    worldUrl: 'demo/ritten-welt.json', siteUrl: 'demo/ritten-site.json', E: 688390, N: 5157024, g: 'salten_schlern',
  },
  lana: {
    id: 'lana', aliases: ['lana'],
    name: {de: 'Lana', it: 'Lana', en: 'Lana'},
    worldUrl: 'demo/lana-welt.json', siteUrl: 'demo/lana-site.json', E: 664227, N: 5164730, g: 'burggrafenamt',
  },
  graun: {
    id: 'graun', aliases: ['graun', 'curon', 'reschen', 'reschensee', 'lago di resia'],
    name: {de: 'Graun (Reschensee)', it: 'Curon (Lago di Resia)', en: 'Graun / Lake Reschen'},
    short: {de: 'Graun', it: 'Curon', en: 'Graun'},
    worldUrl: 'demo/graun-welt.json', siteUrl: 'demo/graun-site.json', E: 617606, N: 5185055, g: 'vinschgau',
  },
  eppan: {
    id: 'eppan', aliases: ['eppan_an_der_weinstrasse', 'eppan', 'appiano', 'st. michael', 'eppan an der weinstraße', 'appiano sulla strada del vino'],
    name: {de: 'Eppan (Weinstraße)', it: 'Appiano', en: 'Eppan / Appiano'},
    short: {de: 'Eppan', it: 'Appiano', en: 'Eppan'},
    worldUrl: 'demo/eppan-welt.json', siteUrl: 'demo/eppan-site.json', E: 673486, N: 5147113, g: 'ueberetsch_unterland',
  },
  klausen: {
    id: 'klausen', aliases: ['klausen', 'chiusa', 'tluses', 'säben'],
    name: {de: 'Klausen', it: 'Chiusa', en: 'Klausen / Chiusa'},
    short: {de: 'Klausen', it: 'Chiusa', en: 'Klausen'},
    worldUrl: 'demo/klausen-welt.json', siteUrl: 'demo/klausen-site.json', E: 696411, N: 5168351, g: 'eisacktal',
  },
  kastelruth: {
    id: 'kastelruth', aliases: ['kastelruth', 'castelrotto', 'ciastel', 'schlern', 'seiser alm'],
    name: {de: 'Kastelruth', it: 'Castelrotto', en: 'Kastelruth / Castelrotto'},
    short: {de: 'Kastelruth', it: 'Castelrotto', en: 'Kastelruth'},
    worldUrl: 'demo/kastelruth-welt.json', siteUrl: 'demo/kastelruth-site.json', E: 696162, N: 5160325, g: 'salten_schlern',
  },
  salurn: {
    id: 'salurn', aliases: ['salurn_an_der_weinstrasse', 'salurn', 'salorno', 'salurn an der weinstraße', 'salorno sulla strada del vino'],
    name: {de: 'Salurn / Salorno', it: 'Salorno', en: 'Salorno / Salurn'},
    short: {de: 'Salurn', it: 'Salorno', en: 'Salorno'},
    worldUrl: 'demo/salurn-welt.json', siteUrl: 'demo/salurn-site.json', E: 670466, N: 5123046, g: 'ueberetsch_unterland',
  },
  ulten: {
    id: 'ulten', aliases: ['ulten', 'ultimo', 'ultental', 'st. walburg', 'st walburg', 'santa valburga'],
    name: {de: 'Ulten (St. Walburg)', it: 'Ultimo (S. Valburga)', en: 'Ulten / Ultimo'},
    short: {de: 'Ulten', it: 'Ultimo', en: 'Ulten'},
    worldUrl: 'demo/ulten-welt.json', siteUrl: 'demo/ulten-site.json', E: 653648, N: 5156953, g: 'burggrafenamt',
  },
  prad: {
    id: 'prad', aliases: ['prad_am_stilfserjoch', 'prad', 'prato', 'prad am stilfserjoch', 'prato allo stelvio', 'stilfserjoch', 'ortler'],
    name: {de: 'Prad am Stilfserjoch', it: 'Prato allo Stelvio', en: 'Prad (Stelvio Park)'},
    short: {de: 'Prad', it: 'Prato', en: 'Prad'},
    worldUrl: 'demo/prad-welt.json', siteUrl: 'demo/prad-site.json', E: 621868, N: 5163844, g: 'vinschgau',
  },
  villnoess: {
    id: 'villnoess', aliases: ['villnöß', 'villnoess', 'funes', 'st. peter', 'geisler'],
    name: {de: 'Villnöß (Geisler)', it: 'Funes (Odle)', en: 'Villnöß / Funes'},
    short: {de: 'Villnöß', it: 'Funes', en: 'Villnöß'},
    worldUrl: 'demo/villnoess-welt.json', siteUrl: 'demo/villnoess-site.json', E: 705203, N: 5168970, g: 'eisacktal',
  },
  welschnofen: {
    id: 'welschnofen', aliases: ['welschnofen', 'nova levante', 'rosengarten', 'eggental', 'karersee'],
    name: {de: 'Welschnofen (Rosengarten)', it: 'Nova Levante (Catinaccio)', en: 'Welschnofen / Nova Levante'},
    short: {de: 'Welschnofen', it: 'Nova Levante', en: 'Welschnofen'},
    worldUrl: 'demo/welschnofen-welt.json', siteUrl: 'demo/welschnofen-site.json', E: 695062, N: 5144987, g: 'salten_schlern',
  },
  sexten: {
    id: 'sexten', aliases: ['sexten', 'sesto', 'drei zinnen', 'helm', 'fischleintal'],
    name: {de: 'Sexten (Drei Zinnen)', it: 'Sesto (Tre Cime)', en: 'Sexten / Sesto'},
    short: {de: 'Sexten', it: 'Sesto', en: 'Sexten'},
    worldUrl: 'demo/sexten-welt.json', siteUrl: 'demo/sexten-site.json', E: 756120, N: 5177491, g: 'pustertal',
  },
  brenner: {
    id: 'brenner', aliases: ['brenner', 'brennero', 'gossensaß', 'gossensass', 'colle isarco'],
    name: {de: 'Brenner (Gossensaß)', it: 'Brennero (Colle Isarco)', en: 'Brenner / Gossensaß'},
    short: {de: 'Brenner', it: 'Brennero', en: 'Brenner'},
    worldUrl: 'demo/brenner-welt.json', siteUrl: 'demo/brenner-site.json', E: 686019, N: 5201176, g: 'wipptal',
  },
  naturns: {
    id: 'naturns', aliases: ['naturns', 'naturno', 'unterstell'],
    name: {de: 'Naturns', it: 'Naturno', en: 'Naturns / Naturno'},
    short: {de: 'Naturns', it: 'Naturno', en: 'Naturns'},
    worldUrl: 'demo/naturns-welt.json', siteUrl: 'demo/naturns-site.json', E: 653361, N: 5168209, g: 'burggrafenamt',
  },
  ahrntal: {
    id: 'ahrntal', aliases: ['ahrntal', 'valle aurina', 'steinhaus', 'cadipietra', 'klausberg'],
    name: {de: 'Ahrntal (Steinhaus)', it: 'Valle Aurina (Cadipietra)', en: 'Ahrntal / Valle Aurina'},
    short: {de: 'Ahrntal', it: 'Valle Aurina', en: 'Ahrntal'},
    worldUrl: 'demo/ahrntal-welt.json', siteUrl: 'demo/ahrntal-site.json', E: 726660, N: 5209035, g: 'pustertal',
  },
  latsch: {
    id: 'latsch', aliases: ['latsch', 'laces', 'st. martin im kofel'],
    name: {de: 'Latsch', it: 'Laces', en: 'Latsch / Laces'},
    short: {de: 'Latsch', it: 'Laces', en: 'Latsch'},
    worldUrl: 'demo/latsch-welt.json', siteUrl: 'demo/latsch-site.json', E: 642377, N: 5164322, g: 'vinschgau',
  },
  vahrn: {
    id: 'vahrn', aliases: ['vahrn', 'varna', 'neustift', 'novacella'],
    name: {de: 'Vahrn (Neustift)', it: 'Varna (Novacella)', en: 'Vahrn / Varna'},
    short: {de: 'Vahrn', it: 'Varna', en: 'Vahrn'},
    worldUrl: 'demo/vahrn-welt.json', siteUrl: 'demo/vahrn-site.json', E: 701259, N: 5179686, g: 'eisacktal',
  },
  algund: {
    id: 'algund', aliases: ['algund', 'lagundo', 'vellau', 'forst'],
    name: {de: 'Algund', it: 'Lagundo', en: 'Algund / Lagundo'},
    short: {de: 'Algund', it: 'Lagundo', en: 'Algund'},
    worldUrl: 'demo/algund-welt.json', siteUrl: 'demo/algund-site.json', E: 662359, N: 5172074, g: 'burggrafenamt',
  },
  terlan: {
    id: 'terlan', aliases: ['terlan', 'terlano', 'neuhaus', 'maultasch'],
    name: {de: 'Terlan', it: 'Terlano', en: 'Terlan / Terlano'},
    short: {de: 'Terlan', it: 'Terlano', en: 'Terlan'},
    worldUrl: 'demo/terlan-welt.json', siteUrl: 'demo/terlan-site.json', E: 672450, N: 5155316, g: 'ueberetsch_unterland',
  },
  ratschings: {
    id: 'ratschings', aliases: ['ratschings', 'racines', 'stange', 'gilfenklamm', 'ridnaun'],
    name: {de: 'Ratschings (Stange)', it: 'Racines (Stanghe)', en: 'Ratschings / Racines'},
    short: {de: 'Ratschings', it: 'Racines', en: 'Ratschings'},
    worldUrl: 'demo/ratschings-welt.json', siteUrl: 'demo/ratschings-site.json', E: 681041, N: 5194584, g: 'wipptal',
  },
  laas: {
    id: 'laas', aliases: ['laas', 'lasa', 'marmor'],
    name: {de: 'Laas (Marmordorf)', it: 'Lasa (Marmo)', en: 'Laas / Lasa'},
    short: {de: 'Laas', it: 'Lasa', en: 'Laas'},
    worldUrl: 'demo/laas-welt.json', siteUrl: 'demo/laas-site.json', E: 630176, N: 5163965, g: 'vinschgau',
  },
  deutschnofen: {
    id: 'deutschnofen', aliases: ['deutschnofen', 'nova ponente', 'regglberg', 'weißenstein'],
    name: {de: 'Deutschnofen', it: 'Nova Ponente', en: 'Deutschnofen / Nova Ponente'},
    short: {de: 'Deutschnofen', it: 'Nova Ponente', en: 'Deutschnofen'},
    worldUrl: 'demo/deutschnofen-welt.json', siteUrl: 'demo/deutschnofen-site.json', E: 686379, N: 5142905, g: 'salten_schlern',
  },
  partschins: {
    id: 'partschins', aliases: ['partschins', 'parcines', 'texelbahn', 'wasserfall'],
    name: {de: 'Partschins', it: 'Parcines', en: 'Partschins / Parcines'},
    short: {de: 'Partschins', it: 'Parcines', en: 'Partschins'},
    worldUrl: 'demo/partschins-welt.json', siteUrl: 'demo/partschins-site.json', E: 658566, N: 5172120, g: 'burggrafenamt',
  },
  auer: {
    id: 'auer', aliases: ['auer', 'ora', 'fleimstal'],
    name: {de: 'Auer / Ora', it: 'Ora', en: 'Auer / Ora'},
    short: {de: 'Auer', it: 'Ora', en: 'Auer'},
    worldUrl: 'demo/auer-welt.json', siteUrl: 'demo/auer-site.json', E: 676872, N: 5135125, g: 'ueberetsch_unterland',
  },
  voels: {
    id: 'voels', aliases: ['voels_am_schlern', 'völs', 'voels', 'völs am schlern', 'fiè', 'fiè allo sciliar', 'völser weiher'],
    name: {de: 'Völs am Schlern', it: 'Fiè allo Sciliar', en: 'Völs / Fiè (Schlern)'},
    short: {de: 'Völs', it: 'Fiè', en: 'Völs'},
    worldUrl: 'demo/voels-welt.json', siteUrl: 'demo/voels-site.json', E: 691977, N: 5154621, g: 'salten_schlern',
  },
  abtei: {
    id: 'abtei', aliases: ['abtei', 'badia', 'pedraces', 'san linert', 'la crusc'],
    name: {de: 'Abtei (Badia)', it: 'Badia', en: 'Badia / Abtei'},
    short: {de: 'Badia', it: 'Badia', en: 'Badia'},
    worldUrl: 'demo/abtei-welt.json', siteUrl: 'demo/abtei-site.json', E: 721569, N: 5165907, g: 'pustertal',
  },
  toblach: {
    id: 'toblach', aliases: ['toblach', 'dobbiaco', 'mahler', 'grand hotel'],
    name: {de: 'Toblach', it: 'Dobbiaco', en: 'Toblach / Dobbiaco'},
    short: {de: 'Toblach', it: 'Dobbiaco', en: 'Toblach'},
    worldUrl: 'demo/toblach-welt.json', siteUrl: 'demo/toblach-site.json', E: 746227, N: 5180820, g: 'pustertal',
  },
  tramin: {
    id: 'tramin', aliases: ['tramin_an_der_weinstrasse', 'tramin', 'termeno', 'tramin an der weinstraße', 'termeno sulla strada del vino'],
    name: {de: 'Tramin', it: 'Termeno', en: 'Tramin / Termeno'},
    short: {de: 'Tramin', it: 'Termeno', en: 'Tramin'},
    worldUrl: 'demo/tramin-welt.json', siteUrl: 'demo/tramin-site.json', E: 672551, N: 5134436, g: 'ueberetsch_unterland',
  },
  muehlbach: {
    id: 'muehlbach', aliases: ['mühlbach', 'muehlbach', 'rio di pusteria', 'meransen'],
    name: {de: 'Mühlbach', it: 'Rio di Pusteria', en: 'Mühlbach / Rio di Pusteria'},
    short: {de: 'Mühlbach', it: 'Rio di Pusteria', en: 'Mühlbach'},
    worldUrl: 'demo/muehlbach-welt.json', siteUrl: 'demo/muehlbach-site.json', E: 703513, N: 5185942, g: 'eisacktal',
  },
  olang: {
    id: 'olang', aliases: ['olang', 'valdaora', 'kronplatz', 'mitterolang'],
    name: {de: 'Olang', it: 'Valdaora', en: 'Olang / Valdaora'},
    short: {de: 'Olang', it: 'Valdaora', en: 'Olang'},
    worldUrl: 'demo/olang-welt.json', siteUrl: 'demo/olang-site.json', E: 731341, N: 5183093, g: 'pustertal',
  },
  branzoll: {
    id: 'branzoll', aliases: ['branzoll', 'bronzolo'],
    name: {de: 'Branzoll / Bronzolo', it: 'Bronzolo', en: 'Bronzolo / Branzoll'},
    short: {de: 'Branzoll', it: 'Bronzolo', en: 'Bronzolo'},
    worldUrl: 'demo/branzoll-welt.json', siteUrl: 'demo/branzoll-site.json', E: 678311, N: 5141621, g: 'ueberetsch_unterland',
  },
  wolkenstein: {
    id: 'wolkenstein', aliases: ['wolkenstein', 'selva', 'selva di val gardena', 'sëlva', 'sella', 'ciampinoi'],
    name: {de: 'Wolkenstein (Sëlva)', it: 'Selva Val Gardena (Sëlva)', en: 'Selva / Sëlva (Val Gardena)'},
    short: {de: 'Sëlva', it: 'Selva', en: 'Sëlva'},
    worldUrl: 'demo/wolkenstein-welt.json', siteUrl: 'demo/wolkenstein-site.json', E: 711569, N: 5159437, g: 'salten_schlern',
  },
  franzensfeste: {
    id: 'franzensfeste', aliases: ['franzensfeste', 'fortezza', 'bbt', 'brennerbasistunnel'],
    name: {de: 'Franzensfeste / Fortezza', it: 'Fortezza', en: 'Fortezza / Franzensfeste'},
    short: {de: 'Fortezza', it: 'Fortezza', en: 'Fortezza'},
    worldUrl: 'demo/franzensfeste-welt.json', siteUrl: 'demo/franzensfeste-site.json', E: 699429, N: 5184758, g: 'wipptal',
  },
  st_lorenzen: {
    id: 'st_lorenzen', aliases: ['st_lorenzen', 'st. lorenzen', 'san lorenzo', 'san lorenzo di sebato', 'san laurënz', 'sebatum'],
    name: {de: 'St. Lorenzen', it: 'San Lorenzo di Sebato', en: 'St. Lorenzen / Sebatum'},
    short: {de: 'St. Lorenzen', it: 'S. Lorenzo', en: 'St. Lorenzen'},
    worldUrl: 'demo/st_lorenzen-welt.json', siteUrl: 'demo/st_lorenzen-site.json', E: 721539, N: 5185169, g: 'pustertal',
  },
  natz_schabs: {
    id: 'natz_schabs', aliases: ['natz_schabs', 'natz-schabs', 'natz', 'schabs', 'naz-sciaves', 'naz', 'sciaves'],
    name: {de: 'Natz-Schabs', it: 'Naz-Sciaves', en: 'Natz-Schabs / Naz-Sciaves'},
    short: {de: 'Natz-Schabs', it: 'Naz-Sciaves', en: 'Natz-Schabs'},
    worldUrl: 'demo/natz_schabs-welt.json', siteUrl: 'demo/natz_schabs-site.json', E: 703543, N: 5183004, g: 'eisacktal',
  },
  enneberg: {
    id: 'enneberg', aliases: ['enneberg', 'marebbe', 'marèo', 'mareo', 'st. vigil', 'san vigilio', 'al plan'],
    name: {de: 'Enneberg / St. Vigil (Marèo)', it: 'Marebbe / San Vigilio', en: 'Marebbe / St. Vigil (Marèo)'},
    short: {de: 'Marèo', it: 'Marebbe', en: 'Marèo'},
    worldUrl: 'demo/enneberg-welt.json', siteUrl: 'demo/enneberg-site.json', E: 724095, N: 5175778, g: 'pustertal',
  },
  jenesien: {
    id: 'jenesien', aliases: ['jenesien', 'san genesio', 'san genesio atesino', 'salten'],
    name: {de: 'Jenesien (Salten)', it: 'San Genesio Atesino', en: 'Jenesien / San Genesio'},
    short: {de: 'Jenesien', it: 'S. Genesio', en: 'Jenesien'},
    worldUrl: 'demo/jenesien-welt.json', siteUrl: 'demo/jenesien-site.json', E: 678774, N: 5156137, g: 'salten_schlern',
  },
  schenna: {
    id: 'schenna', aliases: ['schenna', 'scena', 'taser'],
    name: {de: 'Schenna', it: 'Scena', en: 'Schenna / Scena'},
    short: {de: 'Schenna', it: 'Scena', en: 'Schenna'},
    worldUrl: 'demo/schenna-welt.json', siteUrl: 'demo/schenna-site.json', E: 667243, N: 5173037, g: 'burggrafenamt',
  },
  tirol: {
    id: 'tirol', aliases: ['tirol', 'dorf tirol', 'tirolo', 'schloss tirol', 'hochmuth'],
    name: {de: 'Dorf Tirol', it: 'Tirolo', en: 'Dorf Tirol / Tirolo'},
    short: {de: 'Dorf Tirol', it: 'Tirolo', en: 'Dorf Tirol'},
    worldUrl: 'demo/tirol-welt.json', siteUrl: 'demo/tirol-site.json', E: 664715, N: 5173092, g: 'burggrafenamt',
  },
  rasen_antholz: {
    id: 'rasen_antholz', aliases: ['rasen_antholz', 'rasen-antholz', 'rasen', 'antholz', 'rasun', 'anterselva', 'rasun-anterselva'],
    name: {de: 'Rasen-Antholz', it: 'Rasun-Anterselva', en: 'Rasen-Antholz / Anterselva'},
    short: {de: 'Antholz', it: 'Anterselva', en: 'Antholz'},
    worldUrl: 'demo/rasen_antholz-welt.json', siteUrl: 'demo/rasen_antholz-site.json', E: 732729, N: 5185442, g: 'pustertal',
  },
  gsies: {
    id: 'gsies', aliases: ['gsies', 'gsiesertal', 'valle di casies', 'casies', 'st. martin in gsies'],
    name: {de: 'Gsies (St. Martin)', it: 'Valle di Casies', en: 'Gsies / Valle di Casies'},
    short: {de: 'Gsies', it: 'Casies', en: 'Gsies'},
    worldUrl: 'demo/gsies-welt.json', siteUrl: 'demo/gsies-site.json', E: 746311, N: 5189338, g: 'pustertal',
  },
  welsberg_taisten: {
    id: 'welsberg_taisten', aliases: ['welsberg_taisten', 'welsberg-taisten', 'welsberg', 'taisten', 'monguelfo', 'tesido', 'monguelfo-tesido'],
    name: {de: 'Welsberg-Taisten', it: 'Monguelfo-Tesido', en: 'Welsberg-Taisten / Monguelfo'},
    short: {de: 'Welsberg', it: 'Monguelfo', en: 'Welsberg'},
    worldUrl: 'demo/welsberg_taisten-welt.json', siteUrl: 'demo/welsberg_taisten-site.json', E: 737072, N: 5182830, g: 'pustertal',
  },
  prags: {
    id: 'prags', aliases: ['prags', 'braies', 'pragser wildsee', 'lago di braies'],
    name: {de: 'Prags (Braies)', it: 'Braies', en: 'Prags / Braies'},
    short: {de: 'Prags', it: 'Braies', en: 'Prags'},
    worldUrl: 'demo/prags-welt.json', siteUrl: 'demo/prags-site.json', E: 739412, N: 5178856, g: 'pustertal',
  },
  prettau: {
    id: 'prettau', aliases: ['prettau', 'predoi', 'kasern', 'casere'],
    name: {de: 'Prettau (Nordspitze)', it: 'Predoi (Estremo Nord)', en: 'Prettau / Predoi (North Tip)'},
    short: {de: 'Prettau', it: 'Predoi', en: 'Prettau'},
    worldUrl: 'demo/prettau-welt.json', siteUrl: 'demo/prettau-site.json', E: 735939, N: 5214374, g: 'pustertal',
  },
  st_christina: {
    id: 'st_christina', aliases: ['st_christina', 'st. christina', 'st. christina in gröden', 'st_christina_in_groeden', 'santa cristina', 'santa cristina valgardena', 'saslong'],
    name: {de: 'St. Christina (S. Cristina)', it: 'Santa Cristina Valgardena', en: 'St. Christina (Val Gardena)'},
    short: {de: 'S. Cristina', it: 'S. Cristina', en: 'S. Cristina'},
    worldUrl: 'demo/st_christina-welt.json', siteUrl: 'demo/st_christina-site.json', E: 708135, N: 5159750, g: 'salten_schlern',
  },
  st_martin_in_thurn: {
    id: 'st_martin_in_thurn', aliases: ['st_martin_in_thurn', 'st. martin in thurn', 'san martino in badia', 'san martin de tor', 'pikolein', 'piculin'],
    name: {de: 'St. Martin i. T. (San Martin)', it: 'San Martino in Badia', en: 'San Martin de Tor / Badia'},
    short: {de: 'San Martin', it: 'S. Martino', en: 'San Martin'},
    worldUrl: 'demo/st_martin_in_thurn-welt.json', siteUrl: 'demo/st_martin_in_thurn-site.json', E: 721647, N: 5173906, g: 'pustertal',
  },
  schnals: {
    id: 'schnals', aliases: ['schnals', 'schnalstal', 'senales', 'karthaus', 'certosa', 'vernagt'],
    name: {de: 'Schnals (Karthaus)', it: 'Senales (Certosa)', en: 'Schnals / Senales'},
    short: {de: 'Schnals', it: 'Senales', en: 'Schnals'},
    worldUrl: 'demo/schnals-welt.json', siteUrl: 'demo/schnals-site.json', E: 646053, N: 5174104, g: 'vinschgau',
  },
  glurns: {
    id: 'glurns', aliases: ['glurns', 'glorenza'],
    name: {de: 'Glurns', it: 'Glorenza', en: 'Glurns / Glorenza'},
    short: {de: 'Glurns', it: 'Glorenza', en: 'Glurns'},
    worldUrl: 'demo/glurns-welt.json', siteUrl: 'demo/glurns-site.json', E: 618858, N: 5169832, g: 'vinschgau',
  },
  taufers_im_muenstertal: {
    id: 'taufers_im_muenstertal', aliases: ['taufers_im_muenstertal', 'taufers im münstertal', 'taufers i.m.', 'tubre', 'münstertal', 'val müstair'],
    name: {de: 'Taufers i. M. (Westtor)', it: 'Tubre (Val Monastero)', en: 'Taufers i. M. / Tubre (West)'},
    short: {de: 'Taufers i. M.', it: 'Tubre', en: 'Taufers i. M.'},
    worldUrl: 'demo/taufers_im_muenstertal-welt.json', siteUrl: 'demo/taufers_im_muenstertal-site.json', E: 612046, N: 5166825, g: 'vinschgau',
  },
  martell: {
    id: 'martell', aliases: ['martell', 'martelltal', 'martello'],
    name: {de: 'Martell (Erdbeertal)', it: 'Martello (Val Martello)', en: 'Martell / Martello'},
    short: {de: 'Martell', it: 'Martello', en: 'Martell'},
    worldUrl: 'demo/martell-welt.json', siteUrl: 'demo/martell-site.json', E: 636648, N: 5158436, g: 'vinschgau',
  },
  tiers: {
    id: 'tiers', aliases: ['tiers', 'tiers am rosengarten', 'tires', 'tires al catinaccio', 'st. zyprian'],
    name: {de: 'Tiers am Rosengarten', it: 'Tires al Catinaccio', en: 'Tiers / Tires (Rosengarten)'},
    short: {de: 'Tiers', it: 'Tires', en: 'Tiers'},
    worldUrl: 'demo/tiers-welt.json', siteUrl: 'demo/tiers-site.json', E: 694051, N: 5149079, g: 'salten_schlern',
  },
  luesen: {
    id: 'luesen', aliases: ['lüsen', 'luesen', 'luson', 'lujon', 'lüsner alm'],
    name: {de: 'Lüsen', it: 'Luson', en: 'Lüsen / Luson'},
    short: {de: 'Lüsen', it: 'Luson', en: 'Lüsen'},
    worldUrl: 'demo/luesen-welt.json', siteUrl: 'demo/luesen-site.json', E: 710899, N: 5180693, g: 'eisacktal',
  },
  pfatten: {
    id: 'pfatten', aliases: ['pfatten', 'vadena', 'laimburg'],
    name: {de: 'Pfatten / Vadena', it: 'Vadena', en: 'Vadena / Pfatten'},
    short: {de: 'Vadena', it: 'Vadena', en: 'Vadena'},
    worldUrl: 'demo/pfatten-welt.json', siteUrl: 'demo/pfatten-site.json', E: 677149, N: 5142629, g: 'ueberetsch_unterland',
  },
  karneid: {
    id: 'karneid', aliases: ['karneid', 'cornedo', "cornedo all'isarco", 'kardaun', 'steinegg', 'gummer'],
    name: {de: 'Karneid', it: 'Cornedo all’Isarco', en: 'Karneid / Cornedo'},
    short: {de: 'Karneid', it: 'Cornedo', en: 'Karneid'},
    worldUrl: 'demo/karneid-welt.json', siteUrl: 'demo/karneid-site.json', E: 684825, N: 5151313, g: 'salten_schlern',
  },
  moelten: {
    id: 'moelten', aliases: ['mölten', 'moelten', 'meltina', 'tschögglberg'],
    name: {de: 'Mölten', it: 'Meltina', en: 'Mölten / Meltina'},
    short: {de: 'Mölten', it: 'Meltina', en: 'Mölten'},
    worldUrl: 'demo/moelten-welt.json', siteUrl: 'demo/moelten-site.json', E: 672842, N: 5161676, g: 'salten_schlern',
  },
  pfitsch: {
    id: 'pfitsch', aliases: ['pfitsch', 'pfitschtal', 'val di vizze', 'wiesen'],
    name: {de: 'Pfitsch (Wiesen)', it: 'Val di Vizze (Prati)', en: 'Pfitsch / Val di Vizze'},
    short: {de: 'Pfitsch', it: 'Val di Vizze', en: 'Pfitsch'},
    worldUrl: 'demo/pfitsch-welt.json', siteUrl: 'demo/pfitsch-site.json', E: 687337, N: 5196985, g: 'wipptal',
  },
  freienfeld: {
    id: 'freienfeld', aliases: ['freienfeld', 'campo di trens', 'trens', 'maria trens', 'stilfes'],
    name: {de: 'Freienfeld (Trens)', it: 'Campo di Trens', en: 'Freienfeld / Campo di Trens'},
    short: {de: 'Freienfeld', it: 'Campo di Trens', en: 'Freienfeld'},
    worldUrl: 'demo/freienfeld-welt.json', siteUrl: 'demo/freienfeld-site.json', E: 689402, N: 5194399, g: 'wipptal',
  },
  stilfs: {
    id: 'stilfs', aliases: ['stilfs', 'stelvio', 'sulden', 'trafoi'],
    name: {de: 'Stilfs (Ortler)', it: 'Stelvio (Ortles)', en: 'Stilfs / Stelvio (Ortler)'},
    short: {de: 'Stilfs', it: 'Stelvio', en: 'Stilfs'},
    worldUrl: 'demo/stilfs-welt.json', siteUrl: 'demo/stilfs-site.json', E: 618400, N: 5161660, g: 'vinschgau',
  },
  schluderns: {
    id: 'schluderns', aliases: ['schluderns', 'sluderno', 'churburg'],
    name: {de: 'Schluderns', it: 'Sluderno', en: 'Schluderns / Sluderno'},
    short: {de: 'Schluderns', it: 'Sluderno', en: 'Schluderns'},
    worldUrl: 'demo/schluderns-welt.json', siteUrl: 'demo/schluderns-site.json', E: 621238, N: 5169106, g: 'vinschgau',
  },
  kastelbell_tschars: {
    id: 'kastelbell_tschars', aliases: ['kastelbell_tschars', 'kastelbell-tschars', 'kastelbell', 'tschars', 'castelbello', 'ciardes', 'castelbello-ciardes'],
    name: {de: 'Kastelbell-Tschars', it: 'Castelbello-Ciardes', en: 'Kastelbell-Tschars'},
    short: {de: 'Kastelbell', it: 'Castelbello', en: 'Kastelbell'},
    worldUrl: 'demo/kastelbell_tschars-welt.json', siteUrl: 'demo/kastelbell_tschars-site.json', E: 645578, N: 5165617, g: 'vinschgau',
  },
  wengen: {
    id: 'wengen', aliases: ['wengen', 'la val', 'la valle', 'armentara'],
    name: {de: 'Wengen (La Val)', it: 'La Valle (La Val)', en: 'La Val / Wengen'},
    short: {de: 'La Val', it: 'La Valle', en: 'La Val'},
    worldUrl: 'demo/wengen-welt.json', siteUrl: 'demo/wengen-site.json', E: 723734, N: 5171283, g: 'pustertal',
  },
  niederdorf: {
    id: 'niederdorf', aliases: ['niederdorf', 'villabassa'],
    name: {de: 'Niederdorf', it: 'Villabassa', en: 'Niederdorf / Villabassa'},
    short: {de: 'Niederdorf', it: 'Villabassa', en: 'Niederdorf'},
    worldUrl: 'demo/niederdorf-welt.json', siteUrl: 'demo/niederdorf-site.json', E: 742107, N: 5180917, g: 'pustertal',
  },
  percha: {
    id: 'percha', aliases: ['percha', 'perca', 'ried'],
    name: {de: 'Percha', it: 'Perca', en: 'Percha / Perca'},
    short: {de: 'Percha', it: 'Perca', en: 'Percha'},
    worldUrl: 'demo/percha-welt.json', siteUrl: 'demo/percha-site.json', E: 727600, N: 5186626, g: 'pustertal',
  },
  gais: {
    id: 'gais', aliases: ['gais', 'uttenheim'],
    name: {de: 'Gais', it: 'Gais', en: 'Gais'},
    short: {de: 'Gais', it: 'Gais', en: 'Gais'},
    worldUrl: 'demo/gais-welt.json', siteUrl: 'demo/gais-site.json', E: 724775, N: 5190842, g: 'pustertal',
  },
  pfalzen: {
    id: 'pfalzen', aliases: ['pfalzen', 'falzes', 'issing'],
    name: {de: 'Pfalzen', it: 'Falzes', en: 'Pfalzen / Falzes'},
    short: {de: 'Pfalzen', it: 'Falzes', en: 'Pfalzen'},
    worldUrl: 'demo/pfalzen-welt.json', siteUrl: 'demo/pfalzen-site.json', E: 720020, N: 5188310, g: 'pustertal',
  },
  kiens: {
    id: 'kiens', aliases: ['kiens', 'chienes', 'ehrenburg', 'st. sigmund'],
    name: {de: 'Kiens (Ehrenburg)', it: 'Chienes (Casteldarne)', en: 'Kiens / Chienes'},
    short: {de: 'Kiens', it: 'Chienes', en: 'Kiens'},
    worldUrl: 'demo/kiens-welt.json', siteUrl: 'demo/kiens-site.json', E: 716665, N: 5187814, g: 'pustertal',
  },
  vintl: {
    id: 'vintl', aliases: ['vintl', 'vandoies', 'niedervintl', 'pfunders', 'weitental'],
    name: {de: 'Vintl', it: 'Vandoies', en: 'Vintl / Vandoies'},
    short: {de: 'Vintl', it: 'Vandoies', en: 'Vintl'},
    worldUrl: 'demo/vintl-welt.json', siteUrl: 'demo/vintl-site.json', E: 707556, N: 5188221, g: 'pustertal',
  },
  terenten: {
    id: 'terenten', aliases: ['terenten', 'terento', 'sonnendorf'],
    name: {de: 'Terenten', it: 'Terento', en: 'Terenten / Terento'},
    short: {de: 'Terenten', it: 'Terento', en: 'Terenten'},
    worldUrl: 'demo/terenten-welt.json', siteUrl: 'demo/terenten-site.json', E: 711716, N: 5189882, g: 'pustertal',
  },
  muehlwald: {
    id: 'muehlwald', aliases: ['mühlwald', 'muehlwald', 'selva dei molini', 'lappach'],
    name: {de: 'Mühlwald', it: 'Selva dei Molini', en: 'Mühlwald / Selva dei Molini'},
    short: {de: 'Mühlwald', it: 'Selva d. Molini', en: 'Mühlwald'},
    worldUrl: 'demo/muehlwald-welt.json', siteUrl: 'demo/muehlwald-site.json', E: 717616, N: 5196985, g: 'pustertal',
  },
  waidbruck: {
    id: 'waidbruck', aliases: ['waidbruck', 'ponte gardena', 'pruca', 'trostburg'],
    name: {de: 'Waidbruck', it: 'Ponte Gardena', en: 'Waidbruck / Ponte Gardena'},
    short: {de: 'Waidbruck', it: 'Ponte Gardena', en: 'Waidbruck'},
    worldUrl: 'demo/waidbruck-welt.json', siteUrl: 'demo/waidbruck-site.json', E: 693924, N: 5163636, g: 'eisacktal',
  },
  villanders: {
    id: 'villanders', aliases: ['villanders', 'villandro', 'olaneres', 'villanderer alm'],
    name: {de: 'Villanders', it: 'Villandro', en: 'Villanders / Villandro'},
    short: {de: 'Villanders', it: 'Villandro', en: 'Villanders'},
    worldUrl: 'demo/villanders-welt.json', siteUrl: 'demo/villanders-site.json', E: 694428, N: 5167509, g: 'eisacktal',
  },
  feldthurns: {
    id: 'feldthurns', aliases: ['feldthurns', 'velturno', 'schloss velthurns'],
    name: {de: 'Feldthurns', it: 'Velturno', en: 'Feldthurns / Velturno'},
    short: {de: 'Feldthurns', it: 'Velturno', en: 'Feldthurns'},
    worldUrl: 'demo/feldthurns-welt.json', siteUrl: 'demo/feldthurns-site.json', E: 698762, N: 5171626, g: 'eisacktal',
  },
  lajen: {
    id: 'lajen', aliases: ['lajen', 'laion', 'vogelweide'],
    name: {de: 'Lajen', it: 'Laion', en: 'Lajen / Laion'},
    short: {de: 'Lajen', it: 'Laion', en: 'Lajen'},
    worldUrl: 'demo/lajen-welt.json', siteUrl: 'demo/lajen-site.json', E: 696363, N: 5164935, g: 'eisacktal',
  },
  hafling: {
    id: 'hafling', aliases: ['hafling', 'avelengo', 'falzeben', 'meran 2000'],
    name: {de: 'Hafling', it: 'Avelengo', en: 'Hafling / Avelengo'},
    short: {de: 'Hafling', it: 'Avelengo', en: 'Hafling'},
    worldUrl: 'demo/hafling-welt.json', siteUrl: 'demo/hafling-site.json', E: 670233, N: 5167985, g: 'burggrafenamt',
  },
  st_martin_in_passeier: {
    id: 'st_martin_in_passeier', aliases: ['st_martin_in_passeier', 'st. martin in passeier', 'san martino in passiria', 'st. martin i. p.'],
    name: {de: 'St. Martin i. P.', it: 'San Martino in Passiria', en: 'St. Martin (Passeier)'},
    short: {de: 'St. Martin i. P.', it: 'S. Martino i. P.', en: 'St. Martin i. P.'},
    worldUrl: 'demo/st_martin_in_passeier-welt.json', siteUrl: 'demo/st_martin_in_passeier-site.json', E: 669972, N: 5183562, g: 'burggrafenamt',
  },
  moos_in_passeier: {
    id: 'moos_in_passeier', aliases: ['moos_in_passeier', 'moos in passeier', 'moso in passiria', 'pfelders', 'timmelsjoch'],
    name: {de: 'Moos in Passeier', it: 'Moso in Passiria', en: 'Moos / Moso (Passeier)'},
    short: {de: 'Moos i. P.', it: 'Moso i. P.', en: 'Moos i. P.'},
    worldUrl: 'demo/moos_in_passeier-welt.json', siteUrl: 'demo/moos_in_passeier-site.json', E: 665284, N: 5188757, g: 'burggrafenamt',
  },
  barbian: {
    id: 'barbian', aliases: ['barbian', 'barbiano', 'perbian', 'dreikirchen'],
    name: {de: 'Barbian', it: 'Barbiano', en: 'Barbian / Barbiano'},
    short: {de: 'Barbian', it: 'Barbiano', en: 'Barbian'},
    worldUrl: 'demo/barbian-welt.json', siteUrl: 'demo/barbian-site.json', E: 692994, N: 5164198, g: 'eisacktal',
  },
  rodeneck: {
    id: 'rodeneck', aliases: ['rodeneck', 'rodengo', 'schloss rodeneck', 'rodenecker alm'],
    name: {de: 'Rodeneck', it: 'Rodengo', en: 'Rodeneck / Rodengo'},
    short: {de: 'Rodeneck', it: 'Rodengo', en: 'Rodeneck'},
    worldUrl: 'demo/rodeneck-welt.json', siteUrl: 'demo/rodeneck-site.json', E: 705397, N: 5183946, g: 'eisacktal',
  },
  kurtatsch: {
    id: 'kurtatsch', aliases: ['kurtatsch', 'kurtatsch_an_der_weinstrasse', 'kurtatsch an der weinstraße', 'cortaccia', 'cortaccia sulla strada del vino', 'fennberg'],
    name: {de: 'Kurtatsch a. d. W.', it: 'Cortaccia s. S. d. V.', en: 'Kurtatsch / Cortaccia'},
    short: {de: 'Kurtatsch', it: 'Cortaccia', en: 'Kurtatsch'},
    worldUrl: 'demo/kurtatsch-welt.json', siteUrl: 'demo/kurtatsch-site.json', E: 671194, N: 5131280, g: 'ueberetsch_unterland',
  },
  montan: {
    id: 'montan', aliases: ['montan', 'montan_an_der_weinstrasse', 'montan an der weinstraße', 'montagna', 'montagna sulla strada del vino', 'castelfeder', 'gleno'],
    name: {de: 'Montan a. d. W.', it: 'Montagna s. S. d. V.', en: 'Montan / Montagna'},
    short: {de: 'Montan', it: 'Montagna', en: 'Montan'},
    worldUrl: 'demo/montan-welt.json', siteUrl: 'demo/montan-site.json', E: 677384, N: 5133388, g: 'ueberetsch_unterland',
  },
  margreid: {
    id: 'margreid', aliases: ['margreid', 'margreid_an_der_weinstrasse', 'margreid an der weinstraße', 'magrè', 'magre', 'magrè sulla strada del vino'],
    name: {de: 'Margreid a. d. W.', it: 'Magrè s. S. d. V.', en: 'Margreid / Magrè'},
    short: {de: 'Margreid', it: 'Magrè', en: 'Margreid'},
    worldUrl: 'demo/margreid-welt.json', siteUrl: 'demo/margreid-site.json', E: 670224, N: 5128352, g: 'ueberetsch_unterland',
  },
  truden: {
    id: 'truden', aliases: ['truden', 'truden_im_naturpark', 'truden im naturpark', 'trodena', 'trodena nel parco naturale', 'trudner horn'],
    name: {de: 'Truden im Naturpark', it: 'Trodena nel Parco Nat.', en: 'Truden / Trodena'},
    short: {de: 'Truden', it: 'Trodena', en: 'Truden'},
    worldUrl: 'demo/truden-welt.json', siteUrl: 'demo/truden-site.json', E: 680890, N: 5132524, g: 'ueberetsch_unterland',
  },
  andrian: {
    id: 'andrian', aliases: ['andrian', 'andriano', 'festenstein'],
    name: {de: 'Andrian', it: 'Andriano', en: 'Andrian / Andriano'},
    short: {de: 'Andrian', it: 'Andriano', en: 'Andrian'},
    worldUrl: 'demo/andrian-welt.json', siteUrl: 'demo/andrian-site.json', E: 671160, N: 5153980, g: 'ueberetsch_unterland',
  },
  kurtinig: {
    id: 'kurtinig', aliases: ['kurtinig', 'kurtinig_an_der_weinstrasse', 'kurtinig an der weinstraße', 'cortina', 'cortina sulla strada del vino'],
    name: {de: 'Kurtinig a. d. W.', it: 'Cortina s. S. d. V.', en: 'Kurtinig / Cortina'},
    short: {de: 'Kurtinig', it: 'Cortina', en: 'Kurtinig'},
    worldUrl: 'demo/kurtinig-welt.json', siteUrl: 'demo/kurtinig-site.json', E: 671271, N: 5126304, g: 'ueberetsch_unterland',
  },
  altrei: {
    id: 'altrei', aliases: ['altrei', 'anterivo', 'altreier kaffee'],
    name: {de: 'Altrei', it: 'Anterivo', en: 'Altrei / Anterivo'},
    short: {de: 'Altrei', it: 'Anterivo', en: 'Altrei'},
    worldUrl: 'demo/altrei-welt.json', siteUrl: 'demo/altrei-site.json', E: 682341, N: 5127625, g: 'ueberetsch_unterland',
  },
  marling: {
    id: 'marling', aliases: ['marling', 'marlengo', 'marlinger waalweg'],
    name: {de: 'Marling', it: 'Marlengo', en: 'Marling / Marlengo'},
    short: {de: 'Marling', it: 'Marlengo', en: 'Marling'},
    worldUrl: 'demo/marling-welt.json', siteUrl: 'demo/marling-site.json', E: 663776, N: 5169122, g: 'burggrafenamt',
  },
  tisens: {
    id: 'tisens', aliases: ['tisens', 'tesimo', 'prissian', 'fahlburg'],
    name: {de: 'Tisens', it: 'Tesimo', en: 'Tisens / Tesimo'},
    short: {de: 'Tisens', it: 'Tesimo', en: 'Tisens'},
    worldUrl: 'demo/tisens-welt.json', siteUrl: 'demo/tisens-site.json', E: 666272, N: 5158990, g: 'burggrafenamt',
  },
  nals: {
    id: 'nals', aliases: ['nals', 'nalles', 'schwanburg', 'sirmian'],
    name: {de: 'Nals', it: 'Nalles', en: 'Nals / Nalles'},
    short: {de: 'Nals', it: 'Nalles', en: 'Nals'},
    worldUrl: 'demo/nals-welt.json', siteUrl: 'demo/nals-site.json', E: 669028, N: 5156797, g: 'burggrafenamt',
  },
  burgstall: {
    id: 'burgstall', aliases: ['burgstall', 'postal'],
    name: {de: 'Burgstall', it: 'Postal', en: 'Burgstall / Postal'},
    short: {de: 'Burgstall', it: 'Postal', en: 'Burgstall'},
    worldUrl: 'demo/burgstall-welt.json', siteUrl: 'demo/burgstall-site.json', E: 667963, N: 5163894, g: 'burggrafenamt',
  },
  gargazon: {
    id: 'gargazon', aliases: ['gargazon', 'gargazzone', 'naturbad gargazon'],
    name: {de: 'Gargazon', it: 'Gargazzone', en: 'Gargazon / Gargazzone'},
    short: {de: 'Gargazon', it: 'Gargazzone', en: 'Gargazon'},
    worldUrl: 'demo/gargazon-welt.json', siteUrl: 'demo/gargazon-site.json', E: 668754, N: 5161381, g: 'burggrafenamt',
  },
  tscherms: {
    id: 'tscherms', aliases: ['tscherms', 'cermes', 'lebenberg', 'schloss lebenberg'],
    name: {de: 'Tscherms', it: 'Cermes', en: 'Tscherms / Cermes'},
    short: {de: 'Tscherms', it: 'Cermes', en: 'Tscherms'},
    worldUrl: 'demo/tscherms-welt.json', siteUrl: 'demo/tscherms-site.json', E: 664301, N: 5166800, g: 'burggrafenamt',
  },
  st_pankraz: {
    id: 'st_pankraz', aliases: ['st_pankraz', 'sankt_pankraz', 'sankt pankraz', 'st. pankraz', 'san pancrazio'],
    name: {de: 'St. Pankraz', it: 'San Pancrazio', en: 'St. Pankraz / San Pancrazio'},
    short: {de: 'St. Pankraz', it: 'S. Pancrazio', en: 'St. Pankraz'},
    worldUrl: 'demo/st_pankraz-welt.json', siteUrl: 'demo/st_pankraz-site.json', E: 659834, N: 5161331, g: 'burggrafenamt',
  },
  riffian: {
    id: 'riffian', aliases: ['riffian', 'rifiano'],
    name: {de: 'Riffian', it: 'Rifiano', en: 'Riffian / Rifiano'},
    short: {de: 'Riffian', it: 'Rifiano', en: 'Riffian'},
    worldUrl: 'demo/riffian-welt.json', siteUrl: 'demo/riffian-site.json', E: 666758, N: 5174543, g: 'burggrafenamt',
  },
  voeran: {
    id: 'voeran', aliases: ['voeran', 'vöran', 'verano', 'knottnkino'],
    name: {de: 'Vöran', it: 'Verano', en: 'Vöran / Verano'},
    short: {de: 'Vöran', it: 'Verano', en: 'Vöran'},
    worldUrl: 'demo/voeran-welt.json', siteUrl: 'demo/voeran-site.json', E: 670493, N: 5163719, g: 'burggrafenamt',
  },
  st_felix: {
    id: 'st_felix', aliases: ['st_felix', 'unsere_liebe_frau_im_walde_st_felix', 'unsere liebe frau im walde', 'unsere liebe frau im walde-st. felix', 'st. felix', 'senale-san felice', 'senale', 'san felice', 'deutschnonsberg'],
    name: {de: 'U. L. Frau i. W.-St. Felix', it: 'Senale-San Felice', en: 'St. Felix / Senale'},
    short: {de: 'St. Felix', it: 'San Felice', en: 'St. Felix'},
    worldUrl: 'demo/st_felix-welt.json', siteUrl: 'demo/st_felix-site.json', E: 663476, N: 5150953, g: 'burggrafenamt',
  },
  plaus: {
    id: 'plaus', aliases: ['plaus', 'totentanz'],
    name: {de: 'Plaus', it: 'Plaus', en: 'Plaus'},
    short: {de: 'Plaus', it: 'Plaus', en: 'Plaus'},
    worldUrl: 'demo/plaus-welt.json', siteUrl: 'demo/plaus-site.json', E: 656196, N: 5169026, g: 'burggrafenamt',
  },
  kuens: {
    id: 'kuens', aliases: ['kuens', 'caines', 'ungerichthof'],
    name: {de: 'Kuens', it: 'Caines', en: 'Kuens / Caines'},
    short: {de: 'Kuens', it: 'Caines', en: 'Kuens'},
    worldUrl: 'demo/kuens-welt.json', siteUrl: 'demo/kuens-site.json', E: 665857, N: 5174055, g: 'burggrafenamt',
  },
  laurein: {
    id: 'laurein', aliases: ['laurein', 'lauregno', 'lauréin'],
    name: {de: 'Laurein', it: 'Lauregno', en: 'Laurein / Lauregno'},
    short: {de: 'Laurein', it: 'Lauregno', en: 'Laurein'},
    worldUrl: 'demo/laurein-welt.json', siteUrl: 'demo/laurein-site.json', E: 658353, N: 5146604, g: 'burggrafenamt',
  },
  proveis: {
    id: 'proveis', aliases: ['proveis', 'proves', 'proés'],
    name: {de: 'Proveis', it: 'Proves', en: 'Proveis / Proves'},
    short: {de: 'Proveis', it: 'Proves', en: 'Proveis'},
    worldUrl: 'demo/proveis-welt.json', siteUrl: 'demo/proveis-site.json', E: 655248, N: 5149082, g: 'burggrafenamt',
  },
};

export function demoFor(key) {
  if (!key) return null;
  const k = String(key).trim().toLowerCase();
  const list = Object.values(DEMOS);
  return list.find(d => d.id === k) || list.find(d => d.aliases.includes(k)) || null;
}

let muniPromise = null;
export function loadGemeinden() {
  if (!muniPromise) {
    muniPromise = fetch('data/gemeinden.json').then(r => r.json()).then(list => {
      for (const m of list) {
        const town = demoFor(m.id);
        if (town) m.demo = town.id;
      }
      return list;
    });
  }
  return muniPromise;
}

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
  const list = await loadGemeinden().catch(() => []);
  return list
    .map(m => ({m, d: Math.hypot(m.E - E, m.N - N), dx: m.E - E, dz: N - m.N}))
    .filter(x => x.d > 2200)
    .sort((a, b) => a.d - b.d)
    .slice(0, count);
}

// Build a clean live-exploration bundle for any coordinate in South Tyrol (Today real 3D mode)
export function exploreBundle({name, school = '', E, N, lang = 'de'}) {
  const label = name || {de: 'Südtirol', it: 'Alto Adige', en: 'South Tyrol'}[lang] || 'Südtirol';
  const sub = {
    de: 'Echter Ort heute (OpenStreetMap & Land Südtirol) – bereit für eure Ideen für 2050',
    it: 'Luogo reale oggi (OpenStreetMap e Provincia di Bolzano) – pronto per le vostre idee 2050',
    en: 'Real place today (OpenStreetMap & South Tyrol) – ready for your 2050 ideas',
  }[lang];
  return {
    lang,
    exploreOnly: true,
    place: {name: label, school, region: 'South Tyrol (Alps)', E: Math.round(E), N: Math.round(N), realMap: true},
    plan: {
      title: label, tagline: sub, summary: sub,
      setting: {terrain: 'valley', river: true, lake: false, size: 'town', season: 'summer', weather: 'sunny'},
      streets: {car_level: 'some', car_free_center: false, tram: false, cable_car: false, bike_paths: false, e_buses: false},
      districts: [{id: 'd1', name: label, kind: 'center', direction: 'center', size: 'medium', features: [], description: sub, anchor: null}],
      places: [], changes: [], energy: [], tour: [], voices: [], tensions: [], missing: [],
    },
  };
}

// Tiny IndexedDB cache for live-fetched South Tyrol sites & WCS terrain grids (50 m grid cell)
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
    req.onsuccess = () => { const db = req.result; db.onversionchange = () => db.close(); res(db); };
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
  const [d, far] = Object.values(DEMOS).map(d => [d, Math.hypot(d.E - E, d.N - N)]).sort((a, b) => a[1] - b[1])[0];
  if (far > reach) return null;
  const [{moveSite}, r] = await Promise.all([import('./geo.js'), fetch(d.siteUrl)]);
  return r.ok ? attachSpots(moveSite(await r.json(), E, N, schoolName)) : null;
}

// Layered live site fetch for any spot in South Tyrol:
// 0. Exactly the middle of a shipped map -> 1. Browser IndexedDB cache -> 2. Classroom server /api/site cache -> 3. Direct Overpass + WCS
export const loadLiveSite = async (E, N, opts) => attachSpots(await liveSite(E, N, opts));
async function liveSite(E, N, {schoolName = null, onStep} = {}) {
  const shipped = await shippedSite(E, N, {reach: 1, schoolName}).catch(() => null);
  if (shipped) return shipped;
  const {loadStudyArea, inStudyArea} = await import('./terrain.js');
  if (!inStudyArea(await loadStudyArea(), E, N)) return null;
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
