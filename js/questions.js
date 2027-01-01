// The questionnaire: stations, questions, background facts and which of them a
// class answers. Used by the pupils' page, the teacher's page, the printed
// sheet, the request to Claude and the instant builder.
//
//   short  part of the set for one lesson; MINI below is the shortest set
//   pin    pupils may mark the spot on the map of their place
//   kid    simpler wording for the 6-9 age group
//
// Question ids end up in saved answers: never rename one.

import {publicPlace, movePins} from './privacy.js';
import {GROUPS, GROUP_QUESTIONS, levelFor} from './gruppen.js';

const T = (de, it, en) => ({de, it, en});
const S = (de, it, en) => ({de: de.split(' | ').filter(Boolean), it: it.split(' | ').filter(Boolean), en: en.split(' | ').filter(Boolean)});

// Every number here was checked against the page named in `src`.
// `st: true` facts are only shown to places in South Tyrol.
export const CHAPTERS = [
  {id: 'today',
    name: T('Unser Ort heute', 'Il nostro paese oggi', 'Our place today'),
    intro: T('Betrachte einen Baum, ein altes Gebäude oder einen Treffpunkt. Was siehst und hörst du? Wer kommt hier gut zurecht, wer weniger?', 'Osserva un albero, un edificio storico o un luogo di ritrovo. Che cosa vedi e senti? Chi si trova bene qui e chi fa più fatica?', 'Look at a tree, a historic building or a meeting place. What can you see and hear? Who feels welcome here? Who might find it difficult to get around?'),
    facts: []},
  {id: 'climate',
    name: T('Klima und Natur', 'Clima e natura', 'Climate and nature'),
    intro: T('Das Klima ändert sich, auch hier. Wie stark, das hängt davon ab, was wir Menschen tun. Und wir können unsere Orte darauf vorbereiten.', 'Il clima cambia, anche qui. Quanto, dipende da quello che facciamo noi. E possiamo preparare i nostri paesi.', 'The climate is changing, here too. How much depends on what we humans do. And we can prepare our places for it.'),
    facts: [
      {st: true, text: T('In Südtirol ist es seit den 1960er Jahren im Durchschnitt um 1,5 Grad wärmer geworden, im Sommer in Bozen und Brixen sogar um 3 Grad.', 'In Alto Adige la temperatura media è aumentata di 1,5 gradi dagli anni Sessanta; d’estate a Bolzano e Bressanone addirittura di 3 gradi.', 'In South Tyrol the average temperature has risen by 1.5 degrees since the 1960s, and summers in Bolzano and Brixen by as much as 3 degrees.'),
        kid: T('In Südtirol ist es wärmer geworden als früher, als Oma und Opa Kinder waren.', 'In Alto Adige fa più caldo di quando i nonni erano bambini.', 'South Tyrol is warmer now than when your grandparents were children.'),
        src: 'Eurac Research, Klimareport Südtirol 2018', url: 'https://webassets.eurac.edu/31538/1709124425-klimareport-2018.pdf'},
      {st: true, text: T('Nächte, in denen es nie unter 20 Grad abkühlt, konnte man in Bozen in den 1960er Jahren an einer Hand abzählen. 2015 waren es 29.', 'Negli anni Sessanta a Bolzano le notti in cui la temperatura non scende sotto i 20 gradi si contavano sulle dita di una mano. Nel 2015 sono state 29.', 'In the 1960s you could count the nights in Bolzano that never got cooler than 20 degrees on one hand. In 2015 there were 29.'),
        kid: T('Im Sommer ist es in Bozen manchmal sogar in der Nacht richtig heiß.', 'D’estate a Bolzano a volte fa molto caldo anche di notte.', 'In summer it is sometimes really hot in Bolzano even at night.'),
        src: 'Eurac Research, Klimareport Südtirol 2018', url: 'https://webassets.eurac.edu/31538/1709124425-klimareport-2018.pdf'},
      {st: false, text: T('Europa erwärmt sich schneller als jeder andere Kontinent: mehr als doppelt so schnell wie die Erde im Durchschnitt.', 'L’Europa si riscalda più in fretta di ogni altro continente: più del doppio della media mondiale.', 'Europe is warming faster than any other continent: more than twice as fast as the world on average.'),
        kid: T('In Europa wird es schneller warm als anderswo.', 'In Europa la temperatura sale più in fretta che altrove.', 'Europe is getting warmer faster than other places.'),
        src: 'Copernicus / WMO, European State of the Climate 2025', url: 'https://climate.copernicus.eu/ten-charts-discover-european-state-climate-2025-report'},
      {st: true, text: T('Der Klimaplan des Landes hat ein Ziel: Südtirol soll bis 2040 klimaneutral sein.', 'Il Piano Clima della Provincia ha un obiettivo: un Alto Adige a impatto climatico zero entro il 2040.', 'The province’s climate plan has a goal: South Tyrol is to be climate neutral by 2040.'),
        kid: T('Südtirol hat versprochen, das Klima viel besser zu schützen.', 'L’Alto Adige ha promesso di proteggere molto meglio il clima.', 'South Tyrol has promised to protect the climate much better.'),
        src: 'Klimaplan Südtirol 2040 (Universität Innsbruck, 2025)', url: 'https://www.uibk.ac.at/de/italienisches-recht/news/archiv/2025/klima-und-suedtirol-autonomie/'},
    ]},
  {id: 'daily',
    name: T('Wege, Wohnen, Essen', 'Muoversi, abitare, mangiare', 'Getting around, homes, food'),
    intro: T('So leben die Menschen 2050 jeden Tag.', 'Così vivono le persone ogni giorno nel 2050.', 'This is how people live from day to day in 2050.'),
    facts: [
      {st: true, text: T('In einer Umfrage nannten 80 von 100 Menschen in Südtirol hohe Miet- und Kaufpreise als größtes Problem beim Wohnen. Mehr als ein Drittel fand es schwierig, die Wohnkosten zu bezahlen.', 'In un sondaggio 80 persone su 100 in Alto Adige hanno indicato gli affitti e i prezzi alti come il problema più grande della casa. Più di un terzo ha faticato a pagare le spese per l’abitazione.', 'In a survey, 80 out of 100 people in South Tyrol named high rents and prices as the biggest housing problem. More than a third found it hard to pay for their home.'),
        kid: T('Viele Familien finden Wohnungen zu teuer.', 'Per molte famiglie le case costano troppo.', 'Many families find homes too expensive.'),
        src: 'Eurac Research, Wohnkostendruck (Umfrage Ende 2024)', url: 'https://works.eurac.edu/Wohnkostendruck-zwischen-%C3%96kologie-Politik-und-Gesellschaft.pdf'},
    ]},
  {id: 'together',
    name: T('Zusammenleben', 'Vivere insieme', 'Living together'),
    intro: T('Ein guter Ort besteht nicht nur aus Häusern und Solarzellen, sondern aus Menschen, die aufeinander schauen.', 'Un buon paese non è fatto solo di case e pannelli solari, ma di persone che si prendono cura le une delle altre.', 'A good place is more than houses and solar panels. It is people who look out for each other.'),
    facts: [
      {st: null, text: T('Hitze trifft nicht alle gleich: Alte Menschen, Kinder und Kranke leiden mehr darunter. Auch wer wenig Geld hat, ist oft stärker betroffen.', 'Il caldo non colpisce tutti allo stesso modo: anziani, bambini e malati ne soffrono di più. Anche chi ha pochi soldi è spesso più colpito.', 'Heat does not hit everyone equally: older people, children and the sick suffer more. People with little money are often hit harder too.'),
        kid: T('Große Hitze ist für alte Menschen, kleine Kinder und Kranke besonders anstrengend.', 'Il grande caldo è faticoso soprattutto per anziani, bambini piccoli e malati.', 'Great heat is hardest on old people, small children and people who are ill.'),
        src: 'Europäische Umweltagentur (EEA)', url: 'https://www.eea.europa.eu/en/about/contact-us/faqs/are-climate-change-impacts-the-same-for-all-of-us'},
    ]},
  {id: 'decide',
    name: T('Entscheiden', 'Decidere', 'Making decisions'),
    intro: T('Wer bestimmt, wie der Ort aussieht? Auch das kann 2050 anders sein als heute.', 'Chi decide come sarà il paese? Anche questo nel 2050 può essere diverso da oggi.', 'Who decides what the place looks like? That, too, can be different in 2050.'),
    facts: [
      {st: null, text: T('Du hast ein Recht darauf, gehört zu werden, wenn es um dich geht. Das steht in Artikel 12 der UN-Kinderrechtskonvention.', 'Hai il diritto di essere ascoltato/a quando si tratta di te. Lo dice l’articolo 12 della Convenzione ONU sui diritti dell’infanzia.', 'You have a right to be heard when something concerns you. That is Article 12 of the UN Convention on the Rights of the Child.'),
        kid: T('Kinder haben das Recht, ihre Meinung zu sagen. Erwachsene müssen zuhören.', 'I bambini hanno il diritto di dire la loro opinione. Gli adulti devono ascoltare.', 'Children have the right to say what they think. Grown-ups have to listen.'),
        src: 'Bundeszentrale für politische Bildung', url: 'https://www.bpb.de/lernen/angebote/grafstat/partizipation-vor-ort/155131/m-02-10-das-recht-gehoert-zu-werden/'},
      {st: true, text: T('2026 haben 15 Südtiroler Gemeinden den Jugendhaushalt ausprobiert: Junge Leute von 14 bis 25 stimmen ab, wofür ein Teil des Gemeindegeldes ausgegeben wird.', 'Nel 2026 15 Comuni altoatesini hanno provato il bilancio giovani: ragazzi e ragazze dai 14 ai 25 anni votano come spendere una parte dei soldi del Comune.', 'In 2026, 15 municipalities in South Tyrol tried a youth budget: people aged 14 to 25 vote on how part of the municipality’s money is spent.'),
        kid: T('In manchen Gemeinden stimmen Jugendliche ab, was gebaut wird, zum Beispiel ein Beachvolleyballplatz.', 'In alcuni Comuni i giovani votano che cosa costruire, per esempio un campo da beach volley.', 'In some towns, young people vote on what gets built, for example a beach volleyball court.'),
        src: 'ORF Südtirol, 24.11.2026', url: 'https://suedtirol.orf.at/stories/3380922'},
    ]},
  {id: 'ai',
    name: T('Künstliche Intelligenz', 'Intelligenza artificiale', 'Artificial intelligence'),
    intro: T('Künstliche Intelligenz (KI) sind Computerprogramme, die aus vielen Beispielen lernen. Sie können viel, aber sie machen Fehler und haben keine Gefühle. Wie viel KI braucht euer Ort?', 'L’intelligenza artificiale (IA) sono programmi che imparano da tantissimi esempi. Sanno fare molto, ma sbagliano e non hanno sentimenti. Di quanta IA ha bisogno il vostro paese?', 'Artificial intelligence (AI) means computer programs that learn from huge numbers of examples. They can do a lot, but they make mistakes and have no feelings. How much AI does your place need?'),
    facts: [
      {st: null, text: T('KI kann helfen: Seit 2025 rechnet der europäische Wetterdienst ECMWF seine Vorhersagen auch mit KI.', 'L’IA può aiutare: dal 2025 il centro meteo europeo ECMWF calcola le previsioni anche con l’IA.', 'AI can help: since 2025 the European weather centre ECMWF has also used AI for its forecasts.'),
        kid: T('KI hilft zum Beispiel, das Wetter vorherzusagen.', 'L’IA aiuta per esempio a prevedere il tempo.', 'AI helps to forecast the weather, for example.'),
        src: 'ECMWF, 25.2.2025', url: 'https://www.ecmwf.int/en/about/media-centre/news/2025/ecmwfs-ai-forecasts-become-operational'},
      {st: null, text: T('KI braucht Strom: Rechenzentren verbrauchten 2024 rund 1,5 % des Stroms der Welt. Bis 2030 könnte es mehr als doppelt so viel Strom sein, vor allem wegen KI.', 'L’IA consuma elettricità: nel 2024 i centri dati hanno usato circa l’1,5 % dell’elettricità mondiale. Entro il 2030 il consumo potrebbe più che raddoppiare, soprattutto per l’IA.', 'AI needs power: data centres used about 1.5% of the world’s electricity in 2024. By 2030 their use could more than double, mostly because of AI.'),
        kid: T('KI läuft auf riesigen Computern. Die brauchen sehr viel Strom.', 'L’IA funziona su computer giganteschi che consumano molta elettricità.', 'AI runs on giant computers. They need a lot of electricity.'),
        src: 'Internationale Energieagentur (IEA), Energy and AI, 2025', url: 'https://www.iea.org/reports/energy-and-ai/executive-summary'},
      {st: null, text: T('KI braucht Regeln: In der EU ist es verboten, dass KI in der Schule an deinem Gesicht oder deiner Stimme ablesen soll, wie du dich fühlst.', 'L’IA ha bisogno di regole: nell’UE è vietato usare a scuola un’IA che legga le tue emozioni dal viso o dalla voce.', 'AI needs rules: in the EU it is forbidden to use AI at school to read your feelings from your face or voice.'),
        kid: T('Für KI gibt es Regeln. In der Schule darf sie nicht an deinem Gesicht ablesen, wie du dich fühlst.', 'Per l’IA ci sono regole. A scuola non può leggere sul tuo viso come ti senti.', 'There are rules for AI. At school it may not read your feelings from your face.'),
        src: 'EU-KI-Verordnung, Artikel 5', url: 'https://ai-act-service-desk.ec.europa.eu/de/ai-act/article-5'},
    ]},
  ...GROUPS,
  {id: 'own',
    name: T('Frage aus eurer Klasse', 'Domanda della vostra classe', 'Question from your class'),
    intro: T('Diese Frage hat eure Lehrperson für euren Ort dazugeschrieben.', 'Questa domanda l’ha aggiunta il vostro insegnante per il vostro paese.', 'Your teacher added this question for your place.'),
    facts: []},
  {id: 'vision',
    name: T('Dein 2050', 'Il tuo 2050', 'Your 2050'),
    intro: T('Jetzt fliegen wir in die Zukunft. Alles, was du dir ausgedacht hast, ist da.', 'Adesso voliamo nel futuro. Tutto quello che hai immaginato esiste.', 'Now we fly into the future. Everything you have thought up is there.'),
    facts: []},
];

