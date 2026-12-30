// The instant builder: turns the class's answers into a world plan without any
// AI, by looking for words (German, Italian, English). It credits a child only
// with what that child wrote, notices "no wind turbines", and says so when it
// adds something nobody asked for. Claude (prompt.js) understands far more.
import {splitAnswer} from './messwerte.js';
import {catalog, nameSpots} from './geo.js';
import {checkPlan} from './plan.js';
import {usableAnswers} from './questions.js';
import {synthesize2050Plan} from './autoplan.js';

const L = (lang, de, it, en) => (lang === 'it' ? it : lang === 'en' ? en : de);

// 'rad$ / radweg / ~wiese$' -> words that start like this; $ = the word ends
// here, ~ = also inside a longer word (Blumenwiese)
const W = list => new RegExp(list.split(' / ').map(w => { const any = w[0] === '~', end = w.endsWith('$'); w = w.slice(any ? 1 : 0, end ? -1 : undefined); return `${any ? '' : '(?<!\\p{L})'}(?:${w})${end ? '(?!\\p{L})' : ''}`; }).join('|'), 'iu');

// d: district, bad: complaints this idea answers ("zu heiß"), not: words that
// mean something else, in: other words that
// count in the answer to one question, risk: dangers it helps against, wished away or not
const RULES = [
  {type: 'cooling_fountain', d: 'd1', theme: 'climate', rx: W('brunnen / trinkbrunnen / ~wasserspiel / wasser auf / nebeldusch / kühle(?!r raum) / abkühl / fontan / acqua nelle piazz / rinfresc / fountain / water on the squares / cooling'), bad: W('heiß / hitze / schwitz / caldo / afa$ / hot$ / heat'),
    name: {de: 'Wasserspiele im Zentrum', it: 'Giochi d’acqua in centro', en: 'Water play in the centre'},
    desc: {de: 'Wasser zum Trinken, Spielen und Abkühlen, mitten im Ort.', it: 'Acqua per bere, giocare e rinfrescarsi, in mezzo al paese.', en: 'Water for drinking, playing and cooling off, right in the centre.'}},
  {type: 'market', d: 'd1', theme: 'food', rx: W('bauernmarkt / wochenmarkt / markt / hofladen / frisches brot / mercat / pane fresco / farmers / market / fresh bread'),
    name: {de: 'Bauernmarkt', it: 'Mercato contadino', en: 'Farmers’ market'},
    desc: {de: 'Brot, Käse, Obst und Gemüse von den Höfen in der Nähe.', it: 'Pane, formaggio, frutta e verdura dei masi vicini.', en: 'Bread, cheese, fruit and vegetables from farms nearby.'}},
  {type: 'stage', d: 'd1', theme: 'culture', rx: W('fest$ / feste$ / dorffest / straßenfest / musik / konzert / bühne / theater / kino$ / festa$ / feste$ / musica / concert / palco / teatro / cinema / festival / party / stage / theatre / music$'),
    name: {de: 'Bühne und Festplatz', it: 'Palco e piazza delle feste', en: 'Stage and festival square'},
    desc: {de: 'Platz für Konzerte, Theater, Kino im Sommer und Feste.', it: 'Spazio per concerti, teatro, cinema d’estate e feste.', en: 'Space for concerts, theatre, summer cinema and festivals.'}},
  {type: 'cargo_bike_hub', d: 'd1', theme: 'mobility', rx: W('lastenr / liefer / cargo / deliver'),
    name: {de: 'Lastenräder zum Ausleihen', it: 'Cargo-bike in prestito', en: 'Cargo bikes to borrow'},
    desc: {de: 'Mit Lastenrädern kommen Pakete und Einkäufe ins Zentrum, ohne Lieferwagen.', it: 'Pacchi e spesa arrivano in centro con le cargo-bike, senza furgoni.', en: 'Parcels and shopping reach the centre by cargo bike, without vans.'}},
  {type: 'school', d: 'd2', theme: 'work', rx: W('schule$ / schulen$ / schulhof / unterricht / klassenzimmer / scuola$ / lezion / cortile / school$ / schools$ / schoolyard / lesson / classroom'), not: W('schulweg / weg zur schule / strada per la scuola / strada verso scuola / way to school'),
    name: {de: 'Schule mit grünem Hof', it: 'Scuola con cortile verde', en: 'School with a green yard'},
    desc: {de: 'Im Schulhof stehen Bäume und Hochbeete. Bei gutem Wetter ist der Unterricht draußen.', it: 'Nel cortile ci sono alberi e orti rialzati. Con il bel tempo si fa lezione fuori.', en: 'There are trees and raised beds in the schoolyard. In good weather, lessons are outside.'}},
  {type: 'youth_center', d: 'd2', theme: 'community', rx: W('jugendraum / jugendräume / jugendtreff / jugendzentrum / jugendhaus / treffpunkt / treff$ / chillen / spazio giovani / centro giovani / ritrov / youth room / youth cent / hangout / place to meet / nowhere for teens'), bad: W('langweil / treffpunkt / noia$ / noios / boring / ritrov / nowhere'),
    name: {de: 'Jugendtreff', it: 'Centro giovani', en: 'Youth centre'},
    desc: {de: 'Ein Raum für Jugendliche mit Musik, Spielen und Platz für eigene Projekte. Er kostet nichts.', it: 'Uno spazio per ragazzi con musica, giochi e posto per i propri progetti. Non costa niente.', en: 'A room for young people with music, games and space for their own projects. It costs nothing.'}},
  {type: 'repair_cafe', d: 'd2', theme: 'work', rx: W('repair / repar / werkstatt / werkstätt / basteln / ripara / laborator / workshop / fixing / maker'), not: W('laboratorio di ia'),
    name: {de: 'Offene Werkstatt', it: 'Officina aperta', en: 'Open workshop'},
    desc: {de: 'Hier reparieren Junge und Alte zusammen Fahrräder, Geräte und Kleidung.', it: 'Qui giovani e anziani riparano insieme bici, apparecchi e vestiti.', en: 'Young and old repair bikes, appliances and clothes here together.'}},
  {type: 'library', d: 'd2', theme: 'culture', rx: W('bibliothek / bücherei / bücher / leseecke / bibliotec / libri$ / library / books$'),
    name: {de: 'Bibliothek mit Lesegarten', it: 'Biblioteca con giardino', en: 'Library with a reading garden'},
    desc: {de: 'Im Sommer liest man unter Bäumen, im Winter drinnen im Warmen.', it: 'D’estate si legge sotto gli alberi, d’inverno dentro al caldo.', en: 'In summer you read under the trees, in winter inside where it is warm.'}},
  {type: 'skate_park', d: 'd2', theme: 'culture', rx: W('skate / scooter / rampe'),
    name: {de: 'Skatepark mit Schatten', it: 'Skatepark con ombra', en: 'Skate park with shade'},
    desc: {de: 'Rampen unter Bäumen, dazu ein Trinkbrunnen. Offen für alle.', it: 'Rampe sotto gli alberi e una fontanella. Aperto a tutti.', en: 'Ramps under trees and a drinking fountain. Open to everyone.'}},
  {type: 'climbing_wall', d: 'd2', theme: 'culture', rx: W('kletter / boulder / arrampic / climb'),
    name: {de: 'Kletterwand im Park', it: 'Parete d’arrampicata nel parco', en: 'Climbing wall in the park'},
    desc: {de: 'Eine Wand zum Klettern und Bouldern für Kinder und Jugendliche. Sie kostet nichts.', it: 'Una parete per arrampicare, per bambini e ragazzi. Non costa niente.', en: 'A wall for climbing and bouldering, for children and teenagers. It costs nothing.'}},
  {type: 'swimming_pond', d: 'd3', theme: 'climate', rx: W('schwimm / badesee / badeteich / freibad / teich / piscin / laghett / nuotar / swim / pool$ / pond$'),
    name: {de: 'Badeteich', it: 'Laghetto balneabile', en: 'Swimming pond'},
    desc: {de: 'Pflanzen reinigen das Wasser. Es gibt einen Holzsteg und eine Wiese mit Schatten.', it: 'Le piante depurano l’acqua. Ci sono un pontile di legno e un prato all’ombra.', en: 'Plants clean the water. There is a wooden deck and a meadow with shade.'}},
  {type: 'river_restoration', d: 'd3', theme: 'nature', rx: W('bach / fluss / ~ufer$ / renatur / torrent / fiume / sponde / river / stream$'), not: W('wasserkraft / strom / rutsche / idroelettr / hydro'),
    name: {de: 'Mehr Platz für den Bach', it: 'Più spazio per il torrente', en: 'More room for the stream'},
    desc: {de: 'Kiesbänke und Weiden statt Mauern. Bei Hochwasser hat das Wasser hier Platz.', it: 'Ghiaia e salici al posto dei muri. Durante le piene l’acqua qui ha spazio.', en: 'Gravel banks and willows instead of walls. In a flood, the water has room here.'}},
  {type: 'park', d: 'd3', theme: 'climate', rx: W('park$ / parks$ / parco$ / parchi$ / stadtpark / schattenb / schattenpark / bäume / bäumen / mehr grün / grünfläch / entsiegel / alberi / ombra$ / ombregg / più verde / shade / trees / green space'), bad: W('beton / asphalt / grau$ / cement / asfalto / concrete'), not: W('parkplatz / parken / skate / baumh / strom / parcheggi / parking / car park'),
    name: {de: 'Park mit Schattenbäumen', it: 'Parco con alberi da ombra', en: 'Park with shade trees'},
    desc: {de: 'Unter den Bäumen ist es im Sommer kühler. Der lockere Boden nimmt Regen auf.', it: 'Sotto gli alberi d’estate è più fresco. Il terreno sciolto assorbe la pioggia.', en: 'It is cooler under the trees in summer. The loose soil takes in rain.'}},
  {type: 'community_garden', d: 'd3', theme: 'food', rx: W('gemeinschaftsg / schulgarten / gemüse / hochbeet / garten$ / gärten$ / orto$ / orti$ / verdur / garden$ / gardens$ / vegetable'), not: W('dachg / kinderg / schweb / tetto / roof / float / volant'),
    name: {de: 'Gemeinschaftsgarten', it: 'Orto comunitario', en: 'Community garden'},
    desc: {de: 'Kinder, Eltern und ältere Leute bauen hier zusammen Gemüse, Beeren und Kräuter an.', it: 'Bambini, genitori e anziani coltivano insieme verdura, bacche ed erbe.', en: 'Children, parents and older people grow vegetables, berries and herbs together here.'}},
  {type: 'greenhouse', d: 'd3', theme: 'food', rx: W('gewächsh / serra$ / serre$ / greenhouse'),
    name: {de: 'Gewächshaus für den Ort', it: 'Serra del paese', en: 'Greenhouse for the place'},
    desc: {de: 'Hier wächst auch im Frühling und Herbst Gemüse.', it: 'Qui la verdura cresce anche in primavera e in autunno.', en: 'Vegetables grow here in spring and autumn too.'}},
  {type: 'beehives', d: 'd3', theme: 'nature', rx: W('biene / imker / blumen / ~wiese$ / ~wiesen$ / schmetterling / insekt / api$ / arnie / fiori$ / prati$ / farfall / insett / bees$ / beehive / flower / meadow / butterfl / insect'),
    name: {de: 'Blumenwiese mit Bienenstöcken', it: 'Prato fiorito con arnie', en: 'Flower meadow with beehives'},
    desc: {de: 'Hier wird selten gemäht. Bienen und Schmetterlinge finden Nahrung.', it: 'Qui si falcia di rado. Api e farfalle trovano cibo.', en: 'This meadow is rarely mown. Bees and butterflies find food.'}},
  {type: 'wildlife_bridge', d: 'd5', theme: 'nature', rx: W('tierbrück / wildbrück / grünbrück / brücke für tiere / brücken für tiere / ponte per animali / ponti per animali / bridge for animals / wildlife bridge'),
    name: {de: 'Brücke für Tiere', it: 'Ponte per gli animali', en: 'Bridge for animals'},
    desc: {de: 'Rehe, Füchse und Igel kommen hier sicher über die Straße.', it: 'Caprioli, volpi e ricci qui attraversano la strada in sicurezza.', en: 'Deer, foxes and hedgehogs cross the road safely here.'}},
  {type: 'train_station', d: 'd4', theme: 'mobility', rx: W('zug$ / züge / zügen / bahnhof / eisenbahn / treno$ / treni$ / stazione / train / railway'),
    name: {de: 'Bahnhof mit Radparkplatz', it: 'Stazione con posto per le bici', en: 'Station with bike parking'},
    desc: {de: 'Züge fahren oft, Räder stehen im Trockenen, und die Busse warten auf den Zug.', it: 'I treni passano spesso, le bici stanno al coperto e gli autobus aspettano il treno.', en: 'Trains run often, bikes are kept dry, and the buses wait for the train.'}},
  {type: 'tram_stop', d: 'd4', theme: 'mobility', rx: W('straßenbahn / strassenbahn / tram$ / trams$'),
    name: {de: 'Straßenbahn', it: 'Tram', en: 'Tram'},
    desc: {de: 'Sie kommt alle paar Minuten und fährt mit Strom.', it: 'Passa ogni pochi minuti e va a elettricità.', en: 'It comes every few minutes and runs on electricity.'}},
  {type: 'cable_car', d: 'd5', theme: 'mobility', rx: W('seilbahn / gondel / funivi / cabinovi / cable car / gondola'),
    name: {de: 'Seilbahn für jeden Tag', it: 'Funivia per tutti i giorni', en: 'Cable car for every day'},
    desc: {de: 'Sie verbindet das Tal mit den Dörfern am Hang und fährt mit Strom aus Sonne und Wasser.', it: 'Collega la valle ai paesi sul pendio con elettricità da sole e acqua.', en: 'It links the valley with the villages on the slope, powered by sun and water.'}},
  {type: 'bike_station', d: 'd4', theme: 'mobility', rx: W('rad$ / räder$ / radfahr / radweg / fahrrad / fahrräd / e-bike / bici / ciclabil / bike / bicycl / cycl'),
    name: {de: 'Fahrradstation', it: 'Stazione per le bici', en: 'Bike station'},
    desc: {de: 'Überdachte Stellplätze und Strom für E-Bikes. Ein sicherer Radweg führt zur Schule.', it: 'Posti coperti e ricarica per le e-bike. Una ciclabile sicura porta a scuola.', en: 'Covered parking and charging for e-bikes. A safe bike path leads to school.'}},
  {type: 'multigenerational_house', d: 'd4', theme: 'housing', rx: W('mehrgeneration / leistbar / leisten kann / leisten können / bezahlbar / wohnung / holzh / alte häuser / case di legno / case vecchie / prezzi accessibili / affitti / afford / wooden house / old houses / homes$'), bad: W('teuer / miete / wohnung / case troppo / affitt / expensive / rent$ / homes cost'), not: W('baumh'), in: {home: W('jung und alt / alt und jung / giovani e anziani / young and old')},
    name: {de: 'Holzhäuser für Jung und Alt', it: 'Case in legno per giovani e anziani', en: 'Wooden houses for young and old'},
    desc: {de: 'Wohnungen aus Holz mit Mieten, die man sich leisten kann, und einem gemeinsamen Garten.', it: 'Case in legno con affitti che ci si può permettere e un giardino comune.', en: 'Wooden homes with rents people can afford, and a shared garden.'}},
  {type: 'tree_house', d: 'd4', theme: 'housing', rx: W('baumhaus / baumhäuser / casa sull / case sugli / tree house / treehouse'),
    name: {de: 'Wohnen im Baumhaus', it: 'Abitare sull’albero', en: 'Living in a tree house'},
    desc: {de: 'Kleine Holzhäuser zwischen den Bäumen, mit Solarzellen auf dem Dach.', it: 'Piccole case in legno tra gli alberi, con pannelli solari sul tetto.', en: 'Small wooden houses among the trees, with solar panels on the roof.'}},
  {type: 'solar_field', d: 'd5', theme: 'energy', rx: W('solar / photovolt / sonnenstrom / sonnenenergie / sonne auf / sonnendäch / pannell / fotovolt / energia solare / tetti solari / sole su / sun on'),
    name: {de: 'Gemeinsamer Sonnenstrom', it: 'Energia solare in comune', en: 'Shared solar power'},
    desc: {de: 'Viele Dächer liefern Strom. Was übrig bleibt, teilt sich die Nachbarschaft.', it: 'Molti tetti producono elettricità. Quello che avanza lo condivide il vicinato.', en: 'Many roofs supply power. What is left over is shared in the neighbourhood.'}},
  {type: 'wind_turbine', d: 'd5', theme: 'energy', rx: W('windr / windkraft / windenergie / eolic / wind turbine / wind power / windmill'),
    name: {de: 'Windräder am Berg', it: 'Pale eoliche in montagna', en: 'Wind turbines on the mountain'},
    desc: {de: 'Sie liefern auch im Winter Strom, wenn die Sonne wenig scheint.', it: 'Producono elettricità anche d’inverno, quando c’è poco sole.', en: 'They also supply power in winter, when there is little sun.'}},
  {type: 'hydro_plant', d: 'd3', theme: 'energy', rx: W('wasserkraft / strom vom bach / idroelettr / hydro'),
    name: {de: 'Wasserkraft mit Fischtreppe', it: 'Idroelettrico con scala per i pesci', en: 'Hydropower with a fish ladder'},
    desc: {de: 'Das Wasser liefert Tag und Nacht Strom. Über die Fischtreppe kommen Fische am Kraftwerk vorbei.', it: 'L’acqua dà elettricità giorno e notte. Con la scala i pesci superano la centrale.', en: 'The water supplies power day and night. Fish get past the plant by the ladder.'}},
  {type: 'biomass_heating', d: 'd4', theme: 'energy', rx: W('fernwärme / wärme aus / hackschnitzel / pellet / erdwärme / wärmepump / teleriscald / a legna / calore dalla / geoterm / pompe di calore / district heating / heat from / geotherm / heat pump'),
    name: {de: 'Heizen mit Holz und Erdwärme', it: 'Riscaldare con legno e geotermia', en: 'Heating with wood and ground heat'},
    desc: {de: 'Restholz aus dem Wald und Wärme aus dem Boden heizen die Häuser, ohne Öl und Gas.', it: 'Legno di scarto del bosco e calore del terreno riscaldano le case, senza gasolio né gas.', en: 'Waste wood from the forest and heat from the ground warm the houses, without oil or gas.'}},
  {type: 'protection_forest', d: 'd5', theme: 'climate', rx: W('schutzwald / mehr wald / mischwald / aufforst / bosco$ / boschi$ / forest'), risk: W('muren$ / murgang / lawin / steinschlag / frane$ / valangh / avalanche / landslide / mudflow'),
    name: {de: 'Schutzwald', it: 'Bosco di protezione', en: 'Protection forest'},
    desc: {de: 'Hier wachsen verschiedene Baumarten. So hält der Wald Hitze besser aus und schützt vor Muren.', it: 'Qui crescono alberi di specie diverse. Così il bosco resiste meglio al caldo e protegge dalle frane.', en: 'Different kinds of trees grow here. That way the forest copes better with heat and protects against mudflows.'}},
  // living together, deciding, AI
  {type: 'council_circle', d: 'd1', theme: 'democracy', rx: W('kinderrat / jugendrat / klassenrat / jugendgemeinderat / bürgerrat / mitbestimm / mitreden / mitentscheid / abstimm / wahl$ / wählen / versammlung / runder tisch / ausgelost / consigli / assemblea / votare / votano / voto$ / partecip / estratti a sorte / decidere insieme / council / assembly / vote / voting / have a say / decide together'), bad: W('fragt uns / gefragt / mitreden / hört uns / uns zu / ci chiede / ci ascolta / asks us / listens to us'),
    in: {decide: /\S.{2,}/},
    name: {de: 'Rat der Kinder und Bürger', it: 'Cerchio dei cittadini, grandi e piccoli', en: 'Council circle for young and old'},
    desc: {de: 'Ein offener Kreis unter Bäumen. Bevor etwas gebaut wird, reden hier alle mit, auch Kinder.', it: 'Un cerchio aperto sotto gli alberi. Prima di costruire qualcosa, qui parlano tutti, anche i bambini.', en: 'An open circle under the trees. Before anything is built, everyone has a say here, children too.'}},
  {type: 'idea_wall', d: 'd2', theme: 'democracy', rx: W('ideenwand / ideenkasten / ideen sammeln / vorschläge / umfrage / bacheca / proposte / sondaggi / idea wall / suggestion / survey'),
    name: {de: 'Ideenwand', it: 'Bacheca delle idee', en: 'Idea wall'},
    desc: {de: 'Hier hängen Vorschläge für den Ort. Jeder darf einen dazuhängen oder Punkte vergeben.', it: 'Qui sono appese le proposte per il paese. Chiunque può aggiungerne una o dare dei punti.', en: 'Proposals for the place hang here. Anyone may add one or give points.'}},
  {type: 'neighbour_help', d: 'd4', theme: 'community', rx: W('nachbarschaftsh / alte nachbarn / alten nachbarn / einander helfen / helfen einander / helfen sich / helfen alten / tauschregal / tauschen / leihladen / ausleihen / teilen statt / kühler raum / kühle räume / kühlen raum / einsam / allein$ / vicini anziani / aiutarsi / si aiutano / condividere invece / prestare / scambi / stanza fresca / soli$ / help each other / older neighbours / sharing instead / borrow / swap / cool room / lonely'),
    in: {care: W('helf / hilf / unterstütz / besuch / teil / schau / einkauf / nachbar / kochen / aiut / visit / sosten / condivi / vicin / spesa / help / support / share / sharing / look after / neighbour / shopping')},
    name: {de: 'Haus der Nachbarschaftshilfe', it: 'Casa dell’aiuto tra vicini', en: 'Neighbours’ help house'},
    desc: {de: 'Hier leiht, tauscht und hilft man sich. An heißen Tagen ist es drinnen kühl, und niemand muss allein sein.', it: 'Qui ci si aiuta, si presta e si scambia. Nei giorni di gran caldo dentro è fresco e nessuno resta solo.', en: 'People lend, swap and help here. On hot days it is cool inside, and nobody has to be alone.'}},
  {type: 'digital_lab', d: 'd2', theme: 'digital', rx: W('ki-labor / ki-werkstatt / roboter / robot / programmier / informatik / laboratorio digitale / laboratorio di ia / coding / digital lab / ai lab'),
    in: {ai: W('lern / schul / üben / übersetz / erklär / ausprobier / hausaufg / impar / scuol / tradu / spieg / compiti / learn / school / translat / explain / homework'), data: W('erklär / nachsehen / prüf / spieg / vedere che / controll / explain / see what / check')},
    name: {de: 'KI-Werkstatt', it: 'Laboratorio dell’IA', en: 'AI workshop'},
    desc: {de: 'Hier probieren alle aus, was KI kann, und finden ihre Fehler. Wer Fragen zu Daten hat, bekommt eine ehrliche Antwort.', it: 'Qui tutti provano che cosa sa fare l’IA e ne scoprono gli errori. Chi ha domande sui dati riceve una risposta onesta.', en: 'Everyone tries out here what AI can do and finds its mistakes. Questions about data get an honest answer.'}},
  {type: 'data_center', d: 'd5', theme: 'digital', rx: W('rechenzentr / centro dati / data cent'),
    in: {data: W('rechenzentr / server / daten gehören / eigene computer / eigener computer / sonnenstrom / ökostrom / centro dati / dati sono del / energia solare / data cent / data belongs / solar power')},
    name: {de: 'Rechenhaus des Ortes', it: 'Casa dei computer del paese', en: 'The place’s own computer house'},
    desc: {de: 'Die Computer des Ortes laufen mit Sonnenstrom. Ihre Wärme heizt das Gewächshaus nebenan.', it: 'I computer del paese funzionano con l’energia del sole. Il loro calore scalda la serra accanto.', en: 'The place’s computers run on solar power. Their heat warms the greenhouse next door.'}},
  {type: 'community_center', d: 'd1', theme: 'community', rx: W('gemeinschaftshaus / gemeinschaftsraum / dorfhaus / haus für alle / sprachen-café / sprachencafé / sprachcafé / caffè delle lingue / sala comune / casa comune / community cent / community hall / language café / language cafe'),
    name: {de: 'Haus für alle', it: 'Casa di tutti', en: 'House for everyone'},
    desc: {de: 'Ein Treffpunkt, der nichts kostet: Sprachen-Café, Spiele, Kochen und Feste.', it: 'Un ritrovo che non costa niente: caffè delle lingue, giochi, cucina e feste.', en: 'A meeting place that costs nothing: language café, games, cooking and parties.'}},
  {type: 'playground', d: 'd2', theme: 'community', rx: W('spielplatz / spielplätze / parco giochi / parchi giochi / playground'),
    name: {de: 'Spielplatz für alle', it: 'Parco giochi per tutti', en: 'Playground for everyone'},
    desc: {de: 'Schaukeln, Wasser und Schatten, auch mit Rollstuhl gut zu erreichen.', it: 'Altalene, acqua e ombra, raggiungibile anche in sedia a rotelle.', en: 'Swings, water and shade, easy to reach with a wheelchair too.'}},
  {type: 'sports_field', d: 'd2', theme: 'culture', rx: W('sport / fußball / basket / volley / calcio / pallavolo / football / soccer'),
    name: {de: 'Offener Sportplatz', it: 'Campo sportivo aperto', en: 'Open sports field'},
    desc: {de: 'Spielfelder, die immer offen sind und nichts kosten.', it: 'Campi sempre aperti e gratuiti.', en: 'Pitches that are always open and cost nothing.'}},
  {type: 'rain_garden', d: 'd3', theme: 'climate', rx: W('regen schluck / regenwasser / schwamm / versick / rückhalte / assorbono la pioggia / acqua piovana / spugna / soaks up rain / soak up rain / rainwater / sponge'), bad: W('überschwemm / hochwasser / alluvion / flood'),
    name: {de: 'Regengarten', it: 'Giardino della pioggia', en: 'Rain garden'},
    desc: {de: 'Der Boden saugt Starkregen auf wie ein Schwamm. An trockenen Tagen blüht es hier.', it: 'Il terreno assorbe la pioggia forte come una spugna. Nei giorni asciutti qui è tutto fiorito.', en: 'The ground soaks up heavy rain like a sponge. On dry days it is in bloom.'}},
  {type: 'mudflow_barrier', d: 'd5', theme: 'climate', rx: W('murenschutz / damm$ / dämme / schutzmauer / hochwasserschutz / argini / barriere contro / flood wall / flood barrier'),
    name: {de: 'Schutz vor Muren und Hochwasser', it: 'Protezione da frane e piene', en: 'Protection from mudflows and floods'},
    desc: {de: 'Mauern und Becken halten Geröll und Wasser auf, bevor sie den Ort erreichen.', it: 'Muri e bacini fermano detriti e acqua prima che arrivino in paese.', en: 'Walls and basins stop debris and water before they reach the place.'}},
  {type: 'bus_stop', d: 'd4', theme: 'mobility', rx: W('bus$ / busse$ / bussen$ / elektrobus / e-bus / autobus / buses$'), bad: W('bus$ / busse$ / autobus / buses$'),
    name: {de: 'Elektrobus alle paar Minuten', it: 'Autobus elettrico ogni pochi minuti', en: 'Electric bus every few minutes'},
    desc: {de: 'Elektrobusse fahren oft, auch am Abend und in die Seitentäler.', it: 'Gli autobus elettrici passano spesso, anche la sera e nelle valli laterali.', en: 'Electric buses run often, in the evening and into the side valleys too.'}},
  {type: 'farm', d: 'd3', theme: 'food', rx: W('bauernhof / bauernhöfe / kühe / maso$ / masi$ / mucche / farm$ / farms$ / cows'),
    name: {de: 'Bauernhof zum Mitmachen', it: 'Maso aperto a tutti', en: 'A farm to join in'},
    desc: {de: 'Hier wächst Essen für den Ort, und Kinder dürfen mithelfen.', it: 'Qui cresce il cibo per il paese e i bambini possono aiutare.', en: 'Food for the place grows here, and children may help.'}},
  {type: 'health_center', d: 'd4', theme: 'community', rx: W('arzt / ärzt / krankenh / apothek / medico$ / medici$ / ospedal / farmaci / doctor / hospital / pharmacy'),
    name: {de: 'Gesundheitshaus', it: 'Casa della salute', en: 'Health house'},
    desc: {de: 'Ärztinnen, Pflege und Beratung an einem Ort, zu Fuß erreichbar.', it: 'Medici, assistenza e consulenza in un unico luogo raggiungibile a piedi.', en: 'Doctors, care and advice in one place within walking distance.'}},
  {type: 'coworking', d: 'd1', theme: 'work', rx: W('arbeiten im ort / arbeiten im dorf / statt pendeln / homeoffice / coworking / lavorare in paese / invece di fare i pendolari / working locally / instead of commuting'),
    name: {de: 'Arbeiten im Ort', it: 'Lavorare in paese', en: 'Working locally'},
    desc: {de: 'Gemeinsame Arbeitsplätze, damit niemand jeden Tag weit fahren muss.', it: 'Posti di lavoro condivisi, così nessuno deve viaggiare lontano ogni giorno.', en: 'Shared workplaces so nobody has to travel far every day.'}},
  {type: 'battery_storage', d: 'd5', theme: 'energy', rx: W('batterie / stromspeicher / energiespeicher / accumul / battery / batteries / energy storage'),
    name: {de: 'Stromspeicher der Gemeinschaft', it: 'Accumulatore della comunità', en: 'Community battery'},
    desc: {de: 'Speichert Sonnenstrom für die Nacht und gehört allen im Ort.', it: 'Conserva l’energia del sole per la notte e appartiene a tutto il paese.', en: 'Stores solar power for the night and belongs to everyone in the place.'}},
];

