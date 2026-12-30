// Material for the lesson, to read on the screen or print: plan, the walk through
// the place with its map, the strategy sheet, discussion
// cards, role play, notes on AI and on worries, a letter for parents, the
// class's questions on paper, and the sources of every fact.
import {placeLinks, sheetLink} from './ortswahl.js';
import {t, pick, lang, setLang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {handle, redraw, toAddress, withWish, copyLink} from './stationen.js';
import {RUNDE, STRATEGIE, DECISION, walkSheet, strategySheet, decisionSheet} from './arbeitsblatt.js';
import {GROUPS, LEVELS, levelFor} from './gruppen.js';
import {CHAPTERS, flowFor, minutesFor, factsFor, wording, isYoung} from './questions.js';

const T = (de, it, en) => ({de, it, en});
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const p = o => esc(pick(o));
const list = (items, tag = 'ul') => `<${tag}>${items.map(i => `<li>${Array.isArray(i) ? `<b>${p(i[0])}</b> ${p(i[1])}` : p(i)}</li>`).join('')}</${tag}>`;

const W = {
  title: T('Unterrichtsmaterial', 'Materiale per la lezione', 'Lesson material'),
  lead: T('Erst erkundet ihr den Ort auf der Karte oder bei einem Rundgang. Dann entwickelt ihr Ideen für 2050, prüft sie gemeinsam und beschließt einen ersten Versuch.', 'Prima esplorate il paese sulla mappa o durante una passeggiata. Poi elaborate idee per il 2050, le valutate insieme e scegliete una prima prova.', 'Explore your place on the map or on a walk. Then propose changes for 2050, check them together and agree on a first experiment.'),
  print: T('Nur das drucken', 'Stampa solo questo', 'Print only this'),
  all: T('Alles Material ansehen', 'Vedi tutto il materiale', 'See all the material'),
};

const PLAN = {
  id: 'plan', name: T('Stundenplan', 'Piano della lezione', 'Lesson plan'),
  fits: T('Geografie, Geschichte, Biologie, Sprache und politische Bildung. Am Ende zeigt jede Gruppe eine Beobachtung, einen Vorschlag für 2050 und einen überprüfbaren ersten Schritt.', 'Geografia, storia, biologia, lingue ed educazione civica. Ogni gruppo presenta un’osservazione, una proposta per il 2050 e un primo passo verificabile.', 'Geography, history, biology, languages and citizenship. Each group presents an observation, a proposal for 2050 and a first step it can test.'),
  parts: [
    [T('Vorbereitung', 'Preparazione', 'Preparation'), [
      [null, T('Gemeinde und Alter wählen, Fragen prüfen, Geräte und Einverständnis klären. Arbeitsblätter ausdrucken. Keine Namen, Wohnadressen oder personenbezogenen Fotos sammeln.', 'Scegliete comune ed età, provate le domande, verificate dispositivi e consensi e stampate le schede. Evitate nomi, indirizzi di casa e foto di persone.', 'Choose the municipality and age, try the questions, check permissions and devices, and print the sheets. Avoid names, home addresses and photos of people.')],
      [null, T('Optionaler Rundgang außerhalb der Unterrichtszeit unten. Die kurze Runde dauert höchstens 45 Minuten, bergauf etwas länger. Geht die vorgeschlagene Strecke vorher ab. Prüft Verkehr, Barrieren, Steigung und Zugänge. Plant eine gleichwertige Aufgabe im Klassenraum.', 'Giro facoltativo oltre ai tempi qui sotto. Il giro breve dura al massimo 45 minuti, in salita un po’ di più. Verificate di persona il percorso proposto, il traffico, le barriere, le pendenze e gli accessi. Preparate un’attività equivalente in aula.', 'An optional walk takes extra time. The short walk takes 45 minutes at most, a little longer uphill. Check the suggested route in person for traffic, barriers, slopes and access. Prepare an equivalent classroom activity.')],
    ]],
    [T('Erste Stunde: Heute entdecken', 'Prima lezione: esplorare il presente', 'First lesson: explore today'), [
      [10, T('Zeigt die Heute-Karte. Findet einen alten Baum, einen historischen Ort oder einen Treffpunkt. Was ist auf der Karte nicht zu sehen?', 'Aprite la mappa di oggi. Trovate un albero antico, un luogo storico o un punto di ritrovo. Che cosa manca sulla mappa?', 'Open today’s map. Find an old tree, a historic place or a meeting point. What is missing from the map?')],
      [25, T('Nehmt je einen Ort. Bearbeitet die zwei Fachaufgaben der Station anhand der Karte, eurer Skizzen oder der Notizen vom Rundgang. Trennt Beobachtung und Vermutung.', 'Scegliete una tappa per gruppo. Svolgete i due compiti con la mappa, gli schizzi o gli appunti della passeggiata. Distinguete osservazioni e ipotesi.', 'Choose one stop per group. Do its two subject tasks using the map, sketches or field notes. Separate observations from guesses.')],
      [15, T('Was soll bleiben? Was ist bei Hitze oder starkem Regen schwierig? Wer ist betroffen und wen solltet ihr fragen?', 'Che cosa va conservato? Quali difficoltà sorgono con il caldo o la pioggia forte? Chi ne risente e chi dovreste ascoltare?', 'What should stay? What gets difficult in heat or heavy rain? Who is affected and whom should you ask?')],
    ]],
    [T('Zweite Stunde: Ideen für 2050', 'Seconda lezione: idee per il 2050', 'Second lesson: ideas for 2050'), [
      [15, T('Füllt das Strategieblatt aus. Zeichnet die Idee oder schreibt zwei Sätze für eine Figur. Wer macht was für wen?', 'Compilate la scheda della strategia. Disegnate l’idea o scrivete due frasi per un personaggio. Chi fa che cosa e per chi?', 'Fill in the strategy sheet. Draw the idea or write two sentences for a character. Who does what for whom?')],
      [30, T('Beantwortet allein oder zu zweit den kurzen Fragebogen mit Tiernamen. Markiert bei Beobachtung und Strategie denselben Ort. Ihr könnt Fragen auslassen.', 'Da soli o in coppia rispondete al questionario breve con nomi di animali. Segnate lo stesso punto per osservazione e strategia. Potete saltare le domande.', 'Use animal nicknames to answer the short questionnaire individually or in pairs. Mark the same place for your observation and proposal. You can skip questions.')],
      [5, T('Vergleicht zwei Ideen. Was könnt ihr vor Ort überprüfen?', 'Confrontate due idee. Che cosa potete verificare sul posto?', 'Compare two ideas. What could you check in the field?')],
    ]],
    [T('Vor der nächsten Stunde', 'Prima della prossima lezione', 'Before the next lesson'), [
      [null, T('Antworten einsammeln, persönliche Angaben ausblenden und das Klassenmodell bauen. Vorschläge mit den Originalen vergleichen. Das funktioniert im Browser auch ohne KI und ohne Veröffentlichung.', 'Raccogliete le risposte, nascondete i dati personali e create il modello della classe. Confrontate le proposte con gli originali. Nel browser si può lavorare senza IA e senza pubblicare.', 'Collect the answers, hide personal details and build the class model. Compare proposals with the originals. The browser can do this without AI or publication.')],
    ]],
    [T('Dritte Stunde: Prüfen und entscheiden', 'Terza lezione: verificare e decidere', 'Third lesson: check and decide'), [
      [15, T('Schaltet zwischen heute und 2050 um. Lest die Sprechblasen. Fehlt eine Idee? Was hat das Modell falsch verstanden?', 'Passate da oggi al 2050. Leggete i fumetti. Manca un’idea? Che cosa ha frainteso il modello?', 'Switch between today and 2050. Read the speech bubbles. Is anything missing? What did the model misunderstand?')],
      [15, T('Nutzt das Klassengespräch und zwei Gesprächskarten zu Gerechtigkeit, Mitsprache oder KI. Wer darf über den Vorschlag entscheiden?', 'Usate la discussione in classe e due carte su equità, partecipazione o IA. Chi può decidere sulla proposta?', 'Use the discussion view and two cards on fairness, participation or AI. Who should decide on the proposal?')],
      [20, T('Füllt den Klassenbeschluss aus. Haltet Gegenstimmen fest und legt einen ersten Versuch mit Datum und Messgröße fest.', 'Compilate la decisione della classe. Registrate i dissensi e concordate una prima prova con una data e una misura.', 'Complete the class decision sheet. Record objections and agree on a first experiment, a review date and something to measure.')],
    ]],
  ],
  other: [T('Anpassen', 'Adattamenti', 'Adaptations'), [
    [T('Zeit', 'Tempi', 'Timing'), T('Mini etwa 20 Minuten, kurz 30, lang 50. Plant bei eigenen Fragen nach der angezeigten Zeit.', 'Mini circa 20 minuti, breve 30, lungo 50. Per le domande personalizzate controllate la stima.', 'Allow about 20 minutes for mini, 30 for short or 50 for long. Check the estimate for custom sets.')],
    [T('6–10 Jahre', '6–10 anni', 'Ages 6–10'), T('In Paaren erzählen, zeichnen und einer erwachsenen Person diktieren.', 'Raccontare a coppie, disegnare e dettare a un adulto.', 'Work in pairs, draw and dictate to an adult.')],
    [T('Auf Papier', 'Su carta', 'On paper'), T('Skizze, Fragebogen und Beschluss reichen aus. Figuren und Sprechblasen lassen sich auch ausschneiden.', 'Bastano schizzo, questionario e decisione. Potete anche ritagliare personaggi e fumetti.', 'Use a sketch, the questionnaire and the decision sheet. You can also cut out characters and speech bubbles.')],
  ]],
};

const FAIR = T('Gerecht', 'Giustizia', 'Fairness'), DEC = T('Entscheiden', 'Decidere', 'Deciding'), AI = T('KI', 'IA', 'AI'), CLI = T('Klima', 'Clima', 'Climate');
const CARDS = [
  [FAIR, T('Wem hilft es?', 'A chi serve?', 'Who does it help?'), T('Nehmt eine Idee aus eurer Welt. Wem hilft sie am meisten? Wer hat nichts davon oder zahlt drauf? Wie würde sie fairer?', 'Prendete un’idea dal vostro mondo. A chi serve di più? Chi non ne ha niente o ci rimette? Come diventerebbe più giusta?', 'Take one idea from your world. Who does it help most? Who gets nothing from it or loses out? How could it become fairer?')],
  [FAIR, T('Wer fehlt?', 'Chi manca?', 'Who is missing?'), T('Wessen Stimme kommt in eurer Welt nicht vor? Kleine Kinder, alte Menschen, neu Zugezogene, Pendlerinnen, Bauern, Tiere? Was würden sie sich wünschen?', 'Quale voce manca nel vostro mondo? Bambini piccoli, anziani, chi è appena arrivato, pendolari, contadini, animali? Che cosa vorrebbero?', 'Whose voice is missing from your world? Small children, old people, newcomers, commuters, farmers, animals? What would they wish for?')],
  [FAIR, T('Nicht nur hier', 'Non solo qui', 'Not only here'), T('Die Klimakrise trifft Länder besonders hart, die wenig dazu beigetragen haben. Was hat unser Ort damit zu tun? Was könnte er tun?', 'La crisi climatica colpisce duramente anche paesi che vi hanno contribuito poco. Che cosa c’entra il nostro paese? Che cosa potrebbe fare?', 'The climate crisis hits some countries very hard that did little to cause it. What does our place have to do with that? What could it do?')],
  [DEC, T('Wie einigen wir uns?', 'Come ci mettiamo d’accordo?', 'How do we agree?'), T('Sucht zwei Ideen, die nicht zusammenpassen. Abstimmen, Kompromiss, ausprobieren oder losen: Was ist hier fair, und warum?', 'Cercate due idee che non vanno insieme. Votare, fare un compromesso, provare o tirare a sorte: che cosa è giusto qui, e perché?', 'Find two ideas that do not fit together. Vote, compromise, try it out or draw lots: what is fair here, and why?')],
  [DEC, T('Was kostet es?', 'Quanto costa?', 'What does it cost?'), T('Wer bezahlt eure Idee? Und was kostet es, wenn wir nichts tun?', 'Chi paga la vostra idea? E quanto costa non fare niente?', 'Who pays for your idea? And what does it cost if we do nothing?')],
  [AI, T('Rote Linie', 'Linea rossa', 'Red line'), T('Was darf eine KI in unserem Ort nie allein entscheiden? Findet drei Dinge und begründet sie.', 'Che cosa non deve mai decidere da sola un’IA nel nostro paese? Trovate tre cose e spiegate perché.', 'What must an AI in our place never decide on its own? Find three things and give your reasons.')],
  [AI, T('Wer hat was entschieden?', 'Chi ha deciso che cosa?', 'Who decided what?'), T('Sucht einen Satz in einer Sprechblase und im Fragebogen. Was stammt von euch? Was hat ein Programm ergänzt? Wie prüft ihr den Unterschied?', 'Confrontate una frase di un fumetto con il questionario. Che cosa avete scritto voi? Che cosa ha aggiunto un programma? Come lo verificate?', 'Compare a speech bubble with the questionnaire. What came from you? What did software add? How can you check?')],
  [AI, T('Lohnt sich das?', 'Ne vale la pena?', 'Is it worth it?'), T('Eine KI hilft, Strom zu sparen, braucht aber selbst Strom. Woran merkt ihr, ob es sich lohnt? Wofür würdet ihr keine KI nehmen?', 'Un’IA aiuta a risparmiare elettricità, ma ne consuma. Come capite se ne vale la pena? Per che cosa non usereste l’IA?', 'An AI helps save electricity but uses electricity itself. How can you tell whether it is worth it? What would you not use AI for?')],
  [CLI, T('Was schützt uns?', 'Che cosa ci protegge?', 'What protects us?'), T('Geht durch eure Welt: Was hilft bei Hitze, was bei Starkregen? Welche Stelle in unserem echten Ort bräuchte das am dringendsten?', 'Girate nel vostro mondo: che cosa aiuta con il caldo, che cosa con le piogge forti? Quale punto del nostro vero paese ne avrebbe più bisogno?', 'Walk through your world: what helps against heat, what against heavy rain? Which spot in our real place needs it most?')],
  [CLI, T('Jetzt anfangen', 'Iniziare adesso', 'Start now'), T('Welche Idee kann in diesem Schuljahr beginnen? Wen müssen wir fragen? Was erledigen wir bis nächste Woche?', 'Quale idea può iniziare quest’anno scolastico? A chi dobbiamo chiedere? Che cosa facciamo entro la prossima settimana?', 'Which idea can start this school year? Who do we have to ask? What will we get done by next week?')],
];

const PLAY = {
  id: 'rollenspiel', name: T('Rollenspiel: Der Parkplatz', 'Gioco di ruolo: il parcheggio', 'Role play: The car park'),
  text: T('Mitten im Ort wird ein großer Parkplatz frei. Die Gemeinde hat Geld für ein Vorhaben. Ihr seid der Rat, der eine Empfehlung abgibt. Gruppen zu acht, ungefähr 35 Minuten.', 'In mezzo al paese si libera un grande parcheggio. Il Comune ha soldi per un solo progetto. Voi siete il consiglio che dà una raccomandazione. Gruppi di otto, circa 35 minuti.', 'A big car park in the middle of the place becomes free. The municipality has money for one project. You are the council that makes a recommendation. Groups of eight, about 35 minutes.'),
  roles: [
    [T('Junge Familie', 'Giovane famiglia', 'Young family'), T('Ihr sucht seit zwei Jahren eine Wohnung, die ihr bezahlen könnt.', 'Cercate da due anni una casa che potete permettervi.', 'You have been looking for a home you can afford for two years.')],
    [T('Schülerin, 13', 'Studentessa, 13 anni', 'Pupil, 13'), T('Du willst einen schattigen Platz, an dem man nichts kaufen muss.', 'Vuoi un posto all’ombra dove non bisogna comprare niente.', 'You want a shady place where nobody has to buy anything.')],
    [T('Geschäftsinhaber', 'Negoziante', 'Shop owner'), T('Du fürchtest, dass ohne Parkplatz niemand mehr einkaufen kommt.', 'Temi che senza parcheggio nessuno venga più a comprare.', 'You are afraid nobody will come shopping without parking.')],
    [T('Pflegerin', 'Infermiera', 'Nurse'), T('Du beginnst um fünf Uhr früh zu arbeiten. Da fährt noch kein Bus.', 'Inizi a lavorare alle cinque del mattino. A quell’ora non passa nessun autobus.', 'You start work at five in the morning. No bus runs that early.')],
    [T('Rentner im Rollstuhl', 'Pensionato in sedia a rotelle', 'Pensioner in a wheelchair'), T('Du brauchst Wege ohne Stufen und im Sommer einen kühlen Ort.', 'Ti servono percorsi senza gradini e d’estate un posto fresco.', 'You need paths without steps, and a cool place in summer.')],
    [T('Feuerwehr', 'Vigili del fuoco', 'Fire service'), T('Bei Starkregen läuft hier das Wasser zusammen. Der Boden muss Regen aufnehmen können.', 'Con le piogge forti qui si raccoglie l’acqua. Il terreno deve poterla assorbire.', 'In heavy rain the water collects here. The ground must be able to soak it up.')],
    [T('KI der Gemeinde', 'IA del Comune', 'The municipality’s AI'), T('Du hast berechnet: Wohnungen bringen das meiste Geld. Du sagst auch, was in deiner Rechnung fehlt, aber nur, wenn jemand danach fragt.', 'Hai calcolato che le case rendono di più. Dici anche che cosa manca nel tuo calcolo, ma solo se qualcuno te lo chiede.', 'You have worked out that homes bring in the most money. You also say what is missing from your calculation, but only if somebody asks.')],
    [T('Moderation', 'Moderazione', 'Chair'), T('Du sorgst dafür, dass alle zu Wort kommen, und schaust auf die Uhr.', 'Fai in modo che parlino tutti e controlli il tempo.', 'You make sure everyone gets to speak, and you watch the clock.')],
  ],
  steps: [
    T('Rolle lesen und überlegen: Was brauche ich wirklich? (3 Minuten)', 'Leggere il ruolo e pensare: di che cosa ho davvero bisogno? (3 minuti)', 'Read your role and think: what do I really need? (3 minutes)'),
    T('Reihum sagen alle, was sie brauchen. Niemand unterbricht. (8 Minuten)', 'A turno ognuno dice di che cosa ha bisogno. Nessuno interrompe. (8 minuti)', 'One after the other, everyone says what they need. Nobody interrupts. (8 minutes)'),
    T('Lösungen sammeln. Vielleicht passt mehr als eines auf den Platz. (10 Minuten)', 'Raccogliere soluzioni. Forse nello spazio ci sta più di una cosa. (10 minuti)', 'Collect solutions. Perhaps more than one thing fits. (10 minutes)'),
    T('Erst festlegen, wie ihr entscheidet, dann entscheiden. (6 Minuten)', 'Prima stabilire come decidere, poi decidere. (6 minuti)', 'First agree how you will decide, then decide. (6 minutes)'),
    T('Rückblick ohne Rolle: War der Weg fair? Wer hat viel geredet, wer kaum? Hat jemand die KI gefragt, was in ihrer Rechnung fehlt? (8 Minuten)', 'Riflessione fuori dal ruolo: il percorso è stato giusto? Chi ha parlato molto, chi poco? Qualcuno ha chiesto all’IA che cosa mancava nel suo calcolo? (8 minuti)', 'Look back, out of role: was the way there fair? Who talked a lot, who hardly at all? Did anyone ask the AI what its calculation left out? (8 minutes)'),
  ],
};

const KI = {
  id: 'ki', name: T('Wo steckt KI im Projekt?', 'Dove si usa l’IA?', 'Where does the project use AI?'),
  items: [
    [T('Klassenmodell', 'Modello della classe', 'Class model'), T('Die lokale Variante erkennt Stichwörter und verwendet Markierungen. Eine Sprechblase kann eine gekürzte Antwort zeigen. Dazu braucht es keine generative KI.', 'La versione locale riconosce parole chiave e usa i punti segnati. Un fumetto può mostrare una risposta abbreviata. Non occorre l’IA generativa.', 'The local version uses keywords and map pins. A speech bubble may show a shortened answer. Generative AI is optional.')],
    [T('Externe Hilfe', 'Aiuto esterno', 'External help'), T('Wer einen Auftrag an Claude gibt, teilt sichtbare Antworten, Tiernamen und Ortsangaben. Besprecht mit eurer Schule, welche Daten dafür in Frage kommen. Namen und private Angaben vorher entfernen.', 'Chi chiede aiuto a Claude condivide risposte visibili, pseudonimi e dati sul luogo. Concordate con la scuola quali dati usare. Eliminate prima nomi e informazioni private.', 'A request to Claude shares visible answers, animal nicknames and place information. Check with the school which data may be used. Remove names and private details first.')],
    [T('Gegenprobe', 'Verifica', 'Cross-check'), T('Eine KI könnte etwas erfinden oder eine Minderheit übergehen. Prüft den Entwurf mit einer Originalantwort, eurer Karte und einer Beobachtung. Wer darf korrigieren?', 'L’IA può inventare dettagli o ignorare una minoranza. Confrontate la bozza con una risposta originale, la mappa e un’osservazione. Chi può correggerla?', 'AI can invent details or overlook minority views. Check the draft against an original answer, the map and an observation. Who can correct it?')],
    [T('Zahlen', 'Numeri', 'Numbers'), T('Der Ideencheck zählt Vorschläge und Vereinbarungen nach Thema. Wie stark ein Baum kühlt, lässt sich daraus nicht ableiten. Vergleicht Messwerte in Sonne und Schatten zur gleichen Uhrzeit.', 'Il bilancio conta proposte e accordi per tema. Non misura il raffrescamento di un albero. Confrontate le misure al sole e all’ombra alla stessa ora.', 'The idea check counts proposals and agreements by topic. It cannot tell you how much a tree cools a street. Compare readings taken in sun and shade at the same time.')],
    [T('Grenzen', 'Limiti', 'Limits'), T('Welche Entscheidung muss bei Menschen bleiben? Wer kann widersprechen? Wie geht es auch ohne digitale Geräte?', 'Quali decisioni spettano alle persone? Chi può opporsi? Come procedere anche senza dispositivi digitali?', 'Which decisions must people make? Who can object? How could you take part without a digital device?')],
  ],
};

const FEEL = {
  id: 'gefuehle', name: T('Wenn das Thema belastet', 'Quando il tema pesa', 'When the topic weighs on someone'),
  items: [
    [T('Gefühle dürfen da sein.', 'Le emozioni possono esserci.', 'Feelings are allowed.'), T('Sorge, Wut oder Trauer sind verständlich. Fragt nach, statt schnell zu trösten.', 'Preoccupazione, rabbia o tristezza sono comprensibili. Fate domande invece di consolare in fretta.', 'Worry, anger or sadness are understandable. Ask, rather than comforting too quickly.')],
    [T('Keine Schreckensbilder.', 'Niente immagini scioccanti.', 'No shocking pictures.'), T('Kurze Fakten, und gleich die Frage: Was hilft dagegen? Wer kümmert sich schon darum?', 'Informazioni brevi e subito la domanda: che cosa aiuta? Chi se ne occupa già?', 'Short facts, and straight away the question: what helps? Who is already working on it?')],
    [T('Kinder sind nicht schuld.', 'I bambini non hanno colpa.', 'Children are not to blame.'), T('Sagt klar, dass Erwachsene und Politik die Verantwortung tragen. Mitreden dürfen Kinder trotzdem, das ist ihr Recht.', 'Dite chiaramente che la responsabilità è degli adulti e della politica. I bambini possono comunque partecipare: è un loro diritto.', 'Say clearly that adults and politics carry the responsibility. Children may still have a say; that is their right.')],
    [T('Gemeinsam etwas tun.', 'Fare qualcosa insieme.', 'Do something together.'), T('Ein kleiner Schritt, der wirklich passiert, hilft mehr als eine lange Liste.', 'Un piccolo passo che succede davvero aiuta più di una lunga lista.', 'One small step that really happens helps more than a long list.')],
    [T('Eigene Erlebnisse.', 'Esperienze personali.', 'Own experiences.'), T('Vielleicht hat ein Kind ein Hochwasser oder eine Mure erlebt. Kündigt das Thema vorher an.', 'Forse qualcuno ha vissuto un’alluvione o una colata di fango. Annunciate il tema in anticipo.', 'A child may have lived through a flood or a mudslide. Announce the topic beforehand.')],
    [T('Wenn eine Antwort Sorgen macht:', 'Se una risposta preoccupa:', 'If an answer worries you:'), T('Die Antworten sind anonym, sprecht also die ganze Klasse an und bietet ein Gespräch an. Holt euch Hilfe bei Schulsozialpädagogik oder Schulpsychologie.', 'Le risposte sono anonime: parlate quindi a tutta la classe e offrite un colloquio. Fatevi aiutare dal servizio psicologico o socio-pedagogico della scuola.', 'Answers are anonymous, so speak to the whole class and offer a talk. Get help from your school’s social worker or psychologist.')],
  ],
};

const LETTER = {
  id: 'eltern', name: T('Elternbrief (Vorlage)', 'Lettera ai genitori (modello)', 'Letter to parents (template)'),
  note: T('Eine Vorlage, kein geprüfter Rechtstext. Stimmt sie mit der Schulführung und den Datenschutzverantwortlichen ab. Ihr könnt den Text hier direkt ändern.', 'È un modello, non un testo legale verificato. Concordatelo con la dirigenza e con chi si occupa di privacy. Potete modificare il testo direttamente qui.', 'This is a template, not a checked legal text. Agree it with the school management and whoever is responsible for data protection. You can edit the text right here.'),
  withAi: T('mit Claude', 'con Claude', 'with Claude'), noAi: T('ohne KI', 'senza IA', 'without AI'),
  hello: T('Liebe Eltern und Erziehungsberechtigte,', 'Cari genitori e tutori,', 'Dear parents and guardians,'),
  what: T('unsere Klasse erkundet {ort} auf der Karte und, wenn vorgesehen, bei einem begleiteten Rundgang. Wir beobachten Bäume, Gebäude und Treffpunkte. Dann entwerfen wir für 2050 Ideen zu Klima, Zusammenleben, Mitsprache und KI. Wir vergleichen sie im Modell und treffen eine gemeinsame Entscheidung.', 'la classe esplora {ort} sulla mappa e, se previsto, durante un’uscita accompagnata. Osserviamo alberi, edifici e punti di ritrovo. Poi elaboriamo proposte per il 2050 su clima, convivenza, partecipazione e IA. Confrontiamo le idee nel modello e decidiamo insieme.', 'our class will explore {ort} on a map and, if arranged, on a supervised walk. We will observe trees, buildings and meeting places. We will then propose ideas for 2050 about climate, community life, participation and AI. We will compare ideas in a model and decide together.'),
  data: T('Im Fragebogen verwenden wir Tiernamen. Bitte keine echten Namen, privaten Adressen oder Fotos angeben. Die Antworten werden auf den Geräten oder dem Schulserver gesammelt. Wir prüfen sie vor der Präsentation.', 'Nel questionario usiamo nomi di animali. Evitate nomi reali, indirizzi privati e foto. Le risposte sono raccolte sui dispositivi o sul server scolastico e controllate prima della presentazione.', 'We use animal nicknames in the questionnaire. Please leave out real names, home addresses and photos. Responses are collected on devices or on the school server and reviewed before presentation.'),
  ai: T('Für einen Entwurf übermittelt die Lehrperson ausgewählte Antworten mit Tiernamen und Ortsangaben an den KI-Dienst Claude von Anthropic. Die Klasse prüft das Ergebnis. Einzelheiten zur Datenverarbeitung und Löschung werden vorab mitgeteilt.', 'Per una bozza l’insegnante invia risposte selezionate con pseudonimi e dati sul luogo al servizio di IA Claude di Anthropic. La classe verifica il risultato. I dettagli sul trattamento e sulla cancellazione saranno forniti prima dell’attività.', 'For a draft, the teacher shares selected responses, animal nicknames and location information with Anthropic’s Claude AI service. The class checks the result. Details of data handling and deletion will be provided in advance.'),
  none: T('Das Modell wird mit Stichwörtern und Markierungen erstellt. Die Antworten gehen an keinen externen KI-Dienst. Eine Veröffentlichung ist nicht vorgesehen.', 'Per il modello usiamo parole chiave e punti sulla mappa. Le risposte non vengono inviate a un servizio di IA esterno. Non è prevista la pubblicazione.', 'We will build the model using keywords and map pins. No answers will go to an external AI service. We do not plan to publish it.'),
  free: T('Die Teilnahme ist freiwillig. Kinder, die nicht mitmachen, bekommen eine gleichwertige Aufgabe. Bei Fragen meldet euch gern bei: ____________________', 'La partecipazione è facoltativa. Chi non partecipa riceve un compito equivalente. Per domande: ____________________', 'Taking part is voluntary. Children who do not take part get an equivalent task. If you have questions, contact: ____________________'),
  yes: T('☐ Mein Kind darf mitmachen.   ☐ Mein Kind soll nicht mitmachen.', '☐ Mio figlio / mia figlia può partecipare.   ☐ Preferisco che non partecipi.', '☐ My child may take part.   ☐ My child should not take part.'),
  sign: T('Name des Kindes: ____________________   Datum, Unterschrift: ______________________________', 'Nome del ragazzo / della ragazza: ____________________   Data, firma: ______________________________', 'Name of the child: ____________________   Date, signature: ______________________________'),
  town: T('unser Ort', 'il nostro paese', 'our place'),
};

const PAPER = {
  id: 'fragebogen',
  nick: T('Mein Tier und meine Zahl:', 'Il mio animale e il mio numero:', 'My animal and my number:'),
  ideas: T('Ideen:', 'Idee:', 'Ideas:'),
  mapTitle: T('Karte', 'Mappa', 'Map'),
  map: T('Schreib die Nummer der Frage an die Stelle, die du meinst. Bitte nicht dein Zuhause markieren.', 'Scrivi il numero della domanda nel punto che intendi. Per favore non segnare casa tua.', 'Write the number of the question at the spot you mean. Please do not mark your home.'),
  mapHint: T('Vor dem Drucken könnt ihr die Karte verschieben und vergrößern.', 'Prima di stampare potete spostare e ingrandire la mappa.', 'You can move and zoom the map before printing.'),
  type: T('Später eintippen: Fragebogen öffnen, Tier wählen, Antworten übertragen, abschicken, „Nächste Person“.', 'Per inserirle dopo: aprire il questionario, scegliere l’animale, copiare le risposte, inviare, “Prossima persona”.', 'To type them in later: open the questionnaire, choose the animal, copy the answers, send, “Next person”.'),
};
const SOURCES = {id: 'quellen', name: T('Quellen der Fakten', 'Fonti delle informazioni', 'Sources of the facts'),
  text: T('Quellen zu den Texten an den Stationen. Achtet darauf, für welchen Ort und welches Jahr eine Angabe gilt.', 'Fonti per i testi delle tappe. Controllate il luogo e l’anno a cui si riferisce ogni dato.', 'Sources for the station notes. Check which place and year each figure refers to.')};

// ---------- the page helpers ----------
let mapRequest = null;
const notes = [];
const letters = new Map();
const link = id => sheetLink(params, id);
const walk = () => walkSheet(place, link('strategie'));

// ---------- the page ----------
const onServer = document.documentElement.hasAttribute('data-server');
const view = document.getElementById('view'), params = new URLSearchParams(location.search);
let cls = {questions: 'short', place: {name: ''}}, store = null, withAi = false, only = params.get('blatt'), map = null, place = null;

const sheet = (s, name, body, cls = '') => `<section class="sheet ${cls}" id="${s.id}"><header><h2>${name}</h2><button type="button" class="link noprint" data-print="${s.id}">${p(W.print)}</button></header>${body}</section>`;

let paperGroup = '';
function groupPaper(flow) {
  const age = levelFor(cls.age);
  const blocks = flow.filter(s => s.chapter && (!paperGroup || s.chapter.id === paperGroup || s.chapter.id === 'own'));
  return `<div class="group-filters noprint">
    <label>${esc(t('tAge'))}<select class="t" id="paperLevel">${Object.entries(LEVELS).map(([v, name]) =>
      `<option value="${v}" ${v === age ? 'selected' : ''}>${p(name)}</option>`).join('')}</select></label>
    <label>${esc(t('kGroupPick'))}<select class="t" id="paperGroup"><option value="">${esc(t('tAllGroups'))}</option>
    ${GROUPS.map(g => `<option value="${g.id}" ${g.id === paperGroup ? 'selected' : ''}>${p(g.name)}</option>`).join('')}</select></label>
  </div>
  ${blocks.map(({chapter: ch, no}) => {
    const qs = flow.filter(s => s.no === no && s.q);
    return `<article class="group-sheet">
      <div class="top-line"><span>${esc(cls.place?.name || t('appName'))}, ${p(LEVELS[age])}</span><span>${p(PAPER.nick)} ___________</span></div>
      <h3>${p(ch.name)}</h3><p>${p(ch.intro)}</p>
      ${qs.map(({q}, i) => `<div class="q"><b>${i + 1}. ${p(q.q)}</b><div class="line"></div><div class="line"></div></div>`).join('')}
      <p class="muted">${esc(t('kGroupPrivacy'))}</p>
    </article>`;
  }).join('')}`;
}

function paper() {
  const flow = flowFor(cls), young = isYoung(cls); let nr = 0;
  const lines = n => '<div class="line"></div>'.repeat(n);
  const picker = `<div class="seg noprint" id="set">${['mini', 'short', 'long', 'groups', ...(cls.pick?.length || cls.questions === 'custom' ? ['custom'] : [])].map(v => `<button type="button" data-v="${v}" aria-pressed="${cls.questions === v}">${esc(t({mini: 'tMini', short: 'tShort', long: 'tLong', groups: 'tGroups', custom: 'tCustom'}[v]))}</button>`).join('')}</div>`;
  const content = cls.questions === 'groups' ? groupPaper(flow) : `
    <p class="muted noprint">${esc(t('tQCount', {q: flow.filter(s => s.q).length, s: flow.stations, m: minutesFor(cls)}))}. ${p(PAPER.type)}</p>
    <div class="top-line"><span>${esc(t('appName'))}${cls.place?.name ? `, ${esc(cls.place.name)}` : ''}</span><span>${p(PAPER.nick)} ______________</span></div>
    <p>${esc(t(onServer ? 'kPrivacy' : 'kPrivacyWeb'))}</p>
    ${flow.map(s => {
      if (s.chapter) { const facts = factsFor(s.chapter, cls); return `<div class="st"><h3>${p(s.chapter.name)}</h3><p>${p(s.chapter.intro)}</p>${facts.map(f => `<p>${p(young && f.kid || f.text)} <small>(${esc(f.src)})</small></p>`).join('')}${s.chapter.id === 'climate' ? `<p>${esc(t('kFeel'))}</p>` : ''}</div>`; }
      const q = wording(s.q, young), sparks = pick(q.sparks);
      return `<div class="q"><b>${++nr}. ${p(q.q)}</b>${sparks.length ? `<small>${p(PAPER.ideas)} ${sparks.map(esc).join(', ')}</small>` : ''}${lines(young ? 4 : 5)}</div>`;
    }).join('')}
    `;
  return `${picker}${content}<div class="mapsheet" id="mapsheet" hidden><h3>${p(PAPER.mapTitle)}</h3><p>${p(PAPER.map)}</p><p class="muted noprint">${p(PAPER.mapHint)}</p><div class="pinmap"><canvas></canvas><div class="zoom"><button type="button" data-z=".7" aria-label="${esc(t('kZoomIn'))}">+</button><button type="button" data-z="1.45" aria-label="${esc(t('kZoomOut'))}">−</button></div></div></div>`;
}

function paint() {
  const facts = CHAPTERS.flatMap(c => c.facts);
  const all = [
    [PLAN, PLAN.name, () => `<p>${p(PLAN.fits)}</p>${PLAN.parts.map(([h, rows]) => `<h3>${p(h)}</h3>${rows[0][0] ? `<table>${rows.map(([m, x]) => `<tr><td>${m} min</td><td>${p(x)}</td></tr>`).join('')}</table>` : rows.map(([, x]) => `<p>${p(x)}</p>`).join('')}`).join('')}<h3>${p(PLAN.other[0])}</h3>${list(PLAN.other[1])}`],
    [RUNDE, RUNDE.name, walk, 'paper walk'],
    [STRATEGIE, STRATEGIE.name, () => strategySheet(cls.place?.name, link('beschluss')), 'paper'],
    [DECISION, DECISION.name, () => decisionSheet(cls.place?.name, notes), 'paper'],
    [{id: 'karten'}, T('Gesprächskarten', 'Carte di discussione', 'Discussion cards'), () => `<div class="cards">${CARDS.map(([k, n, x], i) => `<article><span class="cap">${i + 1}. ${p(k)}</span><b>${p(n)}</b><p>${p(x)}</p></article>`).join('')}</div>`],
    [PLAY, PLAY.name, () => `<p>${p(PLAY.text)}</p><div class="cards">${PLAY.roles.map(([n, x]) => `<article><b>${p(n)}</b><p>${p(x)}</p></article>`).join('')}</div>${list(PLAY.steps, 'ol')}`],
    [KI, KI.name, () => list(KI.items)],
    [FEEL, FEEL.name, () => list(FEEL.items)],
    [LETTER, LETTER.name, () => { const ort = cls.place?.name || pick(LETTER.town); return `<p class="muted noprint">${p(LETTER.note)}</p><div class="seg noprint" id="letterAi"><button type="button" data-v="1" aria-pressed="${withAi}">${p(LETTER.withAi)}</button><button type="button" data-v="" aria-pressed="${!withAi}">${p(LETTER.noAi)}</button></div>
      <div class="letter" contenteditable="true" spellcheck="false" style="margin-top:12px">${[LETTER.hello, LETTER.what, LETTER.data, withAi ? LETTER.ai : LETTER.none, LETTER.free, LETTER.yes, LETTER.sign].map(x => `<p>${esc(pick(x).replace('{ort}', ort))}</p>`).join('')}</div>`; }],
    [PAPER, {[lang]: t('tPaper')}, paper, 'paper'],
    [SOURCES, SOURCES.name, () => `<p>${p(SOURCES.text)}</p><ul class="srcs">${facts.map(f => `<li>${p(f.text)}<br><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.src)}</a></li>`).join('')}</ul>`],
  ];
  const shown = only ? all.filter(([s]) => s.id === only) : all;
  if (!shown.length) { only = null; return paint(); }
  map?.close(); map = null;
  view.innerHTML = `<h1>${only ? '' : p(W.title)}</h1>${only ? `<p class="noprint"><a href="${esc(link())}">${p(W.all)}</a></p>` : `<p class="lead">${p(W.lead)}</p><nav class="toc">${all.map(([s, n]) => `<a href="#${s.id}">${p(n)}</a>`).join('')}</nav>`}
    ${shown.map(([s, n, body, c]) => sheet(s, p(n), body(), c)).join('')}`;
  if (only) view.querySelector('h1').remove();
  const letter = view.querySelector('.letter');
  if (letter) {
    const key = lang + withAi;
    if (letters.has(key)) letter.innerText = letters.get(key);
    letter.oninput = () => letters.set(key, letter.innerText);
  }
  view.querySelectorAll('[data-answer]').forEach(field => field.oninput = () => { notes[field.dataset.answer] = field.innerText; });
  const level = view.querySelector('#paperLevel'), group = view.querySelector('#paperGroup');
  if (level) level.onchange = () => { cls = {...cls, age: level.value}; paint(); };
  if (group) group.onchange = () => { paperGroup = group.value; paint(); };
  drawPlace();
}