export const QUESTIONS = [
  // --- today ---
  {id: 'love', ch: 'today', short: true, pin: true,
    q: T('Was hast du hier entdeckt, das es auch 2050 noch geben soll?', 'Che cosa hai scoperto qui che vorresti trovare anche nel 2050?', 'What did you notice here that you want to keep for 2050?'),
    help: T('Beschreibe eine Kleinigkeit, die dir wichtig ist. Wem hilft sie?', 'Descrivi un piccolo dettaglio che ti sta a cuore. A chi è utile?', 'Describe a detail that matters to you. Who benefits from it?'),
    sparks: S('die Berge | der Dorfplatz | meine Freunde | der Bach | das Schwimmbad | die Ruhe', 'le montagne | la piazza | i miei amici | il torrente | la piscina | la tranquillità', 'the mountains | the village square | my friends | the stream | the pool | the quiet')},
  {id: 'bother', ch: 'today', short: true, pin: true,
    q: T('Was stört dich heute, oder was fehlt dir?', 'Che cosa ti dà fastidio oggi o che cosa ti manca?', 'What bothers you today, or what is missing?'),
    help: T('Denk an eine bestimmte Stelle. Was ist dort zum Beispiel bei Hitze oder Regen schwierig? Für wen?', 'Pensa a un punto preciso. Che cosa diventa difficile quando fa caldo o piove? Per chi?', 'Think of a specific spot. What gets difficult there in the heat or rain? For whom?'),
    sparks: S('zu viel Verkehr | kein Treffpunkt für Jugendliche | der Bus fährt selten | zu heiß im Sommer | Wohnungen sind teuer | niemand fragt uns', 'troppo traffico | nessun ritrovo per giovani | pochi autobus | troppo caldo d’estate | case troppo care | nessuno ci chiede niente', 'too much traffic | nowhere for teens to meet | buses are rare | too hot in summer | homes cost too much | nobody asks us')},
  // --- climate and nature ---
  {id: 'climate', ch: 'climate', pin: true,
    q: T('Heiße Sommer, Starkregen, weniger Schnee: Wie schützt sich euer Ort 2050, und wie bleibt es dort angenehm?', 'Estati calde, piogge forti, meno neve: come si protegge il paese nel 2050 e come resta piacevole viverci?', 'Hot summers, heavy rain, less snow: how does your place protect itself in 2050 and stay pleasant?'),
    kid: {q: T('Im Sommer ist es sehr heiß, und manchmal regnet es ganz stark. Was hilft den Menschen in deinem Ort?', 'D’estate fa molto caldo e a volte piove fortissimo. Che cosa aiuta le persone del tuo paese?', 'In summer it is very hot, and sometimes it rains really hard. What helps the people in your place?')},
    sparks: S('viele Schattenbäume | Wasser auf den Plätzen | Schutzwald | Flächen, die Regen schlucken | grüne Dächer | ein kühler Raum für alle', 'tanti alberi d’ombra | acqua nelle piazze | bosco di protezione | superfici che assorbono la pioggia | tetti verdi | una stanza fresca per tutti', 'lots of shade trees | water on the squares | protective forest | ground that soaks up rain | green roofs | a cool room for everyone')},
  {id: 'strategy', ch: 'climate', short: true, pin: true,
    q: T('Wie machen wir diesen Ort bis 2050 klimafit?', 'Come prepariamo questo luogo ai cambiamenti del clima entro il 2050?', 'How could we prepare this place for a changing climate by 2050?'),
    help: T('Was würdet ihr zuerst tun, mit wem und für wen? Schreibt ein bis zwei Sätze für die Sprechblase eurer Figur. Beginnt mit „Wir …“', 'Che cosa fareste per prima cosa, con chi e per chi? Scrivete una o due frasi per il fumetto del vostro personaggio. Iniziate con «Noi …»', 'What would you do first, with whom and for whom? Write one or two sentences for your character’s speech bubble. Start with “We …”'),
    kid: {q: T('Was können wir hier tun, wenn es heiß ist oder stark regnet?', 'Che cosa possiamo fare qui quando fa caldo o piove forte?', 'What can we do here when it is hot or rains hard?'),
      help: T('Wem hilft das? Sag es mit „Wir …“', 'A chi serve? Dillo con «Noi …»', 'Who will it help? Start with “We …”')},
    sparks: S('es ist zu heiß: Bäume und Trinkwasser | bei Starkregen läuft alles über: Asphalt aufreißen | der alte Baum hat Durst: Gießdienst | zu viele Autos: Schulweg ohne Autos | allein bei Hitze: Nachbarn besuchen', 'fa troppo caldo: alberi e acqua da bere | con le piogge forti si allaga tutto: togliere l’asfalto | il vecchio albero ha sete: turni per annaffiare | troppe auto: strada scolastica senza auto | soli con il caldo: visitare i vicini', 'it is too hot: trees and drinking water | heavy rain floods everything: tear up asphalt | the old tree is thirsty: watering duty | too many cars: a way to school without cars | alone in the heat: visit the neighbours')},
  {id: 'nature', ch: 'climate', pin: true,
    q: T('Wo haben Tiere und Pflanzen Platz?', 'Dove trovano spazio animali e piante?', 'Where is there room for animals and plants?'),
    sparks: S('Blumenwiesen | der Bach darf wild sein | Brücke für Tiere | Bienenstöcke | mehr Wald', 'prati fioriti | il torrente torna selvaggio | ponte per animali | arnie | più bosco', 'flower meadows | the stream can run wild | a bridge for animals | beehives | more forest')},
  {id: 'energy', ch: 'climate', pin: true,
    q: T('Woher kommen Strom und Wärme? Und wem gehören die Anlagen?', 'Da dove arrivano elettricità e calore? E a chi appartengono gli impianti?', 'Where do electricity and heat come from? And who owns the plants?'),
    kid: {q: T('Woher kommt der Strom für das Licht, und was macht die Häuser warm?', 'Da dove arriva la corrente per la luce e che cosa scalda le case?', 'Where does the power for the lights come from, and what keeps the houses warm?')},
    sparks: S('Sonne auf jedem Dach | Wasserkraft vom Bach | Windräder am Berg | Fernwärme aus Holz | Wärme aus der Erde | alle im Ort besitzen sie zusammen | weniger verbrauchen', 'sole su ogni tetto | energia idroelettrica | pale eoliche in montagna | teleriscaldamento a legna | calore dalla terra | appartengono a tutto il paese | consumare meno', 'sun on every roof | hydropower from the stream | wind turbines on the mountain | district heating from wood | heat from the ground | everyone in the place owns them together | using less')},
  // --- everyday life ---
  {id: 'move', ch: 'daily', short: true, pin: true,
    q: T('Wie kommen die Menschen von A nach B? Zur Schule, zur Arbeit, ins Nachbardorf?', 'Come si spostano le persone? A scuola, al lavoro, nel paese vicino?', 'How do people get around? To school, to work, to the next village?'),
    sparks: S('mit dem Rad | Seilbahn | Zug im Takt | Straßenbahn | kein Auto im Zentrum | Bus ohne Fahrer | gratis Bus für alle', 'in bicicletta | funivia | treno frequente | tram | niente auto in centro | autobus senza autista | autobus gratis per tutti', 'by bike | cable car | frequent trains | tram | no cars in the centre | driverless bus | free buses for everyone')},
  {id: 'home', ch: 'daily', pin: true,
    q: T('Wie wohnen die Menschen, und wer kann sich das leisten?', 'Come abitano le persone e chi può permetterselo?', 'How do people live, and who can afford it?'),
    kid: {q: T('Wie sehen die Häuser aus, und wer wohnt zusammen?', 'Come sono le case e chi abita insieme?', 'What do the houses look like, and who lives together?')},
    sparks: S('Holzhäuser | alte Häuser neu genutzt | Wohnungen, die man sich leisten kann | Dachgärten | Jung und Alt in einem Haus | Ferienwohnungen werden Wohnungen', 'case di legno | case vecchie riusate | case a prezzi accessibili | giardini sul tetto | giovani e anziani in una casa | gli alloggi turistici diventano case', 'wooden houses | old houses reused | homes people can afford | roof gardens | young and old in one house | holiday flats become homes')},
  {id: 'food', ch: 'daily', pin: true,
    q: T('Was essen die Menschen 2050, und wo wächst es?', 'Che cosa mangiano le persone nel 2050 e dove cresce?', 'What do people eat in 2050, and where does it grow?'),
    sparks: S('Gemeinschaftsgarten | Bauernmarkt | Äpfel und Gemüse vom Ort | Gewächshaus | weniger Fleisch | nichts wird weggeworfen', 'orto comunitario | mercato contadino | mele e verdura locali | serra | meno carne | non si butta via niente', 'community garden | farmers’ market | local apples and vegetables | greenhouse | less meat | nothing gets thrown away')},
  {id: 'work', ch: 'daily', pin: true,
    q: T('Was arbeiten und lernen die Menschen? Wie sieht deine Schule aus?', 'Che lavoro fanno e che cosa imparano le persone? Com’è la tua scuola?', 'What do people work at and learn? What does your school look like?'),
    sparks: S('Schule mit Garten | Unterricht draußen | Werkstatt für alle | Arbeiten im Ort statt pendeln | mehr freie Zeit', 'scuola con orto | lezioni all’aperto | laboratorio per tutti | lavorare in paese invece di fare i pendolari | più tempo libero', 'school with a garden | lessons outdoors | a workshop for everyone | working locally instead of commuting | more free time')},
  // --- living together ---
  {id: 'together', ch: 'together', short: true, pin: true,
    q: T('Wo treffen sich die Menschen? Was braucht es, damit sich alle zugehörig fühlen, egal wie alt, woher und in welcher Sprache?', 'Dove si incontrano le persone? Che cosa serve perché tutti si sentano parte del paese, a qualsiasi età, da qualsiasi luogo e in qualsiasi lingua?', 'Where do people meet? What does it take for everyone to belong, whatever their age, origin or language?'),
    kid: {q: T('Wo treffen sich die Menschen? Was braucht es, damit niemand allein ist?', 'Dove si incontrano le persone? Che cosa serve perché nessuno resti solo?', 'Where do people meet? What does it take so that nobody is alone?')},
    sparks: S('Jugendraum | Platz mit Bänken | Fest für alle | Repair-Café | Sprachen-Café | ohne Handy | Treffpunkt, der nichts kostet', 'spazio giovani | piazza con panchine | festa per tutti | repair café | caffè delle lingue | senza cellulare | un ritrovo che non costa niente', 'youth room | square with benches | festival for everyone | repair café | language café | without phones | a place to meet that costs nothing')},
  {id: 'care', ch: 'together', short: true,
    q: T('Hitze, Hochwasser oder hohe Preise treffen nicht alle gleich. Wer braucht 2050 besondere Unterstützung, und wie helft ihr einander?', 'Caldo, alluvioni o prezzi alti non colpiscono tutti allo stesso modo. Chi ha bisogno di più aiuto nel 2050 e come vi aiutate?', 'Heat, floods or high prices do not hit everyone equally. Who needs special support in 2050, and how do you help each other?'),
    kid: {q: T('Wer braucht in deinem Ort manchmal Hilfe? Wie helft ihr einander?', 'Chi ha bisogno di aiuto qualche volta nel tuo paese? Come vi aiutate?', 'Who needs help sometimes in your place? How do you help each other?')},
    sparks: S('alte Nachbarn besuchen | kühler Raum bei Hitze | teilen statt kaufen | Hilfe bei Hochwasser | alles ohne Stufen | wer viel hat, gibt mehr | Hilfe auch für andere Länder', 'visitare i vicini anziani | stanza fresca quando fa caldo | condividere invece di comprare | aiuto in caso di alluvione | tutto senza gradini | chi ha di più dà di più | aiutare anche altri paesi del mondo', 'visiting older neighbours | a cool room in heatwaves | sharing instead of buying | help after a flood | no steps anywhere | those who have more give more | help for other countries too')},
  // --- making decisions ---
  {id: 'decide', ch: 'decide', short: true,
    q: T('Wer entscheidet 2050, was im Ort passiert? Wie reden Kinder und Jugendliche mit?', 'Chi decide nel 2050 che cosa succede in paese? Come partecipano bambini e ragazzi?', 'Who decides in 2050 what happens in your place? How do children and young people have a say?'),
    kid: {q: T('Wer bestimmt, was im Ort gebaut wird? Wie dürfen Kinder mitbestimmen?', 'Chi decide che cosa si costruisce in paese? Come possono decidere anche i bambini?', 'Who decides what gets built in your place? How can children join in?')},
    sparks: S('Kinderrat | wählen ab 14 | Bürgerrat, ausgelost | alle stimmen ab | Geld, über das Jugendliche entscheiden | die Bürgermeisterin kommt in die Schule | Fachleute fragen', 'consiglio dei bambini | votare dai 14 anni | assemblea di cittadini estratti a sorte | votano tutti | soldi su cui decidono i giovani | la sindaca viene a scuola | chiedere a esperti', 'children’s council | voting from 14 | citizens’ assembly drawn by lot | everyone votes | money that young people decide on | the mayor comes to school | asking experts')},
  {id: 'dilemma', ch: 'decide',
    q: T('Ein großer Parkplatz wird frei. Die einen wollen dort Wohnungen, andere einen Park, wieder andere weiter parken. Wie kommt ihr zu einer Lösung, die fair ist?', 'Si libera un grande parcheggio. C’è chi vuole case, chi un parco, chi vuole continuare a parcheggiare. Come arrivate a una soluzione giusta?', 'A big car park becomes free. Some want homes there, others a park, others still want to park. How do you reach a solution that is fair?'),
    help: T('Nicht nur die Lösung zählt, auch der Weg dahin.', 'Non conta solo la soluzione, ma anche come ci si arriva.', 'It is not only the solution that counts, but also how you get there.'),
    kid: {q: T('Ein großer Platz wird frei. Manche wollen Häuser, manche einen Spielplatz. Wie einigt ihr euch?', 'Si libera un grande spazio. Alcuni vogliono case, altri un parco giochi. Come vi mettete d’accordo?', 'A big space becomes free. Some want houses, some want a playground. How do you agree?')},
    sparks: S('alle an einen Tisch | halb und halb | erst ausprobieren | die am meisten betroffen sind, zählen mehr | Gründe aufschreiben | abstimmen | was dem Klima hilft, geht vor', 'tutti a un tavolo | metà e metà | prima provare | chi è più toccato conta di più | scrivere le ragioni | votare | prima quello che aiuta il clima', 'everyone at one table | half and half | try it out first | those most affected count more | write down the reasons | vote | what helps the climate comes first')},
  // --- AI ---
  {id: 'ai', ch: 'ai', short: true,
    q: T('Wobei hilft KI 2050 in eurem Ort? Und was sollen immer Menschen machen oder entscheiden?', 'In che cosa aiuta l’IA nel vostro paese nel 2050? E che cosa devono sempre fare o decidere le persone?', 'What does AI help with in your place in 2050? And what should people always do or decide themselves?'),
    help: T('Auch „gar nicht“ ist eine gute Antwort. Schreib dazu, warum.', 'Anche “in niente” è una buona risposta. Scrivi perché.', '“Nothing at all” is a good answer too. Say why.'),
    kid: {q: T('Wobei darf ein kluger Computer helfen? Und was sollen immer Menschen machen?', 'In che cosa può aiutare un computer intelligente? E che cosa devono fare sempre le persone?', 'What may a clever computer help with? And what should people always do?')},
    sparks: S('vor Unwetter warnen | Strom sparen | Busse planen | übersetzen | beim Lernen helfen | Noten geben nur Lehrpersonen | trösten können nur Menschen | gar nicht', 'avvisare dei temporali | risparmiare elettricità | organizzare gli autobus | tradurre | aiutare a imparare | i voti li danno solo gli insegnanti | consolare lo sanno fare solo le persone | in niente', 'warning of storms | saving electricity | planning buses | translating | helping with learning | only teachers give marks | only people can comfort you | nothing at all')},
  {id: 'data', ch: 'ai',
    q: T('KI und Sensoren wissen viel über uns und brauchen viel Strom. Welche Regeln gibt sich euer Ort dafür?', 'IA e sensori sanno molto di noi e consumano molta elettricità. Quali regole si dà il vostro paese?', 'AI and sensors know a lot about us and need a lot of power. Which rules does your place make for them?'),
    kid: {q: T('Computer merken sich vieles über uns. Was dürfen sie wissen und was nicht?', 'I computer ricordano molte cose di noi. Che cosa possono sapere e che cosa no?', 'Computers remember a lot about us. What may they know, and what not?')},
    sparks: S('keine Kameras, die Gesichter erkennen | man darf Nein sagen | die Daten gehören dem Ort | jeder darf nachsehen, was gespeichert ist | nur mit Sonnenstrom | KI erklärt, wie sie rechnet', 'niente telecamere che riconoscono i volti | si può dire di no | i dati sono del paese | tutti possono vedere che cosa è salvato | solo con energia solare | l’IA spiega come calcola', 'no cameras that recognise faces | you can say no | the data belongs to the place | everyone can see what is stored | only with solar power | AI explains how it works things out')},
  // --- your 2050 ---
  {id: 'morning', ch: 'vision', short: true,
    q: T('Es ist das Jahr 2050, ein ganz normaler Morgen. Du trittst vor die Tür. Was siehst, hörst und riechst du?', 'È il 2050, una mattina come tante. Esci di casa. Che cosa vedi, senti e annusi?', 'It is 2050, an ordinary morning. You step outside. What do you see, hear and smell?'),
    help: T('Schließ kurz die Augen und stell es dir vor.', 'Chiudi un attimo gli occhi e immagina.', 'Close your eyes for a moment and imagine it.'),
    sparks: S('Vogelgezwitscher | Kinder spielen auf der Straße | frisches Brot | Solardächer glänzen | leise Elektrobusse | Nachbarn grüßen', 'uccellini che cantano | bambini che giocano in strada | pane fresco | tetti solari che brillano | autobus elettrici silenziosi | i vicini salutano', 'birdsong | children playing in the street | fresh bread | shiny solar roofs | quiet electric buses | neighbours saying hello')},
  {id: 'wild', ch: 'vision', short: true, pin: true,
    q: T('Deine verrückteste Idee: Was gibt es 2050, das heute noch niemand gebaut hat?', 'La tua idea più pazza: che cosa c’è nel 2050 che oggi nessuno ha ancora costruito?', 'Your wildest idea: what exists in 2050 that nobody has built yet?'),
    help: T('Hier ist alles erlaubt. Wie sieht es aus? Was tut es, wenn es regnet oder dunkel wird?', 'Qui tutto è permesso. Che aspetto ha? Che cosa fa quando piove o fa buio?', 'Anything goes here. What does it look like? What does it do when it rains or gets dark?'),
    sparks: S('schwebender Garten | Rutsche vom Berg ins Dorf | Baum, der Strom macht | Haus, das mitwächst', 'giardino volante | scivolo dalla montagna al paese | albero che produce elettricità | casa che cresce', 'floating garden | slide from the mountain to the village | a tree that makes electricity | a house that grows')},
  {id: 'start', ch: 'vision',
    q: T('Was könnte schon in diesem Schuljahr anfangen? Wer müsste was tun, und was machst du?', 'Che cosa potrebbe iniziare già quest’anno scolastico? Chi dovrebbe fare che cosa, e tu che cosa fai?', 'What could start as early as this school year? Who would have to do what, and what will you do?'),
    kid: {q: T('Womit könnt ihr gleich anfangen? Wer hilft euch?', 'Con che cosa potete iniziare subito? Chi vi aiuta?', 'What can you start with right away? Who will help you?')},
    sparks: S('Schulhof bepflanzen | der Gemeinde einen Brief schreiben | Tauschregal | autofreier Schultag | Fahrräder reparieren | nachfragen, wer zuständig ist', 'piantare nel cortile | scrivere una lettera al Comune | scaffale degli scambi | giorno di scuola senza auto | riparare biciclette | chiedere chi è responsabile', 'plant the schoolyard | write a letter to the municipality | a swap shelf | a car-free school day | repair bicycles | find out who is in charge')},
  {id: 'message', ch: 'vision', short: true,
    q: T('Deine Botschaft an die Erwachsenen von heute:', 'Il tuo messaggio agli adulti di oggi:', 'Your message to the adults of today:'),
    sparks: S('', '', '')},
];