const WILD_SHAPES = [
  {rx: /schweb|flieg|luft|volant|sospes|float|fly/i, shape: 'floating_island', color: '#6ec486'},
  {rx: /baum|alber|tree|wachs|cresc|grow/i, shape: 'giant_tree', color: '#4f9a3f'},
  {rx: /rutsch|scivol|slide|spiral|achterbahn|bahn/i, shape: 'spiral', color: '#e8725f'},
  {rx: /kuppel|glas|dome|cupol|gewächs|kugel|sfer|sphere/i, shape: 'dome', color: '#56a8d6'},
  {rx: /brück|ponte|bridge|bogen|arch/i, shape: 'bridge', color: '#a77b4f'},
  {rx: /turm|torre|tower|aussicht|belveder/i, shape: 'tower', color: '#9a6cc2'},
];

// Rules for 2050 the class may have asked for. rx: any answer to the questions
// in `q`; with: a second word that has to be there too
const AGREE = [
  {topic: 'decisions', q: ['decide', 'dilemma', 'message'], rx: W('kinderrat / jugendrat / klassenrat / kinder- und jugendrat / consiglio dei / consiglio delle / consiglio com / children’s council / children\'s council / youth council'), t: ['Kinder haben einen eigenen Rat', 'I bambini hanno un loro consiglio', 'Children have a council of their own'], x: ['Die Gemeinde muss auf jeden Vorschlag antworten und erklären, warum sie Ja oder Nein sagt.', 'Il Comune deve rispondere a ogni proposta e spiegare perché dice sì o no.', 'The municipality has to answer every proposal and explain its yes or no.']},
  {topic: 'decisions', q: ['decide', 'dilemma'], rx: W('ab 14 / ab 16 / ab 12 / wahlalter / dai 14 / dai 16 / voting from / from 14 / from 16'), t: ['Jugendliche dürfen früher wählen', 'I ragazzi possono votare prima', 'Young people can vote earlier'], x: ['Wer 2050 noch lange hier lebt, darf auch bei der Wahl mitreden.', 'Chi vivrà qui ancora a lungo può dire la sua anche alle elezioni.', 'Those who will live here longest also have a voice in elections.']},
  {topic: 'decisions', q: ['decide', 'dilemma'], rx: W('bürgerrat / ausgelost / auslosen / los$ / estratti / sorteggi / citizens / drawn by lot'), t: ['Ein ausgeloster Rat berät mit', 'Un’assemblea estratta a sorte dà consigli', 'A council drawn by lot gives advice'], x: ['So kommen auch Menschen zu Wort, die sonst nie gefragt werden.', 'Così parlano anche persone a cui di solito nessuno chiede niente.', 'That way people are heard who are otherwise never asked.']},
  {topic: 'decisions', q: ['decide'], rx: W('jugendhaushalt / budget / geld, über / geld für / bilancio / soldi / money that'), t: ['Jugendliche entscheiden über eigenes Geld', 'I giovani decidono su soldi propri', 'Young people decide on their own budget'], x: ['Ein Teil des Gemeindegeldes ist für Ideen da, über die junge Leute abstimmen.', 'Una parte dei soldi del Comune è per idee votate dai giovani.', 'Part of the municipality’s money is for ideas that young people vote on.']},
  {topic: 'decisions', q: ['decide', 'dilemma'], rx: W('alle stimmen ab / abstimm / votano / votare / votazion / everyone votes / vote$ / voting$'), t: ['Über Großes stimmen alle ab', 'Sulle cose importanti votano tutti', 'Everyone votes on the big things'], x: ['Vorher werden alle Gründe dafür und dagegen aufgeschrieben, damit man weiß, worum es geht.', 'Prima si scrivono tutte le ragioni a favore e contro, così si sa di che cosa si parla.', 'First all reasons for and against are written down, so people know what it is about.']},
  {topic: 'decisions', q: ['dilemma', 'decide'], rx: W('an einen tisch / an einem tisch / reden / zuhör / zusammen / kompromiss / halb / a un tavolo / parlare / ascolt / insieme / compromesso / metà / one table / talk / listen / together / compromise / half'), t: ['Erst zuhören, dann entscheiden', 'Prima ascoltare, poi decidere', 'Listen first, then decide'], x: ['Alle, die es betrifft, sitzen an einem Tisch, bevor etwas gebaut wird.', 'Tutte le persone coinvolte si siedono a un tavolo prima di costruire.', 'Everyone affected sits at one table before anything is built.']},
  {topic: 'decisions', q: ['dilemma'], rx: W('betroffen / brauchen / am meisten / coinvolt / bisogno / più toccat / affected / need / most$'), t: ['Wer betroffen ist, zählt besonders', 'Chi è più toccato conta di più', 'Those most affected count most'], x: ['Es reicht nicht, dass die Mehrheit zufrieden ist. Wer am meisten verliert, wird zuerst gefragt.', 'Non basta che la maggioranza sia contenta. Chi perde di più viene ascoltato per primo.', 'It is not enough that the majority is happy. Those who lose most are asked first.']},
  {topic: 'decisions', q: ['decide', 'dilemma'], rx: W('fachleute / expert / wissenschaft / espert / scienz / scientist'), t: ['Fachleute erklären, alle entscheiden', 'Gli esperti spiegano, tutti decidono', 'Experts explain, everyone decides'], x: ['Vor einer Entscheidung sagen Fachleute, was sie wissen und was sie nicht wissen.', 'Prima di decidere gli esperti dicono che cosa sanno e che cosa non sanno.', 'Before a decision, experts say what they know and what they do not know.']},
  {topic: 'ai', q: ['ai'], rx: W('gar nicht / keine ki / ohne ki / kein computer / in niente / niente ia / senza ia / nothing at all / no ai$ / without ai'), t: ['Es gibt Orte ohne KI', 'Ci sono luoghi senza IA', 'There are places without AI'], x: ['Wer keine KI will, bekommt überall Hilfe von einem Menschen.', 'Chi non vuole l’IA trova ovunque una persona che aiuta.', 'If you do not want AI, a person helps you everywhere.']},
  {topic: 'ai', q: ['ai', 'data'], rx: W('trösten / tröst / lehrperson / lehrer / noten / arzt / ärzt / menschen / entscheid / insegnant / maestr / voti / consolare / persone / decid / medic / teacher / marks / comfort / people / doctor'), t: ['Wichtiges entscheiden Menschen', 'Le cose importanti le decidono le persone', 'People decide what matters'], x: ['Eine KI darf vorschlagen. Über Noten, Hilfe und Strafen entscheiden Menschen, die man fragen kann.', 'Un’IA può proporre. Su voti, aiuti e punizioni decidono persone a cui si può chiedere.', 'An AI may suggest. Marks, help and penalties are decided by people you can ask.']},
  {topic: 'ai', q: ['ai'], rx: W('warn / unwetter / wetter / hochwasser / gefahr / avvis / allert / tempor / meteo / pericol / storm / weather / flood / danger'), t: ['KI warnt früh vor Gefahren', 'L’IA avvisa presto dei pericoli', 'AI warns early of danger'], x: ['Bei Unwetter gibt sie Alarm. Was dann zu tun ist, bestimmen Feuerwehr und Gemeinde.', 'Quando arriva un temporale dà l’allarme. Che cosa fare lo decidono vigili del fuoco e Comune.', 'It raises the alarm in storms. What to do then is up to the fire brigade and the municipality.']},
  {topic: 'ai', q: ['ai', 'data'], rx: W('strom / energie / sonnenstrom / elettric / energia / risparm / solar / power / electric / energy / saving'), t: ['KI muss Strom sparen, nicht fressen', 'L’IA deve risparmiare elettricità, non divorarla', 'AI must save electricity, not devour it'], x: ['Sie läuft mit Sonnenstrom und nur dort, wo sie wirklich hilft.', 'Funziona con energia solare e solo dove aiuta davvero.', 'It runs on solar power and only where it really helps.']},
  {topic: 'ai', q: ['data'], rx: W('kamera / gesicht / überwach / beobacht / telecamer / volti / sorvegli / camera / face / watch'), t: ['Niemand wird von Kameras erkannt', 'Nessuno viene riconosciuto dalle telecamere', 'No camera recognises anyone'], x: ['Auf der Straße darf jeder unterwegs sein, ohne beobachtet zu werden.', 'Per strada tutti possono muoversi senza essere osservati.', 'Everyone may be out and about without being watched.']},
  {topic: 'ai', q: ['data', 'ai'], rx: W('daten / nein sagen / privat / geheim / gespeichert / nachsehen / dati / dire di no / privat / salvat / segret / data / say no / private / stored / secret'), t: ['Unsere Daten gehören uns', 'I nostri dati sono nostri', 'Our data belongs to us'], x: ['Jeder darf nachsehen, was gespeichert ist, und Nein sagen.', 'Tutti possono vedere che cosa è salvato e dire di no.', 'Everyone can look up what is stored and say no.']},
  {topic: 'together', q: ['care', 'together', 'home'], rx: W('alte / alten / nachbar / einsam / allein$ / anzian / vicin / soli$ / old people / older / neighbour / lonely / alone'), t: ['Niemand bleibt allein', 'Nessuno resta solo', 'Nobody is left alone'], x: ['Wenn es sehr heiß ist oder jemand krank wird, schaut die Nachbarschaft vorbei.', 'Quando fa molto caldo o qualcuno si ammala, i vicini passano a vedere come sta.', 'When it is very hot or someone falls ill, the neighbours look in.']},
  {topic: 'together', q: ['care', 'together', 'move', 'home'], rx: W('stufe / rollstuhl / barriere / behinder / gradin / carrozz / disabil / sedia a rotelle / steps / wheelchair / disabilit'), t: ['Alles ist ohne Stufen erreichbar', 'Tutto si raggiunge senza gradini', 'Everything can be reached without steps'], x: ['Neue Orte werden zuerst mit Menschen ausprobiert, die nicht gut gehen können.', 'I nuovi luoghi vengono provati prima da chi fa fatica a camminare.', 'New places are tried out first by people who cannot walk well.']},
  {topic: 'together', q: ['care', 'home', 'message'], rx: W('wer viel hat / reiche / arme$ / wenig geld / gerecht / fair / chi ha di più / ricchi / poveri / pochi soldi / giust / those who have more / rich / poor$ / little money'), t: ['Wer viel hat, gibt mehr', 'Chi ha di più dà di più', 'Those who have more give more'], x: ['Schutz vor Hitze, Wärme im Winter und Busse sind für alle da, auch mit wenig Geld.', 'Protezione dal caldo, calore d’inverno e autobus sono per tutti, anche con pochi soldi.', 'Shelter from heat, warmth in winter and buses are for everyone, even with little money.']},
  {topic: 'together', q: ['care', 'food', 'work', 'together'], rx: W('teilen / tausch / leih / ausleih / condivid / scambi / prestare / sharing / share / swap / borrow'), t: ['Teilen statt neu kaufen', 'Condividere invece di comprare', 'Share instead of buying new'], x: ['Werkzeug, Räder und Spielzeug kann man im Ort ausleihen.', 'Attrezzi, biciclette e giochi si possono prendere in prestito in paese.', 'Tools, bikes and toys can be borrowed locally.']},
  {topic: 'together', q: ['together', 'care'], rx: W('sprache / zugezogen / ausländ / woher / neue leute / lingue / lingua / stranier / nuovi arrivati / language / newcomer / where they come / foreign'), t: ['Alle Sprachen sind willkommen', 'Tutte le lingue sono benvenute', 'Every language is welcome'], x: ['Wer neu ist, bekommt jemanden, der ihm den Ort zeigt.', 'Chi è appena arrivato trova qualcuno che gli mostra il paese.', 'Everyone new gets someone who shows them around.']},
  {topic: 'together', q: ['together', 'care'], rx: W('ohne handy / kein handy / handyfrei / senza cellulare / senza telefon / without phone / phone-free / no phone'), t: ['Treffpunkte ohne Handy', 'Ritrovi senza cellulare', 'Meeting places without phones'], x: ['An manchen Orten bleibt das Handy in der Tasche, damit man miteinander redet.', 'In certi luoghi il cellulare resta in tasca, così ci si parla.', 'In some places the phone stays in your pocket so that people talk.']},
  {topic: 'together', q: ['care', 'message', 'climate'], rx: W('andere länder / anderen ländern / ganze welt / altri paesi / tutto il mondo / other countries / whole world'), t: ['Wir helfen auch anderswo', 'Aiutiamo anche altrove', 'We help elsewhere too'], x: ['Die Klimakrise trifft auch Menschen, die wenig dafür können. Der Ort unterstützt sie.', 'La crisi climatica colpisce anche chi c’entra poco. Il paese li sostiene.', 'The climate crisis also hits people who did little to cause it. The place supports them.']},
  {topic: 'climate', q: ['climate', 'nature', 'dilemma'], rx: W('schatten / bäume / baum$ / alberi / ombra / shade / trees'), t: ['Bäume und Schatten für alle', 'Alberi e ombra per tutti', 'Trees and shade for everyone'], x: ['Schulwege, Plätze und Haltestellen liegen im Schatten.', 'Strade verso scuola, piazze e fermate sono all’ombra.', 'Ways to school, squares and stops lie in the shade.']},
  {topic: 'climate', q: ['energy', 'food', 'climate', 'message'], rx: W('weniger verbrauch / sparen / weniger fleisch / nichts wird weggeworfen / weniger müll / kein müll / consumare meno / risparmiare / meno carne / non si butta / meno rifiuti / using less / save energy / less meat / nothing gets thrown / less waste'), t: ['Weniger verbrauchen', 'Consumare meno', 'Use less'], x: ['Was man nicht braucht, muss man auch nicht herstellen. Reparieren und Reste verwenden ist normal.', 'Quello che non serve non va nemmeno prodotto. Riparare e usare gli avanzi è normale.', 'What nobody needs does not have to be made. Repairing and using leftovers is normal.']},
  {topic: 'climate', q: ['energy'], rx: W('zusammen / alle im ort / nachbarn / gemeinsam / tutto il paese / insieme / coi vicini / together / everyone in the place / neighbours'), t: ['Der Strom gehört allen', 'L’energia è di tutti', 'The power belongs to everyone'], x: ['Die Anlagen gehören den Menschen im Ort. Vom Gewinn hat jeder etwas.', 'Gli impianti sono delle persone del paese. Dei guadagni beneficiano tutti.', 'The plants belong to the people here. Everyone gets something from the profit.']},
];

