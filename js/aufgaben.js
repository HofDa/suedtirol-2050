// The words for the discovery walk: what kinds of places there are, small tasks
// for different school subjects, the question that leads on to 2050, and example
// strategies for the example worlds. Tasks only ask pupils to look, measure,
// draw and ask around; they claim nothing about a place that nobody checked.
import {FAMILY} from './entdecken.js';
import {placeName} from './heisskuehl.js';
import {pick, lang} from './texts.js';

const T = (de, it, en) => ({de, it, en});

// The example class in a 2050 plan does not locate a school on today's map.
// All fieldwork views take the origin from the same site as the walk.
const START = T('Start', 'Partenza', 'Start'), SCHOOL = T('Schule', 'Scuola', 'School');
export function walkStart(site) {
  const name = typeof site?.school?.n === 'string' ? site.school.n.trim() : '';
  return name ? {name, icon: 'school', label: pick(SCHOOL), distance: 'away'}
    : {name: '', icon: 'flag', label: pick(START), distance: 'awayStart'};
}

// ---------- kinds of places ----------
const GREEN = '#3f8f3a', BLUE = '#2f86c5', OLD = '#a8643a', TECH = '#66788a', STONE = '#8a7a5c';
export const KINDS = {
  tree: ['tree', GREEN, T('Baum, Naturdenkmal', 'Albero, monumento naturale', 'Tree, natural monument')],
  grove: ['broadleaf', GREEN, T('Naturdenkmal', 'Monumento naturale', 'Natural monument')],
  water: ['water', BLUE, T('Gewässer, Naturdenkmal', 'Acqua, monumento naturale', 'Water, natural monument')],
  wet: ['reeds', BLUE, T('Feuchtgebiet, Naturdenkmal', 'Zona umida, monumento naturale', 'Wetland, natural monument')],
  rock: ['boulder', STONE, T('Gestein, Naturdenkmal', 'Roccia, monumento naturale', 'Rock, natural monument')],
  church: ['church', OLD, T('Kirche', 'Chiesa', 'Church')],
  chapel: ['church', OLD, T('Kapelle', 'Cappella', 'Chapel')],
  monastery: ['worship', OLD, T('Kloster', 'Convento', 'Monastery')],
  castle: ['castle', OLD, T('Burg oder Schloss', 'Castello', 'Castle')],
  fort: ['gate', OLD, T('Tor, Turm oder Mauer', 'Porta, torre o mura', 'Gate, tower or wall')],
  manor: ['landmark', OLD, T('Ansitz', 'Residenza storica', 'Manor house')],
  house: ['home', OLD, T('Historisches Haus', 'Casa storica', 'Historic house')],
  inn: ['inn', OLD, T('Historisches Gasthaus', 'Locanda storica', 'Historic inn')],
  public: ['hall', OLD, T('Öffentliches Gebäude', 'Edificio pubblico', 'Public building')],
  garden: ['garden', GREEN, T('Garten oder Pavillon', 'Giardino o padiglione', 'Garden or pavilion')],
  sight: ['star', OLD, T('Sehenswürdigkeit', 'Attrazione', 'Sight')],
  farm: ['barn', OLD, T('Historischer Hof', 'Maso storico', 'Historic farm')],
  mill: ['watermill', TECH, T('Altes Handwerk und Technik', 'Antichi mestieri e tecnica', 'Old crafts and technology')],
  wayside: ['church', OLD, T('Bildstock oder Kreuz', 'Edicola o croce', 'Wayside shrine or cross')],
  memorial: ['monument', OLD, T('Denkmal', 'Monumento', 'Memorial')],
  fountain: ['fountain', BLUE, T('Brunnen', 'Fontana', 'Fountain')],
  bridge: ['bridge', TECH, T('Brücke', 'Ponte', 'Bridge')],
  station: ['rail', TECH, T('Bahnhof oder Seilbahn', 'Stazione o funivia', 'Station or cable car')],
  museum: ['museum', OLD, T('Museum', 'Museo', 'Museum')],
  hot: ['sun', '#b8730a', T('Zum Vergleichen, wahrscheinlich heiß', 'Da confrontare, probabilmente caldo', 'To compare, probably hot')],
  cool: ['shade', '#23807c', T('Zum Vergleichen, wahrscheinlich kühl', 'Da confrontare, probabilmente fresco', 'To compare, probably cool')],
  viewpoint: ['view', GREEN, T('Aussichtspunkt', 'Punto panoramico', 'Viewpoint')],
};
export const kindOf = s => { const [e, c, name] = KINDS[s.k] || KINDS.sight; return {e, c, name}; };

const SPECIES = {
  sequoia: T('Mammutbaum', 'Sequoia', 'Sequoia'), cedar: T('Zeder', 'Cedro', 'Cedar'), horsechestnut: T('Rosskastanie', 'Ippocastano', 'Horse chestnut'), chestnut: T('Edelkastanie', 'Castagno', 'Sweet chestnut'), walnut: T('Walnuss', 'Noce', 'Walnut'),
  lime: T('Linde', 'Tiglio', 'Lime tree'), oak: T('Eiche', 'Quercia', 'Oak'), hophornbeam: T('Hopfenbuche', 'Carpino nero', 'Hop hornbeam'), beech: T('Buche', 'Faggio', 'Beech'), ash: T('Esche', 'Frassino', 'Ash'), maple: T('Ahorn', 'Acero', 'Maple'),
  larch: T('Lärche', 'Larice', 'Larch'), stonepine: T('Zirbe', 'Cirmolo', 'Swiss stone pine'), pine: T('Föhre (Kiefer)', 'Pino', 'Pine'), spruce: T('Fichte', 'Abete rosso', 'Spruce'), fir: T('Tanne', 'Abete bianco', 'Fir'), yew: T('Eibe', 'Tasso', 'Yew'),
  elm: T('Ulme', 'Olmo', 'Elm'), plane: T('Platane', 'Platano', 'Plane tree'), robinia: T('Robinie', 'Robinia', 'Robinia'), cypress: T('Zypresse', 'Cipresso', 'Cypress'), juniper: T('Wacholder', 'Ginepro', 'Juniper'), poplar: T('Pappel', 'Pioppo', 'Poplar'),
  pear: T('Birnbaum', 'Pero', 'Pear tree'), cherry: T('Kirschbaum', 'Ciliegio', 'Cherry tree'), apple: T('Apfelbaum', 'Melo', 'Apple tree'), nettle: T('Zürgelbaum', 'Bagolaro', 'Hackberry'), vine: T('Weinrebe', 'Vite', 'Grapevine'), service: T('Speierling', 'Sorbo domestico', 'Service tree'),
  araucaria: T('Araukarie', 'Araucaria', 'Araucaria'), ginkgo: T('Ginkgo', 'Ginkgo', 'Ginkgo'), magnolia: T('Magnolie', 'Magnolia', 'Magnolia'), mulberry: T('Maulbeerbaum', 'Gelso', 'Mulberry'), sophora: T('Schnurbaum', 'Sofora', 'Pagoda tree'), hazel: T('Baumhasel', 'Nocciolo turco', 'Turkish hazel'),
  willow: T('Weide', 'Salice', 'Willow'), birch: T('Birke', 'Betulla', 'Birch'), tulip: T('Tulpenbaum', 'Liriodendro', 'Tulip tree'), olive: T('Olivenbaum', 'Olivo', 'Olive tree'), camphor: T('Kampferbaum', 'Canforo', 'Camphor tree'), eucalyptus: T('Eukalyptus', 'Eucalipto', 'Eucalyptus'),
  paulownia: T('Blauglockenbaum', 'Paulownia', 'Paulownia'), catalpa: T('Trompetenbaum', 'Catalpa', 'Catalpa'), palm: T('Palme', 'Palma', 'Palm'),
};
export const spotName = (s, l = lang) => s.a ? placeName(s, l) : l === 'it' && s.it || s.n;
export const speciesName = s => SPECIES[s.sp] ? pick(SPECIES[s.sp]) : '';
export const LIVED_IN = new Set(['farm', 'house', 'inn', 'manor', 'mill', 'castle']);