export const OWN_IDS = ['owna', 'ownb', 'ownc'];
const byId = new Map([...QUESTIONS, ...GROUP_QUESTIONS].map(q => [q.id, q]));
const ownQuestions = cls => (cls?.own || []).map((text, i) => ({id: OWN_IDS[i], ch: 'own', pin: true, own: true, q: {de: text, it: text, en: text}, sparks: {de: [], it: [], en: []}})).filter(q => q.id && q.q.de.trim());

// the teacher's own questions come just before the last station
const order = list => { const at = q => CHAPTERS.findIndex(c => c.id === q.ch); return list.map((q, i) => [q, i]).sort((a, b) => at(a[0]) - at(b[0]) || a[1] - b[1]).map(x => x[0]); };

// The questions this class is asked, in order.
const MINI = ['love', 'strategy', 'care', 'decide', 'ai', 'wild'];
export const SETS = {mini: QUESTIONS.filter(q => MINI.includes(q.id)), short: QUESTIONS.filter(q => q.short), long: QUESTIONS};
export function questionsFor(cls) {
  if (cls?.questions === 'groups') {
    // Teacher overviews see every team. Each pupil works on one team only.
    const level = levelFor(cls.age);
    const chosen = GROUP_QUESTIONS.filter(q => q.age === level && (!cls.group || cls.group === q.ch));
    return [...chosen, ...ownQuestions(cls)];
  }
  const picked = cls?.questions === 'custom' ? QUESTIONS.filter(q => (cls.pick || []).includes(q.id)) : SETS[cls?.questions] || SETS.short;
  return order([...(picked.length || cls?.own?.length ? picked : SETS.short), ...ownQuestions(cls)]);
}
// The same, plus any question that already has answers: a teacher who changes
// the set later must not lose what the pupils wrote.
export function answeredQuestions(cls, answers) {
  const has = new Set(answers.flatMap(a => Object.entries(a.answers || {}).filter(([, v]) => String(v || '').trim()).map(([k]) => k)));
  const base = questionsFor(cls), ids = new Set(base.map(q => q.id));
  return order([...base, ...[...has].filter(id => !ids.has(id) && byId.has(id)).map(id => byId.get(id))]);
}