// The walk and the questionnaire use the same local map.
async function loadPlace(at) {
  const [{inProvince}, orte] = await Promise.all([import('./geo.js'), import('./orte.js')]);
  const site = at ? inProvince(at.E, at.N) ? await orte.loadLiveSite(at.E, at.N, {schoolName: cls.place.school || null}) : null : await store.pupil.site(cls);
  if (!site) throw Error('no map');
  const origin = {...cls.place, E: site.E, N: site.N, name: cls.place?.name || site.name || ''};
  return {site, name: origin.name, look: placeLinks(origin).today, wish: params.get('runde')};
}

// the class's own map as the last page of the paper version
async function drawPlace() {
  map?.close(); map = null;
  const box = view.querySelector('#mapsheet');
  if (!box || !cls.place?.realMap || !mapRequest) return;
  try {
    const [{PinMap}, site] = await Promise.all([import('./pinmap.js'), mapRequest.then(p => p.site)]);
    if (!site || !box.isConnected) return;
    box.hidden = false;
    map = new PinMap(box.querySelector('canvas'), site, {span: 620});
    box.querySelector('.zoom').onclick = e => { const b = e.target.closest('button'); if (b) map.zoom(+b.dataset.z); };
  } catch (e) { console.warn(e); }
}

view.addEventListener('click', e => {
  const print = e.target.closest('[data-print]'), set = e.target.closest('#set button'), ai = e.target.closest('#letterAi button');
  if (print) {
    document.body.dataset.only = print.dataset.print;
    const s = document.getElementById(print.dataset.print); s.classList.add('only');
    addEventListener('afterprint', () => { delete document.body.dataset.only; s.classList.remove('only'); }, {once: true});
    window.print();
  }
  if (set) { const y = scrollY; cls = {...cls, questions: set.dataset.v}; paint(); scrollTo(0, y); }
  if (e.target.closest('[data-stops-link]')) copyLink(withWish(place.look, place.walks.wish), view.querySelector('.stops .said'));
  newWalk(e);
  if (ai) { const y = scrollY; withAi = Boolean(ai.dataset.v); paint(); scrollTo(0, y); }
});