// "1763" | "~1500" | "18c", and "protected since"
const DATED = {year: T('datiert {y}', 'datato {y}', 'dated {y}'), about: T('um {y}', 'intorno al {y}', 'around {y}'), century: T('{y}. Jahrhundert', '{r} secolo', '{y}{th} century'), since: T('unter Schutz seit {y}', 'tutelato dal {y}', 'protected since {y}')};
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII', 'XVIII', 'XIX', 'XX', 'XXI'];
export function dating(s) {
  const out = [], d = s.d || '';
  if (d.endsWith('c')) { const n = parseInt(d, 10); out.push(pick(DATED.century).replace('{y}', n).replace('{r}', ROMAN[n] || n).replace('{th}', n === 21 ? 'st' : 'th')); }
  else if (d) out.push(pick(d[0] === '~' ? DATED.about : DATED.year).replace('{y}', d.replace('~', '')));
  if (s.y) out.push(pick(DATED.since).replace('{y}', s.y));
  return out;
}

// ---------- tasks ----------
const BIO = T('Biologie', 'Scienze', 'Biology'), MAT = T('Mathematik', 'Matematica', 'Maths'), GES = T('Geschichte', 'Storia', 'History'), KUN = T('Kunst', 'Arte', 'Art'), GEO = T('Geografie', 'Geografia', 'Geography'), PHY = T('Physik', 'Fisica', 'Physics'), SPR = T('Sprachen', 'Lingue', 'Languages'), TEC = T('Technik', 'Tecnica', 'Technology'), GEM = T('Zusammenleben', 'Convivenza', 'Living together');
// per family: [subject, task], then `ask`: the question that leads to 2050
export const TASKS = {
  tree: {do: [
    [BIO, T('Schaut euch Rinde, Blätter oder Nadeln und Früchte genau an. Sucht am Boden etwas davon und zeichnet es ab.', 'Osservate bene corteccia, foglie o aghi e frutti. Cercatene qualcuno a terra e disegnatelo.', 'Look closely at the bark, the leaves or needles and the fruit. Find some of it on the ground and draw it.')],
    [MAT, T('Messt mit einer Schnur den Umfang des Stammes. Teilt ihn durch 3,14, dann habt ihr die Dicke.', 'Misurate con uno spago la circonferenza del tronco. Dividetela per 3,14 e avrete il diametro.', 'Measure around the trunk with a string. Divide by 3.14 to get how thick it is.')],
    [MAT, T('Wie hoch ist der Baum? Haltet einen armlangen Stock senkrecht am gestreckten Arm und geht zurück, bis er den Baum genau verdeckt. So weit, wie ihr dann weg steht, so hoch ist er.', 'Quanto è alto l’albero? Tenete dritto, a braccio teso, un bastone lungo come il braccio e arretrate finché copre esattamente l’albero. La distanza dall’albero è la sua altezza.', 'How tall is the tree? Hold a stick as long as your arm upright at arm’s length and step back until it exactly covers the tree. Your distance from the tree is its height.')],
    [SPR, T('Was hat dieser Baum schon alles erlebt? Schreibt drei Sätze aus seiner Sicht.', 'Che cosa ha già visto questo albero? Scrivete tre frasi dal suo punto di vista.', 'What has this tree lived through? Write three sentences from its point of view.')],
  ], ask: T('Messt die Temperatur im Schatten des Baumes und in der Sonne auf dem Asphalt. Wo im Ort fehlt so ein Schatten?', 'Misurate la temperatura all’ombra dell’albero e al sole sull’asfalto. Dove manca in paese un’ombra così?', 'Measure the temperature in the shade of the tree and on asphalt in the sun. Where does your place lack shade like this?')},
  nature: {do: [
    [BIO, T('Seid zwei Minuten ganz still. Welche Tiere und Pflanzen seht und hört ihr? Macht eine Strichliste.', 'State in silenzio per due minuti. Quali animali e piante vedete e sentite? Fate una lista con le crocette.', 'Be quiet for two minutes. Which animals and plants do you see and hear? Keep a tally.')],
    [KUN, T('Sucht fünf verschiedene Grüntöne und mischt sie mit Farbstiften nach.', 'Cercate cinque verdi diversi e ricreateli con le matite colorate.', 'Find five different greens and mix them with coloured pencils.')],
    [SPR, T('Warum ist dieser Platz geschützt? Schreibt ein Schild, das es in zwei Sätzen erklärt.', 'Perché questo luogo è protetto? Scrivete un cartello che lo spieghi in due frasi.', 'Why is this spot protected? Write a sign that explains it in two sentences.')],
  ], ask: T('Was passiert hier, wenn es im Sommer wochenlang nicht regnet? Was könnte der Ort tun, damit diese Natur bleibt?', 'Che cosa succede qui se d’estate non piove per settimane? Che cosa può fare il paese per conservare questa natura?', 'What happens here when it does not rain for weeks in summer? What could your place do so that this nature stays?')},
  water: {do: [
    [GEO, T('Woher kommt dieses Wasser, und wohin geht es? Zeichnet seinen Weg auf eure Karte.', 'Da dove viene quest’acqua e dove va? Disegnate il suo percorso sulla vostra mappa.', 'Where does this water come from, and where does it go? Draw its way on your map.')],
    [BIO, T('Welche Tiere und Pflanzen leben am Wasser? Sucht Spuren am Ufer, ohne etwas mitzunehmen.', 'Quali animali e piante vivono vicino all’acqua? Cercate tracce sulla riva senza portare via niente.', 'Which animals and plants live by the water? Look for traces on the bank without taking anything.')],
    [PHY, T('Messt die Lufttemperatur direkt am Wasser und hundert Schritte weiter weg. Gibt es einen Unterschied?', 'Misurate la temperatura dell’aria vicino all’acqua e cento passi più in là. C’è una differenza?', 'Measure the air temperature right by the water and a hundred steps away. Is there a difference?')],
  ], ask: T('Bei Starkregen kommt viel Wasser auf einmal, in trockenen Sommern wenig. Wie kann euer Ort mit beidem umgehen?', 'Con le piogge forti arriva molta acqua in una volta, nelle estati secche poca. Come può il paese affrontare entrambe le cose?', 'Heavy rain brings a lot of water at once, dry summers bring little. How can your place cope with both?')},
  rock: {do: [
    [GEO, T('Beschreibt den Stein: Farbe, Körner, Schichten, rau oder glatt. Legt ein Papier darauf und reibt mit dem Bleistift einen Abdruck.', 'Descrivete la roccia: colore, grani, strati, ruvida o liscia. Appoggiate un foglio e ricavate un’impronta strofinando con la matita.', 'Describe the rock: colour, grains, layers, rough or smooth. Put paper on it and rub a print with your pencil.')],
    [GEO, T('Was hat diesen Ort geformt: Wasser, Eis, Feuer oder Wind? Stellt eine Vermutung auf und prüft sie später nach.', 'Che cosa ha formato questo luogo: acqua, ghiaccio, fuoco o vento? Fate un’ipotesi e verificatela dopo.', 'What shaped this spot: water, ice, fire or wind? Make a guess and check it later.')],
    [SPR, T('Wie würde der Stein einem Menschen die Zeit erklären? Schreibt ein kurzes Gespräch.', 'Come spiegherebbe la roccia il tempo a una persona? Scrivete un breve dialogo.', 'How would the rock explain time to a human? Write a short conversation.')],
  ], ask: T('Fasst einen Stein in der Sonne und einen im Schatten an. Wo im Ort heizen sich Stein und Asphalt stark auf, und was hilft dagegen?', 'Toccate una pietra al sole e una all’ombra. Dove in paese pietra e asfalto si scaldano molto e che cosa aiuta?', 'Touch a stone in the sun and one in the shade. Where in your place do stone and asphalt heat up most, and what helps?')},
  church: {do: [
    [GES, T('Sucht eine Jahreszahl, eine Inschrift oder ein Wappen. Was verrät euch der Fund?', 'Cercate una data, un’iscrizione o uno stemma. Che cosa vi racconta?', 'Look for a year, an inscription or a coat of arms. What does it tell you?')],
    [KUN, T('Zeichnet den Turm oder ein Fenster. Sind die Bögen rund oder spitz?', 'Disegnate il campanile o una finestra. Gli archi sono tondi o a punta?', 'Draw the tower or a window. Are the arches round or pointed?')],
    [GEM, T('Wann kommen hier Menschen zusammen, früher und heute? Welche anderen Treffpunkte hat der Ort?', 'Quando si riuniscono qui le persone, ieri e oggi? Quali altri punti d’incontro ha il paese?', 'When do people come together here, in the past and today? Which other meeting places are there?')],
  ], ask: T('Dicke Mauern bleiben im Sommer lange kühl. Wer im Ort bräuchte an heißen Tagen einen kühlen Raum, und wo könnte er sein?', 'I muri spessi restano freschi a lungo d’estate. Chi in paese avrebbe bisogno di una stanza fresca nei giorni caldi e dove potrebbe essere?', 'Thick walls stay cool for a long time in summer. Who in your place would need a cool room on hot days, and where could it be?')},
  castle: {do: [
    [GES, T('Warum steht das Gebäude genau hier? Was konnte man von hier aus sehen, schützen oder zeigen?', 'Perché l’edificio si trova proprio qui? Che cosa si poteva vedere, proteggere o mostrare da qui?', 'Why does the building stand exactly here? What could you see, protect or show from this spot?')],
    [MAT, T('Geht außen entlang, so weit ihr dürft, und zählt eure Schritte. Wie lang ist die Mauer in Metern?', 'Camminate lungo l’esterno, fin dove è permesso, e contate i passi. Quanti metri è lungo il muro?', 'Walk along the outside as far as you are allowed and count your steps. How long is the wall in metres?')],
    [SPR, T('Erfindet eine kurze Sage, die an diesem Ort spielt.', 'Inventate una breve leggenda ambientata qui.', 'Make up a short legend set at this place.')],
  ], ask: T('Womit wurde so ein Haus früher geheizt, womit heute? Wie bleibt es warm, ohne dass man es dem Haus ansieht?', 'Con che cosa si scaldava una casa così una volta e con che cosa oggi? Come può restare calda senza rovinarne l’aspetto?', 'What was a house like this heated with in the past, and what with today? How can it stay warm without spoiling how it looks?')},
  house: {do: [
    [GES, T('Wer hat hier früher gewohnt oder gearbeitet? Fragt jemanden, der den Ort schon lange kennt.', 'Chi abitava o lavorava qui una volta? Chiedete a qualcuno che conosce il paese da tanto tempo.', 'Who used to live or work here? Ask someone who has known the place for a long time.')],
    [KUN, T('Sucht eine Einzelheit, die euch gefällt: eine Tür, ein Schild, einen Erker. Zeichnet nur sie.', 'Cercate un dettaglio che vi piace: una porta, un’insegna, un bovindo. Disegnate solo quello.', 'Find one detail you like: a door, a sign, a bay window. Draw only that.')],
    [SPR, T('Welche Sprachen und alten Wörter findet ihr auf Schildern in der Nähe?', 'Quali lingue e parole antiche trovate sulle insegne qui vicino?', 'Which languages and old words do you find on signs nearby?')],
  ], ask: T('Dieses Haus wird schon sehr lange genutzt. Welche leeren oder alten Gebäude im Ort könnte man wieder nutzen, statt neu zu bauen?', 'Questa casa viene usata da moltissimo tempo. Quali edifici vuoti o vecchi del paese si potrebbero riusare invece di costruirne di nuovi?', 'This house has been in use for a very long time. Which empty or old buildings in your place could be used again instead of building new ones?')},
  farm: {do: [
    [TEC, T('Aus welchen Materialien ist der Hof gebaut? Was davon könnte aus der Nähe stammen?', 'Con quali materiali è costruito il maso? Quali potrebbero venire da vicino?', 'What materials is the farm built from? Which of them could come from nearby?')],
    [GEO, T('Bestimmt mit Sonne oder Kompass, in welche Richtung die meisten Fenster schauen. Warum wohl?', 'Con il sole o la bussola scoprite verso dove guardano quasi tutte le finestre. Perché?', 'Use the sun or a compass to find out which way most windows face. Why might that be?')],
    [KUN, T('Zeichnet Haus, Stall und Felder von oben, wie auf einer Karte.', 'Disegnate casa, stalla e campi dall’alto, come su una mappa.', 'Draw the house, barn and fields from above, like on a map.')],
  ], ask: T('Was wächst hier? Was ändert sich für die Höfe, wenn die Sommer heißer und trockener werden, und wie könnt ihr helfen?', 'Che cosa cresce qui? Che cosa cambia per i masi se le estati diventano più calde e secche, e come potete aiutare?', 'What grows here? What changes for the farms when summers get hotter and drier, and how can you help?')},
  mill: {do: [
    [TEC, T('Welche Kraft hat hier gearbeitet: Wasser, Feuer, Tiere, Menschen oder Strom? Sucht Spuren davon.', 'Quale forza lavorava qui: acqua, fuoco, animali, persone o elettricità? Cercatene le tracce.', 'Which power did the work here: water, fire, animals, people or electricity? Look for traces.')],
    [GES, T('Was wurde hier hergestellt oder gemacht? Wer macht das heute, und wo?', 'Che cosa si produceva o si faceva qui? Chi lo fa oggi, e dove?', 'What was made or done here? Who does that today, and where?')],
    [PHY, T('Baut in der Klasse ein kleines Wasserrad aus Korken und Karton. Was macht es schneller?', 'Costruite in classe una piccola ruota ad acqua con tappi e cartone. Che cosa la rende più veloce?', 'Build a small water wheel from corks and card in class. What makes it faster?')],
  ], ask: T('Welche Energie steckt heute in eurem Ort: Sonne, Wasser, Holz, Wind? Wo könnte er selbst mehr davon gewinnen?', 'Quale energia c’è oggi nel vostro paese: sole, acqua, legno, vento? Dove potrebbe produrne di più?', 'Which energy is there in your place today: sun, water, wood, wind? Where could it make more of its own?')},
  sign: {do: [
    [GES, T('Wofür oder für wen wurde das aufgestellt? Sucht Namen, Zahlen und Zeichen.', 'Per che cosa o per chi è stato messo qui? Cercate nomi, numeri e simboli.', 'What or who was this put up for? Look for names, numbers and symbols.')],
    [KUN, T('Zeichnet das Bild oder die Figur ab. Welche Gefühle zeigt sie?', 'Disegnate l’immagine o la figura. Quali emozioni mostra?', 'Draw the picture or figure. Which feelings does it show?')],
    [GEM, T('Wer kommt heute noch hierher? Wen würdet ihr fragen, um mehr zu erfahren?', 'Chi viene ancora qui oggi? A chi chiedereste per saperne di più?', 'Who still comes here today? Whom would you ask to find out more?')],
  ], ask: T('Woran sollen sich die Menschen im Jahr 2100 erinnern, wenn sie an euch denken? Welches Zeichen stellt ihr dafür auf?', 'Che cosa dovranno ricordare di voi le persone nel 2100? Quale segno lasciate?', 'What should people in the year 2100 remember when they think of you? Which sign would you put up for it?')},
  fountain: {do: [
    [MAT, T('Stoppt, wie lange es dauert, bis eine Flasche voll ist. Wie viele Liter sind das in einer Stunde?', 'Cronometrate quanto ci vuole a riempire una bottiglia. Quanti litri sono in un’ora?', 'Time how long it takes to fill a bottle. How many litres is that in an hour?')],
    [GES, T('Wer holte hier früher Wasser, und wofür? Fragt ältere Menschen.', 'Chi veniva a prendere l’acqua qui una volta, e per che cosa? Chiedete agli anziani.', 'Who used to fetch water here, and what for? Ask older people.')],
    [KUN, T('Hört dem Wasser zu und malt das Geräusch: Welche Linien und Farben passen?', 'Ascoltate l’acqua e dipingete il suono: quali linee e colori ci stanno bene?', 'Listen to the water and paint the sound: which lines and colours fit?')],
  ], ask: T('Trinken, abkühlen, sich treffen: Wo im Ort fehlt ein Brunnen?', 'Bere, rinfrescarsi, incontrarsi: dove manca una fontana in paese?', 'Drinking, cooling down, meeting: where does your place need a fountain?')},
  bridge: {do: [
    [TEC, T('Was trägt die Brücke: ein Bogen, Balken oder Seile? Baut sie mit Papier nach und testet, wie viel sie hält.', 'Che cosa regge il ponte: un arco, travi o cavi? Rifatelo con la carta e provate quanto tiene.', 'What holds the bridge: an arch, beams or cables? Build it from paper and test how much it carries.')],
    [MAT, T('Zählt zehn Minuten lang vom sicheren Rand aus: Wie viele gehen, radeln, fahren hinüber? Macht ein Diagramm.', 'Contate per dieci minuti, da un punto sicuro: quanti passano a piedi, in bici, in auto? Fate un grafico.', 'From a safe spot, count for ten minutes: how many walk, cycle or drive across? Make a chart.')],
    [GES, T('Wie kamen die Menschen hinüber, als es die Brücke noch nicht gab?', 'Come attraversavano le persone quando il ponte non c’era?', 'How did people get across before there was a bridge?')],
  ], ask: T('Was passiert hier, wenn nach Starkregen viel Wasser kommt? Wie schützt sich der Ort?', 'Che cosa succede qui quando dopo forti piogge arriva molta acqua? Come si protegge il paese?', 'What happens here when a lot of water comes after heavy rain? How does your place protect itself?')},
  station: {do: [
    [MAT, T('Schaut auf den Fahrplan: Wie oft in der Stunde geht es los? Wie weit kommt ihr in 60 Minuten?', 'Guardate l’orario: quante partenze ci sono in un’ora? Fin dove arrivate in 60 minuti?', 'Look at the timetable: how many departures are there in an hour? How far can you get in 60 minutes?')],
    [GES, T('Was hat sich im Ort verändert, seit es diese Verbindung gibt? Fragt nach.', 'Che cosa è cambiato in paese da quando c’è questo collegamento? Chiedete in giro.', 'What has changed in your place since this connection has existed? Ask around.')],
    [GEM, T('Wer könnte die Station schwer erreichen oder benutzen? Sucht Stufen, enge Stellen, fehlende Schilder.', 'Chi potrebbe avere difficoltà a raggiungere o usare la stazione? Cercate gradini, passaggi stretti, cartelli mancanti.', 'Who might find the station hard to reach or use? Look for steps, narrow spots, missing signs.')],
  ], ask: T('Zählt zehn Minuten, wer zu Fuß, mit dem Rad, Bus oder Auto kommt. Was müsste sich ändern, damit mehr ohne Auto kommen?', 'Contate per dieci minuti chi arriva a piedi, in bici, in autobus o in auto. Che cosa dovrebbe cambiare perché più persone vengano senza auto?', 'Count for ten minutes who arrives on foot, by bike, bus or car. What would have to change for more people to come without a car?')},
  museum: {do: [
    [GES, T('Sucht einen Gegenstand, den heute niemand mehr benutzt. Was hat ihn ersetzt?', 'Cercate un oggetto che oggi non usa più nessuno. Che cosa lo ha sostituito?', 'Find an object nobody uses any more. What has replaced it?')],
    [SPR, T('Sucht euch ein Stück aus und erzählt es den anderen, ohne seinen Namen zu sagen.', 'Scegliete un oggetto e descrivetelo agli altri senza dirne il nome.', 'Pick one object and describe it to the others without saying its name.')],
    [KUN, T('Zeichnet ein Plakat, das andere neugierig auf dieses Museum macht.', 'Disegnate un manifesto che faccia venire voglia di visitare questo museo.', 'Draw a poster that makes others curious about this museum.')],
  ], ask: T('Welcher Gegenstand von heute soll 2050 hier stehen, weil ihn niemand mehr braucht?', 'Quale oggetto di oggi dovrebbe stare qui nel 2050 perché non serve più a nessuno?', 'Which object from today should be on show here in 2050 because nobody needs it any more?')},
  view: {do: [
    [GEO, T('Zeichnet von links nach rechts, was ihr seht: Berge, Wald, Felder, Häuser, Straßen.', 'Disegnate da sinistra a destra quello che vedete: montagne, bosco, campi, case, strade.', 'Draw from left to right what you see: mountains, forest, fields, houses, roads.')],
    [MAT, T('Schätzt: Welcher Teil von dem, was ihr seht, ist grün, welcher ist gebaut? Schreibt es als Bruch.', 'Stimate: quale parte di quello che vedete è verde e quale costruita? Scrivetelo come frazione.', 'Estimate: which part of what you see is green, and which is built up? Write it as a fraction.')],
    [SPR, T('Beschreibt den Blick für jemanden, der ihn nicht sehen kann.', 'Descrivete il panorama a qualcuno che non può vederlo.', 'Describe the view for someone who cannot see it.')],
  ], ask: T('Wo ist es im Sommer wohl am heißesten, wo gibt es Schatten? Sucht drei Stellen, die sich ändern sollen.', 'Dove farà più caldo d’estate e dove c’è ombra? Cercate tre punti che dovrebbero cambiare.', 'Where is it probably hottest in summer, and where is there shade? Pick three spots that should change.')},
};
// the hot and the cool place get the same tasks, or their results could not be compared
const MEASURE = [
    [PHY, T('Messt zuerst die Luft: Haltet das Thermometer auf Brusthöhe in euren Schatten und wartet zwei Minuten. Legt es dann zwei Minuten auf den Boden.', 'Misurate prima l’aria: tenete il termometro all’altezza del petto, nella vostra ombra, e aspettate due minuti. Poi appoggiatelo a terra per due minuti.', 'Measure the air first: hold the thermometer at chest height in your own shadow and wait two minutes. Then lay it on the ground for two minutes.')],
    [MAT, T('Schaut euch zehn Schritte weit um und schätzt: Wie viele von zehn Teilen des Bodens sind Asphalt, Beton oder Stein? Wie viele liegen im Schatten?', 'Guardatevi intorno per dieci passi e stimate: quante parti su dieci del suolo sono asfalto, cemento o pietra? Quante sono all’ombra?', 'Look around within ten steps and estimate: how many tenths of the ground are asphalt, concrete or stone? How many tenths are in the shade?')],
    [GEM, T('Zählt die Sitzplätze im Schatten. Wo könnten kleine Kinder und ältere Menschen hier an einem heißen Tag warten?', 'Contate i posti a sedere all’ombra. Dove potrebbero aspettare qui i bambini piccoli e gli anziani in una giornata calda?', 'Count the seats in the shade. Where could small children and older people wait here on a hot day?')],
];
TASKS.hot = {do: MEASURE, ask: T('Was müsste sich hier ändern, damit man auch an heißen Tagen gern bleibt?', 'Che cosa dovrebbe cambiare qui perché ci si stia volentieri anche nelle giornate calde?', 'What would have to change here so that people like to stay even on hot days?')};
TASKS.cool = {do: MEASURE, ask: T('Was hält diesen Ort kühl? Was braucht er, damit das 2050 noch so ist?', 'Che cosa mantiene fresco questo luogo? Di che cosa ha bisogno per restarlo anche nel 2050?', 'What keeps this place cool? What does it need so that this is still true in 2050?')};
export const toCompare = s => s.k === 'hot' || s.k === 'cool';
// for a second or third church, when its own tasks have all been given on this walk
const like = o => [SPR, T('Vergleicht mit der Station „{o}“: Was ist gleich, was ist anders? Sucht für einen Unterschied den Grund.', 'Confrontate con la tappa «{o}»: che cosa è uguale, che cosa è diverso? Cercate il motivo di una differenza.', 'Compare with the stop “{o}”: what is the same, what is different? Find the reason for one difference.')].map((q, i) => i ? Object.fromEntries(Object.entries(q).map(([l, text]) => [l, text.replace('{o}', spotName(o, l))])) : q);
export const ANYWHERE = [
  [KUN, T('Schließt eine Minute lang die Augen. Was hört ihr? Zeichnet die Geräusche als Karte, mit euch in der Mitte.', 'Chiudete gli occhi per un minuto. Che cosa sentite? Disegnate i suoni come una mappa, con voi al centro.', 'Close your eyes for a minute. What do you hear? Draw the sounds as a map with yourselves in the middle.')],
  [BIO, T('Wie viele verschiedene Pflanzen wachsen hier zwischen Stein und Asphalt? Zählt sie, ohne sie abzureißen.', 'Quante piante diverse crescono qui tra pietra e asfalto? Contatele senza strapparle.', 'How many different plants grow here between stone and asphalt? Count them without picking them.')],
  [MAT, T('Wer kommt in fünf Minuten vorbei: zu Fuß, mit dem Rad, mit dem Auto? Zählt vom sicheren Rand aus und zeichnet ein Diagramm.', 'Chi passa in cinque minuti: a piedi, in bici, in auto? Contate da un punto sicuro e disegnate un grafico.', 'Who passes in five minutes: on foot, by bike, by car? Count from a safe spot and draw a chart.')],
  [GEM, T('Könnte jemand mit Rollstuhl oder Kinderwagen hierher kommen? Sucht, was im Weg ist.', 'Qualcuno in sedia a rotelle o con un passeggino potrebbe arrivare qui? Cercate gli ostacoli.', 'Could someone with a wheelchair or a pram get here? Look for what is in the way.')],
];
// Two tasks for each place. stops: the places of the walk in order; along a walk no
// task comes twice, only the hot and the cool place share theirs.
export function tasksFor(spots, i, stops = null) {
  const fam = FAMILY[spots[i].k], {do: all, ask} = TASKS[fam] || TASKS.house;
  let two;
  if (stops?.includes(i) && !toCompare(spots[i])) {
    const used = new Set();
    for (const k of stops) {
      if (toCompare(spots[k])) continue; const its = TASKS[FAMILY[spots[k].k]] || TASKS.house, twin = stops.slice(0, stops.indexOf(k)).find(o => (TASKS[FAMILY[spots[o].k]] || TASKS.house) === its);
      two = its.do.filter(q => !used.has(q)).slice(0, 2);
      if (two.length < 2 && twin !== undefined && !used.has(like)) { two.push(like(spots[twin])); used.add(like); }
      for (const q of ANYWHERE) if (two.length < 2 && !used.has(q)) two.push(q);
      for (const q of its.do) if (two.length < 2 && !two.includes(q)) two.push(q); // a teacher may choose ten old houses
      for (const q of two) used.add(q); if (k === i) break;
    }
  } else {
    const nth = spots.slice(0, i).filter(s => FAMILY[s.k] === fam).length, n = all.length, first = nth * 2 % n; two = [all[first], all[(first + 1) % n]];
  }
  return {two, more: all.filter(q => !two.includes(q)), ask};
}