// wording for the age group: {q, help, sparks}
export const isYoung = cls => levelFor(cls?.age) === '6-10';
export const wording = (q, young) => young && q.kid ? {...q, ...q.kid} : q;

export const inSouthTyrol = cls => Boolean(cls?.place && (Number.isFinite(cls.place.E) || Number.isFinite(cls.place.col) || /south tyrol/i.test(cls.place.region || '')));
export const factsFor = (ch, cls) => { const st = inSouthTyrol(cls); return ch.facts.filter(f => f.st === null || f.st === undefined || f.st === st); };

// The way through the questionnaire: a station card, then its questions.
export function flowFor(cls) {
  const out = []; let ch = null, no = 0;
  for (const q of questionsFor(cls)) {
    if (q.ch !== ch) { ch = q.ch; out.push({key: 'c:' + ch, chapter: CHAPTERS.find(c => c.id === ch), no: ++no}); }
    out.push({key: 'q:' + q.id, q, no});
  }
  return Object.assign(out, {stations: no});
}
// about two and a half minutes a question, a bit for the stations
export const minutesFor = cls => { const f = flowFor(cls), n = f.filter(s => s.q).length; return Math.max(5, Math.round((n * 2.3 + f.stations * .7) / 5) * 5); };

// What may be used for the world: no hidden pupils, no single answers the
// teacher switched off (`off`), nothing empty.
export const usableAnswers = list => (list || []).filter(a => !a.hidden).map(a => {
  const answers = Object.fromEntries(Object.entries(a.answers || {}).filter(([q, v]) => !a.off?.includes(q) && String(v || '').trim()));
  return {...a, answers, spots: Object.fromEntries(Object.entries(a.spots || {}).filter(([q]) => q in answers))};
}).filter(a => Object.keys(a.answers).length);