const CAR_FREE = W('autofrei / weniger auto / weniger verkehr / ohne auto / keine auto / kein auto / senza auto / niente auto / meno auto / meno traffico / car.?free / fewer cars / less traffic / no cars / without cars');
const CAR_BAD = W('verkehr / auto$ / autos$ / stau$ / lärm / abgas / raser / traffic / cars$ / macchine / rumor / smog / noise');
const CAR_KEEP = W('mit dem auto / auto behalten / parkplätze brauch / parkplatz behalten / weiter parken / elektroauto / e-auto / parcheggi servono / auto elettric / in macchina / need parking / electric car / by car');
const GREEN_ROOF = W('grüne dächer / gründ / dachg / tetti verdi / giardini sul tetto / green roof / roof garden');

// "Bus ohne Fahrer" is a bus, "ohne Windräder" is not a wind turbine
const IDIOM = /nicht nur|nicht weit|kostet nichts|nichts kostet|kein problem|non solo|non lontano|non costa(?:no)? (?:niente|nulla)|not only|costs? nothing/giu;
const BEFORE = /(?<!\p{L})(?:kein\p{L}*|ohne|statt|gegen|weg mit|verbiet\p{L}*|nessun\p{L}*|niente|senza|invece d\p{L}*|contro|non|no|not|without|instead|against|never|ban)(?!\p{L})/iu;
const ANYWHERE = /(?<!\p{L})(?:nicht|nie|niemals|weg|abreißen|verboten|non mi piac\p{L}*|vietat\p{L}*|don['’]t)(?!\p{L})/iu;
const LACK = W('fehl / zu wenig / wenige? / selten / mehr / kein / manca / poch / poco / rar / nessun / più / missing / too few / few$ / rare / more$ / no$ / nowhere / not enough');
const ANNOYS = W('stör / nerv / hässlich / zu viele? / dà fastidio / disturb / brutt / troppi / troppe / annoy / ugly / too many / too much');
const clauses = text => String(text).replace(IDIOM, ' ').split(/[.!?;,:\n]+|(?<!\p{L})(?:aber|sondern|dafür|ma|però|bensì|but|rather)(?!\p{L})/iu).map(s => s.trim()).filter(Boolean);
const against = (clause, rx) => { const at = clause.search(rx), before = BEFORE.exec(clause); return (before && before.index <= at) || ANYWHERE.test(clause); };

const clip = (s, max = 140) => { const c = String(s || '').replace(/\s+/g, ' ').trim(); return c.length > max ? c.slice(0, max - 1).trimEnd() + '…' : c; };
// what a strategy is up against
const TROUBLE = [
  [W('allein / einsam / nachbarn / alte leute / alte menschen / ältere / kranke / anzian / vicini / soli$ / sola$ / malat / alone / lonely / neighbour / old people / elderly'), ['Nicht alle kommen mit Hitze oder Unwetter allein zurecht.', 'Non tutti se la cavano da soli con il caldo o i temporali.', 'Not everyone copes with heat or storms on their own.']],
  [W('trocken / dürre / durst / gieß / wassermangel / siccità / sete$ / annaffi / secc / drought / thirst / dry$ / watering'), ['Es regnet manchmal lange nicht.', 'A volte non piove per molto tempo.', 'Sometimes it does not rain for a long time.']],
  [W('~regen / überschwemm / hochwasser / muren$ / unwetter / überlauf / läuft über / pioggi / alluvion / allag / temporal / flood / storm / rain$ / rainwater'), ['Bei Starkregen kommt viel Wasser auf einmal.', 'Con le piogge forti arriva molta acqua in una volta.', 'Heavy rain brings a lot of water at once.']],
  [W('heiß / hitze / schatten / kühl / abkühl / asphalt / caldo / ombra / fresc / afa$ / asfalto / hot$ / hotter / heat / shade / cool$'), ['Im Sommer wird es hier sehr heiß.', 'D’estate qui fa molto caldo.', 'It gets very hot here in summer.']],
  [W('auto / autos / verkehr / abgas / parkpl / lärm / traffico / macchin / parchegg / rumore / cars?$ / traffic / fumes / noise'), ['Hier fahren viele Autos.', 'Qui passano molte auto.', 'A lot of cars drive here.']],
  [W('tiere / bienen / insekt / vögel / schmetterling / blumen / wiese / animali / api$ / insett / uccelli / farfall / fiori / prat / animals / bees / insects / birds / butterfl / flowers / meadow'), ['Tiere und Pflanzen haben hier wenig Platz.', 'Animali e piante hanno poco spazio qui.', 'Animals and plants have little room here.']],
  [W('strom / heiz / energie / öl$ / gas$ / elettric / riscald / energia / petrolio / power / heating / energy / oil$'), ['Strom und Heizen brauchen viel Energie.', 'Elettricità e riscaldamento consumano molta energia.', 'Power and heating use a lot of energy.']],
  [/^/, ['Hier soll sich etwas ändern.', 'Qui qualcosa deve cambiare.', 'Something should change here.']],
];
const NOT_FOR_PLACES = new Set(['love', 'wild', 'dilemma', 'ai', 'data', 'decide']); // only rules that name them look in there

export function synthesizeFromAnswers(rawAnswers = [], site = null, place = {}, lang = 'de') {
  const l = (de, it, en) => L(lang, de, it, en), l3 = a => l(...a);
  const answers = nameSpots(usableAnswers(rawAnswers), site);
  if (!answers.length && site) return synthesize2050Plan(site, place, lang);

  const cat = site ? catalog(site) : [];
  const name = place.name || cat.centre?.name || l('Unser Ort', 'Il nostro paese', 'Our Place');
  const bCount = site?.buildings?.length || 0;
  const size = bCount > 2400 ? 'city' : bCount > 850 ? 'town' : 'village';
  const first = (kind, pred = () => true) => cat.find(o => o.kind === kind && pred(o)) || null;
  const byId = new Map(cat.map(o => [o.id, o]));

  const qCenter = first('quarter', q => Math.hypot(q.x, q.z) < 750) || first('quarter');
  const qAlt = first('quarter', q => q !== qCenter && Math.hypot(q.x, q.z) > 350);
  const lSchool = first('landmark', o => o.poi === 'school');
  const lChurch = first('landmark', o => o.poi === 'church' || o.poi === 'castle' || o.poi === 'townhall');
  const lLib = first('landmark', o => o.poi === 'library' || o.poi === 'community_centre');
  const lStation = first('landmark', o => o.poi === 'station' && !/lift|seilbahn|seggiovia|funivia|cabinovia|gondel|umlaufbahn/i.test(o.name || ''));
  const wRiver = first('water', w => w.label === 'river') || first('water');
  const sPed = first('street', s => s.label === 'pedestrian street') || first('street');
  const sMain = first('street', s => s.label === 'main road' && s.len > 350) || first('street', s => s.len > 350 && s.label !== 'motorway');
  const sBike = first('street', s => s !== sMain && s !== sPed && s.len > 200 && s.label !== 'motorway');
  const sFast = first('street', s => s.label === 'motorway');
  const area = (...labels) => first('area', a => labels.includes(a.label));
  const aSquare = area('square'), aPark = area('park'), aSport = area('sports field', 'playground'), aCars = cat.filter(a => a.label === 'car park').slice(0, 2);
  const aWork = area('industrial area', 'shops and businesses'), aGreen = area('vineyard', 'apple orchard', 'meadow', 'field'), aForest = area('forest');
  const usual = {
    cooling_fountain: aSquare || sPed, market: sPed || aSquare, stage: aSquare || aPark, council_circle: aSquare || aPark, idea_wall: sPed || aSquare, cargo_bike_hub: sPed, school: lSchool, library: lLib, community_center: lLib,
    youth_center: aPark, skate_park: aSport || aPark, climbing_wall: aSport || aPark, sports_field: aSport, playground: aPark, rain_garden: aCars[1] || aPark, swimming_pond: wRiver || aPark, river_restoration: wRiver, hydro_plant: wRiver,
    train_station: lStation, tram_stop: sMain, bus_stop: sMain, bike_station: sBike || sMain, wildlife_bridge: sFast, protection_forest: aForest, beehives: aGreen, farm: aGreen, community_garden: aPark || aGreen,
    solar_field: aWork, biomass_heating: aWork, battery_storage: aWork, data_center: aWork, digital_lab: lSchool, multigenerational_house: qAlt, neighbour_help: qAlt || qCenter,
  };

  // ---------- who wrote what ----------
  // What was measured or noted on the walk is a fact about today, not a wish: it is kept apart.
  const kids = answers.map(a => {
    const own = {}, took = {};
    for (const [q, v] of Object.entries(a.answers)) { const {text, found} = splitAnswer(v); if (text) own[q] = text; if (found.length) took[q] = found; }
    return {nick: a.nick || 'Anonym', a: own, took, spots: a.spots || {}, credits: 0};
  });
  // the real place a child meant: a name in the sentence, or the mark on the map
  // (the places to compare are called "car park" or "by the water": those words alone mean nothing)
  const names = cat.filter(o => o.name && !o.compare && o.name.length > 4 && o.kind !== 'quarter').map(o => [o.name.toLowerCase(), o]);
  const meant = (kid, q, clause) => names.find(([n]) => clause.toLowerCase().includes(n))?.[1].id || kid.spots[q]?.at?.id || null;
  // "den Dom" is enough for the cathedral
  const PLAIN = new Set(['der', 'die', 'das', 'und', 'von', 'zum', 'san', 'sankt', 'dei', 'del', 'della', 'the', 'kirche', 'schule', 'platz', 'haus', 'chiesa', 'scuola', 'piazza', 'church', 'school']);
  const here = new Set(name.toLowerCase().match(/\p{L}{3,}/gu) || []);
  const lovedMark = text => { const words = new Set(text.toLowerCase().match(/\p{L}{3,}/gu) || []); const hit = (o, n) => (o.name.toLowerCase().match(/\p{L}{3,}/gu) || []).some(w => w.length >= n && !PLAIN.has(w) && !(n > 3 && here.has(w)) && words.has(w)), marks = cat.filter(o => o.kind === 'landmark' && o.name && !o.compare); return (marks.find(o => !('spot' in o) && hit(o, 3)) || marks.find(o => 'spot' in o && hit(o, 5)))?.id || null; };
  const pro = new Map(RULES.map(r => [r.type, []])), con = new Map(RULES.map(r => [r.type, []]));
  const cars = {less: [], keep: []}, greenRoofs = [];
  const note = (list, kid, q, clause) => { if (!list.some(h => h.kid === kid)) list.push({kid, q, clause, at: meant(kid, q, clause)}); };
  for (const kid of kids) for (const [q, text] of Object.entries(kid.a)) for (const c of clauses(text)) {
    if (!NOT_FOR_PLACES.has(q)) {
      if (CAR_KEEP.test(c) && !against(c, CAR_KEEP)) note(cars.keep, kid, q, c);
      else if (CAR_FREE.test(c) || (q === 'bother' && CAR_BAD.test(c) && !LACK.test(c.replace(/zu viel\p{L}*/iu, '')))) note(cars.less, kid, q, c);
      if (GREEN_ROOF.test(c) && !against(c, GREEN_ROOF)) note(greenRoofs, kid, q, c);
    }
    for (const r of RULES) {
      const own = r.in?.[q];
      if (NOT_FOR_PLACES.has(q) && !own) continue;
      const rx = own && own.test(c) && !r.rx.test(c) ? own : r.rx;
      if (r.not?.test(c)) continue;
      if (q === 'bother') { // a complaint: what is missing is wished for, what annoys is not
        if (r.bad?.test(c) || r.risk?.test(c) || (rx.test(c) && LACK.test(c))) note(pro.get(r.type), kid, q, c); else if (rx.test(c) && ANNOYS.test(c)) note(con.get(r.type), kid, q, c);
      } else if (r.risk?.test(c)) note(pro.get(r.type), kid, q, c);
      else if (rx.test(c)) note((!own || rx === r.rx) && against(c, rx) ? con.get(r.type) : pro.get(r.type), kid, q, c);
    }
  }
  // quote a wish rather than a complaint or the morning walk
  const vague = new Set(['bother', 'morning', 'message']);
  for (const list of [...pro.values(), greenRoofs]) list.sort((a, b) => vague.has(a.q) - vague.has(b.q));
  // name the children who had the idea, those not credited yet first
  const credit = (hits, max = 6) => { const list = [...new Set(hits.map(h => h.kid || h))].sort((a, b) => a.credits - b.credits).slice(0, max); list.forEach(k => k.credits++); return list.map(k => k.nick); };
  const quote = (h, n = 110) => { const full = clip(h.kid.a[h.q], n); return l(`„${full}“`, `“${full}”`, `“${full}”`); };

  // ---------- places ----------
  const places = [], changes = [];
  const addP = o => { const p = {shape: 'none', color: null, wild: false, size: 'medium', count: 1, anchor: null, contributors: [], ...o, id: `p${places.length + 1}`}; places.push(p); return p; };
  const addC = (feature, change, title, text, theme, contributors = []) => { if (!feature || changes.some(c => c.feature === feature && c.change === change)) return; changes.push({id: `c${changes.length + 1}`, feature, change, title: title.trim(), text, theme, contributors}); };

  // what they love today stays
  const loved = kids.filter(k => k.a.love).map(kid => ({kid, q: 'love', clause: kid.a.love, at: meant(kid, 'love', kid.a.love) || lovedMark(kid.a.love)}));
  const byPlace = new Map(); for (const h of loved) if (h.at) byPlace.set(h.at, [...(byPlace.get(h.at) || []), h]);
  if (lChurch && !byPlace.has(lChurch.id)) byPlace.set(lChurch.id, loved.filter(h => !h.at && W('kirche / dom$ / turm / altstadt / platz$ / dorfplatz / chiesa / duomo / centro storico / piazza / church / old town / square').test(h.clause)));
  for (const [id, hits] of [...byPlace].sort((a, b) => b[1].length - a[1].length).slice(0, 5)) {
    const o = byId.get(id); if (!o) continue;
    const why = hits.length ? l(`Was ihr heute liebt: ${quote(hits[0])}`, `Quello che amate oggi: ${quote(hits[0])}`, `What you love today: ${quote(hits[0])}`) : l('Gehört zu eurem Ort und bleibt.', 'Fa parte del vostro paese e resta.', 'It is part of your place and stays.');
    const title = o.name || l('Lieblingsort', 'Luogo preferito', 'Favourite spot');
    if (o.kind === 'landmark') addP({district: 'd1', type: 'landmark', size: 'large', theme: 'culture', name: title, description: l('Das soll es 2050 noch geben.', 'Questo deve esserci ancora nel 2050.', 'This should still be there in 2050.'), why, contributors: credit(hits), anchor: id});
    else if (o.kind !== 'quarter') addC(id, 'keep', l(`${title} bleibt`, `${title} resta`, `${title} stays`), why, o.kind === 'water' ? 'nature' : 'culture', credit(hits));
  }

  const COUNT = {wind_turbine: 3, tram_stop: 3, bus_stop: 3, multigenerational_house: 2}, LARGE = new Set(['school', 'river_restoration', 'protection_forest', 'train_station', 'park']);
  const build = (r, hits) => {
    const at = hits.map(h => h.at).find(Boolean), against = con.get(r.type).length;
    return addP({district: r.d, type: r.type, theme: r.theme, size: LARGE.has(r.type) || hits.length >= 5 ? 'large' : 'medium', count: COUNT[r.type] || 1, name: r.name[lang] || r.name.de, description: r.desc[lang] || r.desc.de,
      why: hits.length ? l(`Aus euren Antworten: ${quote(hits[0])}`, `Dalle vostre risposte: ${quote(hits[0])}`, `From your answers: ${quote(hits[0])}`) + (against ? l(' Nicht alle waren dafür.', ' Non tutti erano d’accordo.', ' Not everyone agreed.') : '')
        : l('Das hat das Programm ergänzt, niemand hat es sich gewünscht. Passt es zu eurem Ort?', 'Questo l’ha aggiunto il programma, nessuno l’ha chiesto. Va bene per il vostro paese?', 'The program added this, nobody asked for it. Does it suit your place?'),
      contributors: credit(hits), anchor: at || usual[r.type]?.id || null});
  };
  const wanted = RULES.map(r => ({r, hits: pro.get(r.type)})).filter(({r, hits}) => hits.length && hits.length >= con.get(r.type).length).sort((a, b) => b.hits.length - a.hits.length);
  const has = new Set(wanted.map(w => w.r.type));
  for (const {r, hits} of wanted.slice(0, 30)) build(r, hits);

  // every wild idea becomes an invention of its own
  const dreamers = kids.filter(k => (k.a.wild || '').trim().length >= 3).slice(0, 12), seenWild = new Set();
  dreamers.forEach((kid, i) => {
    const txt = clip(kid.a.wild, 160), title = clip(txt.split(/[.!?\n]/)[0], 48), key = title.toLowerCase();
    if (seenWild.has(key)) { const p = places.find(q => q.type === 'custom' && q.name.toLowerCase() === key); if (p) { p.contributors.push(kid.nick); kid.credits++; } return; }
    seenWild.add(key);
    const m = WILD_SHAPES.find(s => s.rx.test(txt)) || WILD_SHAPES[i % WILD_SHAPES.length];
    addP({district: ['d2', 'd3', 'd1', 'd4'][i % 4], type: 'custom', shape: m.shape, color: m.color, wild: true, theme: 'fantasy', name: title, description: txt, why: l(`Erfindung von ${kid.nick}`, `Invenzione di ${kid.nick}`, `Invented by ${kid.nick}`), contributors: credit([kid]), anchor: kid.spots.wild?.at?.id || null});
  });

  // ---------- strategies: told by a figure at the idea that shows them, or at the real place ----------
  const strategies = [];
  for (const kid of kids) {
    const text = (kid.a.strategy || '').trim(); if (!text) continue;
    const at = kid.spots.strategy?.at?.id || meant(kid, 'strategy', text) || null, fits = p => p.contributors.includes(kid.nick) && RULES.find(r => r.type === p.type)?.rx.test(text);
    const host = places.find(p => fits(p) && (!at || p.anchor === at) && !strategies.some(s => s.place === p.id)) || null;
    const mark = kid.spots.strategy, observed = kid.spots.bother;
    const same = mark && observed && ((mark.at?.id && mark.at.id === observed.at?.id)
      || Math.hypot(mark.x - observed.x, mark.z - observed.z) <= 3);
    const took = kid.took.strategy || same && kid.took.bother, facts = took ? clip(took.map(m => `${m.word}${took.length > 1 ? `, ${m.n}` : ''}: ${m.what}`).join(' '), 200) : '';
    const problem = [facts, same && kid.a.bother ? clip(kid.a.bother, 200) : facts ? '' : l3(TROUBLE.find(([rx]) => rx.test(text))[1])].filter(Boolean).join(' ');
    strategies.push({id: `s${strategies.length + 1}`, title: clip(text.split(/[.!?\n]/)[0], 60), problem, text: clip(text, 260), place: host?.id || null, anchor: at, contributors: [kid.nick]});
    kid.credits++;
  }

  // nobody is left out: ideas that fit no model hang on the idea wall
  const left = kids.filter(k => !k.credits).map(kid => ({kid, text: Object.entries(kid.a).filter(([q]) => q !== 'message').map(([, v]) => v).sort((a, b) => b.length - a.length)[0]})).filter(o => o.text);
  if (left.length) {
    const text = left.slice(0, 6).map(o => `${o.kid.nick}: ${l('„', '“', '“')}${clip(o.text, 80)}${l('“', '”', '”')}`).join(' · '), wall = places.find(p => p.type === 'idea_wall');
    const nicks = credit(left.map(o => o.kid), 20);
    if (wall) { wall.description += ' ' + text; wall.contributors.push(...nicks); }
    else { const r = RULES.find(q => q.type === 'idea_wall'); addP({district: r.d, type: r.type, theme: r.theme, name: r.name[lang] || r.name.de, description: text, why: l('Ideen, die noch einen Platz im Ort suchen.', 'Idee che cercano ancora un posto in paese.', 'Ideas still looking for their spot.'), contributors: nicks, anchor: usual.idea_wall?.id || null}); }
  }
  // a few answers alone make an empty place: add some things and say so
  for (const type of ['park', 'youth_center', 'cooling_fountain', 'council_circle', 'solar_field', 'bus_stop', 'beehives', 'multigenerational_house']) {
    if (places.length >= 9) break;
    if (!has.has(type) && !con.get(type).length) { has.add(type); build(RULES.find(r => r.type === type), []); }
  }

  // ---------- real streets and areas ----------
  const carFree = cars.less.length > 0 && cars.less.length >= cars.keep.length;
  const hits = type => pro.get(type), wants = type => has.has(type) && hits(type).length > 0, street = s => s?.name || '';
  const carPark = (p, i, word, by) => p.name ? (/park/i.test(p.name) ? p.name : `${word} ${p.name}`) : p.near ? `${word} ${by} ${p.near}` : `${word} ${i + 1}`;
  if (site) {
    if (carFree) { const at = cars.less.map(h => h.at && byId.get(h.at)).find(o => o && (o.kind === 'street' || o.kind === 'quarter')) || qCenter || aSquare || sPed; addC(at?.id, 'car_free', at?.kind === 'street' ? l(`${at.name} ohne Autos`, `${at.name} senza auto`, `${at.name} without cars`) : l('Zentrum ohne Autos', 'Centro senza auto', 'Centre without cars'), quote(cars.less[0], 160), 'mobility', credit(cars.less)); }
    if (wants('park') || wants('rain_garden') || carFree) aCars.forEach((p, i) => { const why = wants('park') ? hits('park') : wants('rain_garden') ? hits('rain_garden') : cars.less; addC(p.id, 'depave_park', l(`${carPark(p, i, 'Parkplatz', 'bei')} wird grün`, `${carPark(p, i, 'Parcheggio', 'vicino a')} diventa verde`, `${carPark(p, i, 'Car park', 'by')} turns green`), l('Der Asphalt kommt weg. Bäume geben Schatten, und der Boden nimmt den Regen auf.', 'L’asfalto sparisce. Gli alberi fanno ombra e il terreno assorbe la pioggia.', 'The asphalt goes. Trees give shade and the ground takes in the rain.'), 'climate', credit(why)); });
    if (wants('tram_stop') && sMain) addC(sMain.id, 'tram', l(`Straßenbahn ${street(sMain)}`, `Tram ${street(sMain)}`, `Tram ${street(sMain)}`), quote(hits('tram_stop')[0], 160), 'mobility', credit(hits('tram_stop')));
    if (wants('river_restoration')) addC(hits('river_restoration').map(h => h.at).find(id => byId.get(id)?.kind === 'water') || wRiver?.id, 'river_restore', l(`Mehr Platz für ${wRiver?.name || 'das Wasser'}`, `Più spazio per ${wRiver?.name || 'l’acqua'}`, `More room for ${wRiver?.name || 'the water'}`), quote(hits('river_restoration')[0], 160), 'nature', credit(hits('river_restoration')));
    if (wants('bike_station') && sBike) addC(sBike.id, 'bike_street', l(`Fahrradstraße ${street(sBike)}`, `Strada ciclabile ${street(sBike)}`, `Bike street ${street(sBike)}`), quote(hits('bike_station')[0], 160), 'mobility', credit(hits('bike_station')));
    if (wants('solar_field')) addC((aWork || qAlt || qCenter)?.id, 'solar_roofs', l('Solardächer', 'Tetti solari', 'Solar roofs'), quote(hits('solar_field')[0], 160), 'energy', credit(hits('solar_field')));
    if (greenRoofs.length) addC((qCenter || qAlt)?.id, 'green_roofs', l('Grüne Dächer', 'Tetti verdi', 'Green roofs'), quote(greenRoofs[0], 160), 'climate', credit(greenRoofs));
    if (aGreen && loved.some(h => W('wiese / wiesen / obst / wein / felder / natur / prati / natura / vigne / meadow / nature / orchard / vineyard').test(h.clause))) addC(aGreen.id, 'keep', l('Wiesen und Felder bleiben', 'Prati e campi restano', 'Meadows and fields stay'), l('Hier wird nicht gebaut.', 'Qui non si costruisce.', 'Nothing is built here.'), 'nature', credit(loved.filter(h => W('wiese / wiesen / obst / wein / felder / natur / prati / natura / vigne / meadow / nature / orchard / vineyard').test(h.clause))));
  }

  // what gets a new shape does not also stay as it is
  const changed = new Set(changes.filter(c => c.change !== 'keep').map(c => c.feature)), kept = changes.filter(c => c.change !== 'keep' || !changed.has(c.feature));

  // ---------- agreements, first steps, disagreements ----------
  const found = AGREE.map(g => ({g, who: kids.filter(k => g.q.some(q => k.a[q] && g.rx.test(k.a[q]))).map(kid => ({kid, q: g.q.find(q => kid.a[q] && g.rx.test(kid.a[q]))}))})).filter(o => o.who.length).sort((a, b) => b.who.length - a.who.length);
  const agreements = [];
  for (const topic of ['together', 'decisions', 'ai', 'climate']) for (const {g, who} of found.filter(o => o.g.topic === topic).slice(0, topic === 'climate' ? 1 : 3)) agreements.push({topic, title: l3(g.t), text: `${l3(g.x)} ${quote(who[0], 90)}`, contributors: credit(who)});

  const CIVIC = W('gemeinde / bürgermeister / rathaus / comune$ / sindac / municipal / mayor');
  const steps = kids.filter(k => (k.a.start || '').trim().length > 3);
  const first_steps = steps.slice(0, 5).map(k => { const [head, ...more] = k.a.start.trim().split(/(?<=[.!?])\s+|\n/); return {title: clip(head.replace(/[.!]$/, ''), 80), text: clip(more.join(' '), 200), who: CIVIC.test(k.a.start) ? l('eure Klasse und die Gemeinde', 'la vostra classe e il Comune', 'your class and the municipality') : l('eure Klasse', 'la vostra classe', 'your class'), contributors: credit([k])}; });
  const STEP = {
    council_circle: [['Den Gemeinderat einladen', 'Invitare il consiglio comunale', 'Invite the town council'], ['Zeigt euren Ort 2050 und fragt, welche Idee geprüft werden kann.', 'Mostrate il vostro paese 2050 e chiedete quale idea si può valutare.', 'Show your 2050 place and ask which idea could be looked into.'], ['eure Klasse und die Gemeinde', 'la vostra classe e il Comune', 'your class and the municipality']],
    neighbour_help: [['Ein Tauschregal aufstellen', 'Mettere uno scaffale degli scambi', 'Set up a swap shelf'], ['Ein Regal in der Schule reicht für den Anfang: Bücher, Spiele, Kleidung.', 'Per iniziare basta uno scaffale a scuola: libri, giochi, vestiti.', 'One shelf at school is enough to start: books, games, clothes.'], ['eure Klasse', 'la vostra classe', 'your class']],
    park: [['Schatten messen', 'Misurare l’ombra', 'Measure the shade'], ['Messt an einem heißen Tag, wo es auf dem Schulweg kühl ist und wo nicht. Die Karte geht an die Gemeinde.', 'In una giornata calda misurate dove è fresco lungo la strada per la scuola e dove no. La mappa va al Comune.', 'On a hot day, measure where it is cool on your way to school and where not. The map goes to the municipality.'], ['eure Klasse und die Gemeinde', 'la vostra classe e il Comune', 'your class and the municipality']],
    bike_station: [['Den Schulweg mit dem Rad testen', 'Provare in bici la strada per la scuola', 'Test the way to school by bike'], ['Schreibt auf, wo es gefährlich ist, und schlagt eine Lösung vor.', 'Scrivete dove è pericoloso e proponete una soluzione.', 'Write down where it is dangerous and propose a solution.'], ['eure Klasse und die Gemeinde', 'la vostra classe e il Comune', 'your class and the municipality']],
    digital_lab: [['KI-Regeln für die Klasse aufschreiben', 'Scrivere le regole della classe per l’IA', 'Write AI rules for the class'], ['Wofür dürft ihr KI in der Schule nehmen, wofür nicht?', 'Per che cosa potete usare l’IA a scuola e per che cosa no?', 'What may you use AI for at school, and what not?'], ['eure Klasse', 'la vostra classe', 'your class']],
  };
  for (const [type, [t, x, w]] of Object.entries(STEP)) if (first_steps.length < 3 && wants(type)) first_steps.push({title: l3(t), text: l3(x), who: l3(w), contributors: []});

  const tensions = [];
  const debate = (topic, a, b, question) => { if (tensions.length < 4 && a.length && b.length && !(a.length === 1 && b.length === 1 && a[0].kid === b[0].kid)) tensions.push({topic, sides: [quote(a[0], 130), quote(b[0], 130)], question}); };
  debate(l('Autos im Ort', 'Auto in paese', 'Cars in the place'), cars.less, cars.keep, l('Wer braucht 2050 wirklich ein Auto, und wer verzichtet dann worauf?', 'Chi avrà davvero bisogno di un’auto nel 2050 e chi rinuncia a che cosa?', 'Who will really need a car in 2050, and who then gives up what?'));
  const NOAI = W('gar nicht / keine ki / ohne ki / gefährlich / angst / in niente / niente ia / senza ia / pericolos / paura / nothing at all / no ai$ / dangerous / scared');
  const aiKids = kids.filter(k => k.a.ai).map(kid => ({kid, q: 'ai', clause: kid.a.ai}));
  debate(l('Wie viel KI?', 'Quanta IA?', 'How much AI?'), aiKids.filter(h => !NOAI.test(h.clause)), aiKids.filter(h => NOAI.test(h.clause)), l('Wobei würdet ihr einer KI vertrauen, und wer soll sie überprüfen?', 'In che cosa vi fidereste di un’IA e chi dovrebbe controllarla?', 'What would you trust an AI with, and who should check it?'));
  for (const r of RULES) debate(r.name[lang] || r.name.de, pro.get(r.type), con.get(r.type), l('Beides hat gute Gründe. Was wäre eine Lösung, mit der alle leben können?', 'Entrambe le parti hanno buone ragioni. Quale soluzione andrebbe bene a tutti?', 'Both sides have good reasons. What solution could everyone live with?'));
  const dil = kids.filter(k => k.a.dilemma).map(kid => ({kid, q: 'dilemma'}));
  if (tensions.length < 3 && dil.length > 1) debate(l('Der freie Parkplatz', 'Il parcheggio libero', 'The free car park'), [dil[0]], [dil[1]], l('Welcher Weg zu einer Entscheidung ist fairer? Und warum?', 'Quale modo di decidere è più giusto? E perché?', 'Which way of deciding is fairer? And why?'));
  if (!tensions.length) { const [a, b] = wanted; if (b) tensions.push({topic: l('Was zuerst?', 'Che cosa prima?', 'What comes first?'), sides: [a.r.name[lang] || a.r.name.de, b.r.name[lang] || b.r.name.de], question: l(`Für beides reicht das Geld nicht gleich. Was soll ${name} zuerst machen, und wer entscheidet das?`, `I soldi non bastano subito per entrambe le cose. Che cosa deve fare prima ${name} e chi lo decide?`, `There is not enough money for both at once. What should ${name} do first, and who decides?`)}); }

  const asked = q => kids.some(k => k.a[q]);
  const missing = [];
  const miss = (ok, de, it, en) => { if (!ok && missing.length < 3) missing.push(l(de, it, en)); };
  miss(asked('decide') || wants('council_circle'), 'Wer entscheidet 2050, was gebaut wird, und wer wird dabei oft vergessen?', 'Chi decide nel 2050 che cosa si costruisce e chi viene spesso dimenticato?', 'Who decides in 2050 what gets built, and who is often forgotten?');
  miss(asked('care') || wants('neighbour_help'), 'Wer braucht an sehr heißen Tagen Hilfe, und wer kümmert sich darum?', 'Chi ha bisogno di aiuto nei giorni più caldi e chi se ne occupa?', 'Who needs help on very hot days, and who looks after them?');
  miss(asked('ai') || asked('data'), 'Wobei soll euch 2050 eine KI helfen, und wobei auf keinen Fall?', 'In che cosa dovrebbe aiutarvi un’IA nel 2050 e in che cosa assolutamente no?', 'What should an AI help you with in 2050, and what not at all?');
  miss(['solar_field', 'wind_turbine', 'hydro_plant', 'biomass_heating'].some(wants), 'Woher kommen Strom und Wärme an einem kalten Winterabend?', 'Da dove arrivano elettricità e calore in una fredda sera d’inverno?', 'Where do electricity and heat come from on a cold winter evening?');
  miss(wants('multigenerational_house'), 'Wie bleiben Wohnungen für junge Familien bezahlbar?', 'Come restano accessibili le case per le giovani famiglie?', 'How do homes stay affordable for young families?');
  miss(['wildlife_bridge', 'beehives', 'river_restoration'].some(wants), 'Wo finden Tiere und Pflanzen genug Platz?', 'Dove trovano spazio animali e piante?', 'Where do animals and plants find enough room?');

  // ---------- energy, voices, tour ----------
  const votes = {solar: 3 + 3 * hits('solar_field').length, hydro: (wRiver ? 3 : 2) + 3 * hits('hydro_plant').length, wind: 3 * (has.has('wind_turbine') ? hits('wind_turbine').length : 0), biomass: 2 + 2 * hits('biomass_heating').filter(h => /holz|fernw|legna|telerisc|wood|district/i.test(h.clause)).length, geothermal: 2 * hits('biomass_heating').filter(h => /erd|geoterm|calore dalla terra|ground|geotherm/i.test(h.clause)).length, heat_pump: 1};
  const energy = Object.entries(votes).filter(([, v]) => v > 0).map(([source, v]) => ({source, share: v})); // checkPlan turns them into per cent
  const voices = kids.filter(k => (k.a.message || '').trim().length > 3).map(k => ({from: k.nick, text: clip(k.a.message, 200)}));
  for (const k of kids) if (voices.length < 4 && (k.a.morning || '').trim().length > 20) voices.push({from: k.nick, text: clip(k.a.morning, 200)});

  const themes = new Set(), stops = [];
  for (const p of [...places].sort((a, b) => b.contributors.length - a.contributors.length)) if (stops.length < 9 && p.contributors.length && !themes.has(p.theme)) { themes.add(p.theme); stops.push(p); }
  for (const p of places) if (stops.length < 6 && !stops.includes(p)) stops.push(p);
  const order = {d1: 0, d2: 1, d4: 2, d3: 3, d5: 4}; stops.sort((a, b) => order[a.district] - order[b.district]);
  const tour = stops.map((p, i) => ({place: p.id, text: `${i ? '' : l(`Willkommen in eurem ${name} 2050! `, `Benvenuti nel vostro ${name} 2050! `, `Welcome to your ${name} 2050! `)}${p.description}`}));

  const districts = [
    {id: 'd1', name: l(`Zentrum ${name}`, `Centro di ${name}`, `Centre of ${name}`), kind: 'center', direction: 'center', size: 'medium', features: [...(carFree ? ['car_free'] : []), 'street_trees', 'benches', 'water_channels'], description: l('Hier treffen sich alle.', 'Qui si incontrano tutti.', 'Everyone meets here.'), anchor: qCenter?.id || aSquare?.id || null},
    {id: 'd2', name: l('Schule und Treffpunkte', 'Scuola e ritrovi', 'School and meeting places'), kind: 'school', direction: 'n', size: 'medium', features: ['solar_roofs', 'rain_gardens', 'bike_lanes'], description: l('Lernen, ausprobieren, zusammen sein.', 'Imparare, provare, stare insieme.', 'Learning, trying things out, being together.'), anchor: lSchool?.id || aPark?.id || null},
    {id: 'd3', name: l('Natur, Wasser und Gärten', 'Natura, acqua e giardini', 'Nature, water and gardens'), kind: wRiver ? 'water' : 'nature', direction: 'w', size: 'large', features: ['flower_strips', 'benches'], description: l('Platz für Pflanzen, Tiere und kühle Luft.', 'Spazio per piante, animali e aria fresca.', 'Room for plants, animals and cool air.'), anchor: wRiver?.id || aPark?.id || aGreen?.id || null},
    {id: 'd4', name: l('Wohnen und Nachbarschaft', 'Abitare e vicinato', 'Homes and neighbours'), kind: 'housing', direction: 's', size: 'large', features: ['solar_roofs', 'wooden_buildings', ...(greenRoofs.length ? ['green_roofs'] : []), ...(wants('bike_station') ? ['bike_lanes'] : [])], description: l('Hier wohnen Jung und Alt.', 'Qui abitano giovani e anziani.', 'Young and old live here.'), anchor: qAlt?.id || lStation?.id || null},
    {id: 'd5', name: l('Hänge, Wald und Energie', 'Pendii, bosco ed energia', 'Slopes, forest and energy'), kind: 'energy', direction: 'e', size: 'large', features: ['flower_strips'], description: l('Strom, Wärme und Schutz für den Ort.', 'Elettricità, calore e protezione per il paese.', 'Power, heat and protection for the place.'), anchor: aForest?.id || aWork?.id || null},
  ];

  const checked = checkPlan({
    title: l(`${name} 2050 – so stellt ihr es euch vor`, `${name} 2050 – come lo immaginate voi`, `${name} 2050 – the way you imagine it`),
    tagline: l(`Aus den Antworten von ${kids.length} Kindern und Jugendlichen`, `Dalle risposte di ${kids.length} ragazze e ragazzi`, `From the answers of ${kids.length} pupils`),
    summary: l(`Diese Welt ist aus euren Antworten entstanden. Bei jeder Idee steht, von wem sie kommt. Ein Programm hat nach Stichwörtern gesucht, deshalb kann es euch auch einmal falsch verstanden haben. Was fehlt, könnt ihr mit „Idee bauen“ selbst dazustellen.`, `Questo mondo è nato dalle vostre risposte. Accanto a ogni idea c’è scritto di chi è. Un programma ha cercato parole chiave, quindi può anche avervi capito male. Quello che manca potete aggiungerlo con “Costruisci idea”.`, `This world grew out of your answers. Every idea says whose it is. A program looked for keywords, so it may have misunderstood you here and there. Add whatever is missing with “Build idea”.`),
    setting: {terrain: place.terrain || 'valley', river: Boolean(wRiver || !site), lake: place.terrain === 'lake', size, season: 'summer', weather: 'sunny'},
    streets: {car_level: carFree ? 'few' : 'some', car_free_center: carFree, tram: wants('tram_stop'), cable_car: wants('cable_car') || Boolean((site?.aerialways || []).some(a => ['gondola', 'cable_car', 'chair_lift'].includes(a.k))), bike_paths: true, e_buses: true},
    districts, places, changes: kept, strategies, energy, tour, voices: voices.slice(0, 8), tensions, agreements, first_steps, missing,
  });
  return {lang, place: {...place, name}, generatedAt: new Date().toISOString(), answerCount: kids.length, plan: checked.plan, ...(checked.plan ? {} : {errors: checked.errors})};
}