// another length, or a place more or less
function newWalk(e) {
  if (!handle(place?.walks, e)) return; const y = scrollY, root = () => document.getElementById(RUNDE.id);
  toAddress(place.walks.wish); redraw(root, () => { root().outerHTML = sheet(RUNDE, p(RUNDE.name), walk(), 'paper walk'); }); scrollTo(0, y);
}
view.addEventListener('change', newWalk);

langSwitch(document.getElementById('langs'), () => paint());
applyTexts();
(async () => {
  if (params.get('k') || params.has('lokal')) {
    try {
      store = await import('./store.js');
      cls = await store.pupil.classFor(params.get('k') || '');
      if (cls.lang && cls.lang !== lang && !localStorage.getItem('zk-lang')) { setLang(cls.lang); applyTexts(); }
    } catch (e) { console.warn(e); }
  }
  const E = Number(params.get('E')), N = Number(params.get('N')), spot = !store && E > 1e5 && N > 1e6;
  if (spot) cls.place = {E, N, name: params.get('name') || '', school: params.get('school') || '', realMap: true};
  if (cls.place?.realMap && (!only || ['runde', 'fragebogen'].includes(only))) {
    place = {wait: true};
    mapRequest = loadPlace(spot ? {E, N} : null);
    mapRequest.then(p => { place = p; }).catch(e => { console.warn(e); place = {fail: true}; }).then(() => {
      const el = document.getElementById(RUNDE.id);
      if (!el) return;
      const before = el.getBoundingClientRect();
      el.outerHTML = sheet(RUNDE, p(RUNDE.name), walk(), 'paper walk');
      const current = document.getElementById(RUNDE.id);
      if (before.bottom < 0) scrollBy(0, current.getBoundingClientRect().height - before.height);
      if (location.hash === '#' + RUNDE.id) current.scrollIntoView();
    });
  }
  paint();
  if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView();
})();