// One pupil's answers as they may be stored: known questions only, limited size,
// marks inside the map square.
const KNOWN = new Set([...byId.keys(), ...OWN_IDS]);
export function cleanEntry(raw, half = 1600) {
  const answers = {}, spots = {};
  for (const [k, v] of Object.entries(raw?.answers || {})) if (KNOWN.has(k) && typeof v === 'string' && v.trim()) answers[k] = v.replace(/[\u0000-\u0008\u000b-\u001f]/g, '').slice(0, 2000);
  for (const [k, s] of Object.entries(raw?.spots || {})) if (k in answers && Number.isFinite(s?.x) && Number.isFinite(s?.z) && Math.abs(s.x) <= half && Math.abs(s.z) <= half) spots[k] = {x: Math.round(s.x), z: Math.round(s.z)};
  return {answers, spots};
}
// mail addresses, links and phone numbers do not belong in an answer
export const personal = s => /\S+@\S+\.\w|https?:|www\./i.test(s) || (s.match(/\+?\d[\d\s/().-]{7,}\d/g) || []).some(n => n.replace(/\D/g, '').length >= 9);
// The class as it goes to the project team: only what the teacher left visible,
// no examples, no name of the school, nothing about devices or times.
export function forTeam(cls, settings, answers, {title = '', list = false} = {}) {
  const {age, lang, questions, pick, own} = settings, place = publicPlace(settings.place);
  return {kind: 'zukunft-klasse', for: 'team', id: cls.id, title, list, agreed: true, at: new Date().toISOString().slice(0, 10),
    settings: {place, age, lang, questions, pick, own},
    answers: usableAnswers(answers).filter(a => !a.demo).map(({nick, answers, spots}) =>
      ({nick, answers, spots: movePins(spots, cls.place || settings.place, place)}))};
}

// Check the fields that can feed an AI request, including teacher-written questions.
export function contactWarning(settings, answers, title = '') {
  return [title, settings.place?.name, settings.place?.region, ...(settings.own || []),
    ...usableAnswers(answers).flatMap(a => [a.nick, ...Object.values(a.answers)])]
    .some(s => typeof s === 'string' && personal(s));
}
// "🦊 Fuchs 3" is taken: the next free number
export function freeNick(nick, taken) {
  const base = String(nick || '').replace(/\s*\d+$/, '').trim() || 'Anonym', has = new Set(taken);
  if (nick && !has.has(nick) && /\d$/.test(nick)) return nick;
  let n = 1; while (has.has(`${base} ${n}`)) n++;
  return `${base} ${n}`;
}