// ---------- example strategies ----------
// Shown only in the example worlds, marked as examples. A class works out its own.
export const EXAMPLES = {
  tree: ['🦊', T('Wasserdienst für den alten Baum', 'Turni d’acqua per il vecchio albero', 'Water duty for the old tree'), T('Lange Trockenheit setzt alten Bäumen zu.', 'La siccità mette in difficoltà i vecchi alberi.', 'Long dry spells are hard on old trees.'), T('Wenn es drei Wochen nicht regnet, sind wir dran: Jede Klasse gießt einen Abend. Das Wasser kommt vom Schuldach.', 'Se non piove per tre settimane tocca a noi: ogni classe annaffia una sera. L’acqua viene dal tetto della scuola.', 'If it does not rain for three weeks, it is our turn: each class waters for one evening. The water comes from the school roof.')],
  nature: ['🦔', T('Hier wird nicht gemäht', 'Qui non si falcia', 'No mowing here'), T('Tiere finden zu wenig Platz.', 'Gli animali trovano poco spazio.', 'Animals do not find enough space.'), T('Rund um dieses Stück Natur mähen wir nur einmal im Jahr. Wir zählen die Schmetterlinge und schreiben es der Gemeinde.', 'Attorno a questo pezzo di natura falciamo solo una volta all’anno. Contiamo le farfalle e lo scriviamo al Comune.', 'Around this bit of nature we mow only once a year. We count the butterflies and report to the municipality.')],
  water: ['🦫', T('Platz für das Wasser', 'Spazio all’acqua', 'Room for the water'), T('Starkregen kommt öfter und auf einmal.', 'Le piogge forti arrivano più spesso e tutte in una volta.', 'Heavy rain comes more often and all at once.'), T('Neben dem Wasser bleibt eine Wiese frei. Bei Starkregen darf sie überlaufen, sonst spielen wir dort.', 'Accanto all’acqua resta libero un prato. Con le piogge forti può allagarsi, altrimenti ci giochiamo.', 'A meadow next to the water stays free. In heavy rain it may flood, the rest of the time we play there.')],
  rock: ['🦎', T('Weniger Asphalt', 'Meno asfalto', 'Less asphalt'), T('Stein und Asphalt speichern die Hitze.', 'Pietra e asfalto trattengono il calore.', 'Stone and asphalt store the heat.'), T('Fühlt mal, wie heiß der Stein wird! Darum haben wir im Ort Asphalt aufgerissen und Bäume gepflanzt.', 'Sentite quanto scotta la pietra! Per questo in paese abbiamo tolto asfalto e piantato alberi.', 'Feel how hot the stone gets! That is why we tore up asphalt in our place and planted trees.')],
  church: ['🦉', T('Der kühle Raum', 'La stanza fresca', 'The cool room'), T('Hitze ist für alte und kranke Menschen gefährlich.', 'Il caldo è pericoloso per anziani e malati.', 'Heat is dangerous for old and ill people.'), T('An Hitzetagen steht hier die Tür offen. Wir holen Nachbarn ab, die allein wohnen, und bringen Wasser mit.', 'Nei giorni di caldo qui la porta è aperta. Andiamo a prendere i vicini che vivono soli e portiamo l’acqua.', 'On hot days the door is open here. We fetch neighbours who live alone and bring water.')],
  castle: ['🐻', T('Alt und trotzdem sparsam', 'Antico ma risparmioso', 'Old but thrifty'), T('Alte Häuser brauchen viel Energie zum Heizen.', 'Le case antiche consumano molta energia per il riscaldamento.', 'Old houses need a lot of energy for heating.'), T('Wir haben alle gefragt, die sich auskennen. Jetzt heizt das Haus mit Wärme aus der Erde, und man sieht nichts davon.', 'Abbiamo chiesto a tutti gli esperti. Ora la casa si scalda con il calore della terra e non si vede niente.', 'We asked everyone who knows about it. Now the house is heated with warmth from the ground, and you cannot see a thing.')],
  house: ['🐿️', T('Leere Häuser wecken', 'Svegliare le case vuote', 'Waking empty houses'), T('Neubauten brauchen Boden und Material.', 'Le nuove costruzioni consumano suolo e materiali.', 'New buildings use up land and material.'), T('Wir haben eine Liste mit allen leeren Häusern gemacht. Bevor jemand neu baut, schauen wir zuerst dort nach.', 'Abbiamo fatto una lista di tutte le case vuote. Prima di costruirne di nuove, guardiamo lì.', 'We made a list of all empty houses. Before anyone builds new, we look there first.')],
  farm: ['🐐', T('Hof und Schule helfen sich', 'Maso e scuola si aiutano', 'Farm and school help each other'), T('Trockene Sommer treffen die Höfe.', 'Le estati secche colpiscono i masi.', 'Dry summers hit the farms.'), T('Im Herbst helfen wir bei der Ernte, dafür kommt das Essen für die Schule von hier und nicht von weit her.', 'In autunno aiutiamo nel raccolto e in cambio il cibo della scuola arriva da qui e non da lontano.', 'We help with the harvest in autumn, and in return the school’s food comes from here and not from far away.')],
  mill: ['🐝', T('Strom, der uns gehört', 'Elettricità nostra', 'Power that is ours'), T('Energie aus Öl und Gas heizt das Klima auf.', 'L’energia da petrolio e gas riscalda il clima.', 'Energy from oil and gas heats up the climate.'), T('Früher trieb hier Wasser die Räder an. Heute kommt der Strom vom Dach, und alle im Ort besitzen einen Teil davon.', 'Una volta qui l’acqua muoveva le ruote. Oggi l’elettricità viene dal tetto e tutti in paese ne possiedono una parte.', 'Water used to turn the wheels here. Today the power comes from the roof, and everyone in the place owns a share.')],
  sign: ['🐦', T('Eine Bank zum Reden', 'Una panchina per parlare', 'A bench for talking'), T('Viele Entscheidungen fallen, ohne dass alle gehört werden.', 'Molte decisioni si prendono senza ascoltare tutti.', 'Many decisions are made without hearing everyone.'), T('Jeden ersten Freitag sitzt hier jemand aus der Gemeinde und hört zu. Auch uns Kindern.', 'Ogni primo venerdì qui siede qualcuno del Comune e ascolta. Anche noi bambini.', 'On the first Friday of every month someone from the municipality sits here and listens. To us children too.')],
  fountain: ['🐟', T('Trinkwasser für alle', 'Acqua per tutti', 'Drinking water for all'), T('An heißen Tagen brauchen alle Wasser und Schatten.', 'Nei giorni caldi tutti hanno bisogno di acqua e ombra.', 'On hot days everyone needs water and shade.'), T('Wir haben gemessen, wo es am heißesten ist. Genau dort stehen jetzt neue Brunnen, mit einer Bank im Schatten.', 'Abbiamo misurato dove fa più caldo. Proprio lì ora ci sono nuove fontane, con una panchina all’ombra.', 'We measured where it gets hottest. That is exactly where the new fountains are now, with a bench in the shade.')],
  bridge: ['🦡', T('Früh gewarnt', 'Avvisati in tempo', 'Warned in time'), T('Nach Starkregen steigt das Wasser schnell.', 'Dopo le piogge forti l’acqua sale in fretta.', 'After heavy rain the water rises fast.'), T('Wir lesen den Pegel ab und üben mit der Feuerwehr, wer wen anruft, wenn das Wasser steigt.', 'Leggiamo il livello dell’acqua e con i vigili del fuoco proviamo chi chiama chi quando sale.', 'We read the water level and practise with the fire brigade who calls whom when it rises.')],
  station: ['🦌', T('Ankommen ohne Auto', 'Arrivare senza auto', 'Arriving without a car'), T('Autos machen Abgase, Lärm und brauchen viel Platz.', 'Le auto fanno gas di scarico, rumore e occupano molto spazio.', 'Cars make fumes and noise and take up a lot of space.'), T('Vom Bahnhof fährt immer ein Rad oder ein kleiner Bus weiter. Der Parkplatz ist jetzt halb so groß.', 'Dalla stazione c’è sempre una bici o un piccolo autobus per proseguire. Il parcheggio ora è grande la metà.', 'There is always a bike or a small bus from the station. The car park is now half the size.')],
  museum: ['🐱', T('Reparieren statt wegwerfen', 'Riparare invece di buttare', 'Repair, don’t throw away'), T('Neue Sachen brauchen viel Energie und Material.', 'Le cose nuove richiedono molta energia e materiali.', 'New things take a lot of energy and material.'), T('Neben den alten Sachen steht jetzt eine Werkstatt. Samstags zeigen uns Ältere, wie man etwas repariert.', 'Accanto agli oggetti antichi ora c’è un’officina. Il sabato gli anziani ci insegnano a riparare le cose.', 'Next to the old things there is now a workshop. On Saturdays older people show us how to mend things.')],
  view: ['🦅', T('Schatten, wo es heiß ist', 'Ombra dove fa caldo', 'Shade where it is hot'), T('Im Ort wird es im Sommer sehr heiß.', 'D’estate in paese fa molto caldo.', 'It gets very hot in our place in summer.'), T('Von hier oben haben wir die grauen Flecken gezählt. Jedes Jahr wird einer davon grün.', 'Da quassù abbiamo contato le macchie grigie. Ogni anno una diventa verde.', 'From up here we counted the grey patches. Every year one of them turns green.')],
};
EXAMPLES.hot = ['🐞', T('Schatten statt Asphalt', 'Ombra al posto dell’asfalto', 'Shade instead of asphalt'), T('Asphalt und Stein werden in der Sonne sehr heiß.', 'Al sole asfalto e pietra diventano molto caldi.', 'Asphalt and stone get very hot in the sun.'), T('Wir haben gemessen und die Zahlen der Gemeinde gezeigt. Jetzt stehen hier Bäume, und darunter ist eine Bank.', 'Abbiamo misurato e mostrato i numeri al Comune. Ora qui ci sono alberi, e sotto c’è una panchina.', 'We measured and showed the numbers to the municipality. Now there are trees here, with a bench under them.')];
EXAMPLES.cool = ['🦋', T('Ein kühler Weg', 'Una strada fresca', 'A cool way there'), T('An heißen Tagen ist der Weg in den Schatten oft weit.', 'Nelle giornate calde l’ombra è spesso lontana.', 'On hot days the shade is often far away.'), T('Hier war es am kühlsten. Darum führt jetzt ein Weg mit Bäumen von der Schule bis hierher.', 'Qui era più fresco che altrove. Per questo ora un viale alberato porta dalla scuola fin qui.', 'It was coolest here. That is why a path with trees now leads here from the school.')];
export function exampleStrategies(spots, l = lang, max = 4) {
  const out = [], seen = new Set();
  for (const [i, s] of (spots || []).entries()) {
    const fam = FAMILY[s.k], e = EXAMPLES[fam]; if (!e || seen.has(fam) || out.length >= max) continue; seen.add(fam);
    out.push({id: 'st' + (out.length + 1), title: e[1][l], problem: e[2][l], text: e[3][l], place: null, anchor: 'h' + (i + 1), contributors: [], who: `${e[0]} ${X.example[l]}`, example: true});
  }
  return out;
}

// ---------- words of the walk ----------
export const X = {
  step1: T('1. Entdecken', '1. Scoprire', '1. Discover'), step2: T('2. Klimafit machen', '2. A prova di clima', '2. Climate-fit'),
  todaySub: T('Erst entdecken, dann klimafit machen', 'Prima scoprire, poi rendere a prova di clima', 'First discover, then make it climate-fit'),
  spots: T('Orte zum Entdecken', 'Luoghi da scoprire', 'Places to discover'), found: T('entdeckt', 'scoperti', 'discovered'),
  walk: T('Runde', 'Giro', 'Walk'), walkTitle: T('Unsere Runde durch {o}', 'Il nostro giro per {o}', 'Our walk through {o}'),
  walkInfo1: T('1 Station, {k} km, ungefähr {m} Minuten mit Aufgaben', '1 tappa, {k} km, circa {m} minuti con i compiti', '1 stop, {k} km, about {m} minutes with the tasks'),
  walkInfo: T('{n} Stationen, {k} km, ungefähr {m} Minuten mit Aufgaben', '{n} tappe, {k} km, circa {m} minuti con i compiti', '{n} stops, {k} km, about {m} minutes with the tasks'),
  safe: T('Bleibt am Rand, wo keine Autos fahren, und haltet Abstand zum Wasser.', 'Restate sul bordo, dove non passano auto, e tenetevi a distanza dall’acqua.', 'Stay at the edge, away from cars, and keep your distance from the water.'),
  short: T('Kurz, {m} min', 'Breve, {m} min', 'Short, {m} min'), long: T('Lang, {m} min', 'Lungo, {m} min', 'Long, {m} min'), own: T('Eigene, {m} min', 'Personale, {m} min', 'Your own, {m} min'), which: T('Welche Runde?', 'Quale giro?', 'Which walk?'),
  stopsEdit: T('Stationen ändern', 'Modificare le tappe', 'Change the stops'),
  stopsHow: T('Für Lehrpersonen: Hakt die Orte an, die ihr besuchen wollt. Reihenfolge, Weg und Zeit werden neu berechnet.', 'Per gli insegnanti: selezionate i luoghi da visitare. Ordine, percorso e durata vengono ricalcolati.', 'For teachers: tick the places you want to visit. The order, the route and the time are worked out again.'),
  stopNo: T('Station {i}', 'tappa {i}', 'stop {i}'), stopsNoWay: T('kein Weg gefunden', 'nessun percorso trovato', 'no route found'),
  stopsLink: T('Link zur 3D-Karte kopieren', 'Copia il link alla mappa 3D', 'Copy the link to the 3D map'), stopsCopied: T('Link kopiert', 'Link copiato', 'Link copied'),
  stopsReset: T('Vorschlag wiederherstellen', 'Ripristina la proposta', 'Go back to the suggested walk'),
  stopsKept: T('Die eigene Runde bleibt auf diesem Gerät. Mit dem Link öffnet sie sich auch auf den Geräten der Klasse.', 'Il giro personale resta su questo dispositivo. Con il link si apre anche sui dispositivi della classe.', 'Your own walk stays on this device. The link opens it on the class’s devices too.'),
  stopsLost: T('Orte aus dem Link, die es auf dieser Karte nicht gibt: {n}. Prüft die Stationen.', 'Luoghi del link che non esistono su questa mappa: {n}. Controllate le tappe.', 'Places from the link that are not on this map: {n}. Check the stops.'),
  walkCheck: T('Der Weg kommt vom Computer. Geht ihn als Lehrperson vorher ab: Verkehr, Steigung, private Wege.', 'Il percorso è calcolato dal computer. L’insegnante lo percorra prima: traffico, pendenza, strade private.', 'The route comes from the computer. Teachers, please walk it first: traffic, slopes, private paths.'),
  walkNone: T('Von hier aus konnte keine Runde berechnet werden. Sucht euch ein oder zwei Orte aus.', 'Da qui non è stato possibile calcolare un giro. Scegliete uno o due luoghi.', 'We could not find a circular walk from here. Pick one or two places to explore.'),
  more: T('Mehr Aufgaben', 'Altri compiti', 'More tasks'), start: T('Runde ansehen', 'Guarda il giro', 'See the walk'), end: T('Runde beenden', 'Termina il giro', 'End the walk'), sheet: T('Arbeitsblatt', 'Scheda', 'Worksheet'), stop: T('Station {i} von {n}', 'Tappa {i} di {n}', 'Stop {i} of {n}'), away: T('{m} m Luftlinie von der Schule', '{m} m in linea d’aria dalla scuola', '{m} m in a straight line from the school'), awayStart: T('{m} m Luftlinie vom Start', '{m} m in linea d’aria dalla partenza', '{m} m in a straight line from the start'), up: T('{h} m bergauf', '{h} m in salita', '{h} m uphill'), stairs: T('mit Treppen', 'con scale', 'with stairs'),
  here: T('Wir waren hier', 'Ci siamo stati', 'We were here'), wasHere: T('Wir waren hier', 'Ci siamo stati', 'We were here'), tasks: T('Aufgaben', 'Compiti', 'Tasks'), ask: T('Und 2050?', 'E nel 2050?', 'And in 2050?'),
  page: T('Amtliche Seite', 'Pagina ufficiale', 'Official page'), lived: T('Bitte nur von außen ansehen, hier wohnen oder arbeiten Menschen.', 'Guardate solo da fuori: qui vivono o lavorano persone.', 'Please look from the outside only, people live or work here.'),
  from: {s: T('Quelle: Autonome Provinz Bozen – Südtirol', 'Fonte: Provincia autonoma di Bolzano – Alto Adige', 'Source: Autonomous Province of Bolzano – South Tyrol'), o: T('Quelle: OpenStreetMap', 'Fonte: OpenStreetMap', 'Source: OpenStreetMap')},
  notes: T('Eure Messung', 'La vostra misurazione', 'Your measurements'), noteHere: T('Eure Notiz', 'I vostri appunti', 'Your note'),
  enter: T('Messwerte eintragen', 'Inserire le misure', 'Enter your measurements'), enterNote: T('Etwas notieren', 'Prendere nota', 'Write something down'), change: T('Ändern', 'Modifica', 'Change'),
  noticed: T('Was ist euch aufgefallen?', 'Che cosa avete notato?', 'What did you notice?'), keep: T('Speichern', 'Salva', 'Save'), drop: T('Löschen', 'Elimina', 'Delete'),
  onlyHere: T('Bitte keine Namen. Es bleibt auf diesem Gerät. Bei „Idee für diesen Ort“ und im Fragebogen könnt ihr es verwenden.', 'Niente nomi, per favore. Resta su questo dispositivo. Potete usarlo in «Idea per questo luogo» e nel questionario.', 'No names, please. It stays on this device. You can use it in “An idea for this place” and in the questionnaire.'),
  notKept: T('Dieses Gerät kann nichts speichern. Schreibt die Werte auf das Arbeitsblatt.', 'Questo dispositivo non può salvare nulla. Scrivete i valori sulla scheda.', 'This device cannot save anything. Write the values on the worksheet.'),
  range: T('Bitte eine Zahl von {a} bis {b}.', 'Inserite un numero da {a} a {b}.', 'Please enter a number from {a} to {b}.'), rangeWord: T('Bitte eine Zahl von {a} bis {b} oder kalt, lau, warm, heiß.', 'Inserite un numero da {a} a {b} oppure freddo, tiepido, caldo, bollente.', 'Please enter a number from {a} to {b}, or cold, lukewarm, warm, hot.'),
  versus: T('Verglichen mit {o}:', 'Rispetto a {o}:', 'Compared with {o}:'), warmer: T('{f} {d} °C wärmer', '{f} {d} °C in più', '{f} {d} °C warmer'), cooler: T('{f} {d} °C kühler', '{f} {d} °C in meno', '{f} {d} °C cooler'), equal: T('{f} gleich warm', '{f} stessa temperatura', '{f} the same'),
  why: T('Woran liegt das?', 'Da che cosa dipende?', 'What is the reason?'), otherWay: T('Die Karte hat es andersherum vermutet. Woran liegt das?', 'La mappa aveva ipotizzato il contrario. Da che cosa dipende?', 'The map guessed it the other way round. What is the reason?'),
  otherDay: T('Ihr habt an verschiedenen Tagen gemessen, der Vergleich ist deshalb ungenau.', 'Avete misurato in giorni diversi, quindi il confronto è impreciso.', 'You measured on different days, so the comparison is not exact.'),
  allFound: T('Alle {n} Orte entdeckt! Jetzt macht ihr den Ort klimafit.', 'Scoperti tutti i {n} luoghi! Ora rendete il paese a prova di clima.', 'All {n} places discovered! Now make your place climate-fit.'),
  hint: T('{n} besondere Orte sind markiert: Bäume, alte Häuser, Plätze. Tippt einen an.', '{n} luoghi speciali sono segnati: alberi, case antiche, piazze. Toccatene uno.', '{n} special places are marked: trees, old houses, squares. Tap one.'),
  strategies: T('Unsere Strategien', 'Le nostre strategie', 'Our strategies'), strategy: T('Strategie', 'Strategia', 'Strategy'), problem: T('Was macht dem Ort zu schaffen?', 'Che cosa mette in difficoltà il luogo?', 'What troubles this place?'), example: T('Beispiel', 'Esempio', 'Example'), today: T('So ist es heute', 'Com’è oggi', 'What it is today'),
};
export const x = (key, vars) => { let s = pick(X[key]); if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, v); return s; };
// '7 Stationen, 1,9 km, ungefähr 100 Minuten mit Aufgaben, 60 m bergauf, mit Treppen'
export const walkInfo = r => [x(r.stops.length === 1 ? 'walkInfo1' : 'walkInfo', {n: r.stops.length, k: (r.length / 1000).toLocaleString(lang, {minimumFractionDigits: 1, maximumFractionDigits: 1}), m: r.minutes}), r.up ? x('up', {h: r.up}) : '', r.stairs > 3 ? x('stairs') : ''].filter(Boolean).join(', ');
