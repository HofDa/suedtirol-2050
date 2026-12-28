// Material for the lesson, to read on the screen or print: plan, discussion
// cards, role play, notes on AI and on worries, a letter for parents, the
// class's questions on paper, and the sources of every fact.
import {KONTAKT} from './kontakt.js';
import {t, pick, lang, setLang, applyTexts, langSwitch} from './texts.js';
import './texts-klasse.js';
import {CHAPTERS, flowFor, minutesFor, factsFor, wording, isYoung} from './questions.js';

const T = (de, it, en) => ({de, it, en});
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
const p = o => esc(pick(o));
const list = (items, tag = 'ul') => `<${tag}>${items.map(i => `<li>${Array.isArray(i) ? `<b>${p(i[0])}</b> ${p(i[1])}` : p(i)}</li>`).join('')}</${tag}>`;

const W = {
  title: T('Unterrichtsmaterial', 'Materiale per la lezione', 'Lesson material'),
  lead: T('Zwei Unterrichtsstunden zu einer Frage: Wie soll unser Ort 2050 aussehen? Es geht um Klima und Energie, aber genauso darum, wie wir zusammenleben, wer entscheidet und wofür wir KI wollen.', 'Due ore di lezione su una domanda: come deve essere il nostro paese nel 2050? Si parla di clima ed energia, ma anche di come viviamo insieme, di chi decide e di quando vogliamo usare l’IA.', 'Two lessons on one question: what should our place look like in 2050? They cover climate and energy, and just as much how we live together, who decides and what we want AI for.'),
  print: T('Nur das drucken', 'Stampa solo questo', 'Print only this'),
  all: T('Alles Material ansehen', 'Vedi tutto il materiale', 'See all the material'),
};

const PLAN = {
  id: 'plan', e: '🗓️', name: T('Stundenplan', 'Programma', 'Lesson plan'),
  fits: T('Passt in Südtirols Schulen zum Lernbereich „Gesellschaftliche Bildung“ (Nachhaltigkeit, Politik und Recht, Digitalisierung), dazu Geografie und Sprachen. In Tirol passt es zu den fächerübergreifenden Themen Politische Bildung, Umweltbildung für nachhaltige Entwicklung, Informatische Bildung und Medienbildung.', 'Nelle scuole altoatesine si collega all’educazione civica, alla geografia e alle lingue. In Tirolo si collega ai temi trasversali: educazione politica, educazione ambientale per lo sviluppo sostenibile, informatica e media.', 'In South Tyrol’s schools it fits civic education, geography and languages. In Tyrol it fits the cross-curricular themes: civic education, environmental education for sustainable development, computing and media literacy.'),
  parts: [
    [T('Vorher (ungefähr 20 Minuten)', 'Prima (circa 20 minuti)', 'Beforehand (about 20 minutes)'), [
      [null, T('Klasse anlegen, Alter und Fragen wählen, den Fragebogen selbst einmal ausprobieren.', 'Creare la classe, scegliere età e domande, provare una volta il questionario.', 'Set up the class, choose age group and questions, try the questionnaire once yourselves.')],
      [null, T('Zustimmung einholen, wie eure Schule es verlangt. Eine Vorlage für den Elternbrief steht weiter unten.', 'Chiedere i consensi previsti dalla vostra scuola. Più sotto c’è un modello di lettera ai genitori.', 'Get the consent your school requires. There is a template for a letter to parents below.')],
    ]],
    [T('Stunde 1: Vorstellen', 'Lezione 1: immaginare', 'Lesson 1: Imagine'), [
      [5, T('Ankommen: Was hat sich in unserem Ort verändert, seit eure Großeltern klein waren? Was soll nie verschwinden?', 'Inizio: che cosa è cambiato nel nostro paese da quando i vostri nonni erano piccoli? Che cosa non deve mai sparire?', 'Start: what has changed in our place since your grandparents were small? What should never disappear?')],
      [5, T('Regeln: Tiernamen statt echter Namen. Es gibt keine falschen Antworten. Auch eine KI liest später mit.', 'Regole: nomi di animali al posto dei nomi veri. Non ci sono risposte sbagliate. Più tardi legge anche un’IA.', 'Rules: animal names instead of real names. There are no wrong answers. An AI will read along later.')],
      [30, T('Fragebogen: allein oder zu zweit durch die Stationen. Oben kann man jede Station antippen, so könnt ihr eine davon auch gemeinsam machen.', 'Questionario: da soli o in coppia attraverso le tappe. In alto si può toccare ogni tappa, così potete farne una tutti insieme.', 'Questionnaire: go through the stations alone or in pairs. Any station can be tapped at the top, so you can also do one of them together.')],
      [10, T('Austausch zu zweit: Erzählt euch eure verrückteste Idee. Lassen sich die beiden verbinden?', 'Scambio in coppia: raccontatevi l’idea più pazza. Si possono unire le due?', 'Share in pairs: tell each other your wildest idea. Can the two be combined?')],
    ]],
    [T('Dazwischen (ungefähr 15 Minuten)', 'Nel frattempo (circa 15 minuti)', 'In between (about 15 minutes)'), [
      [null, T('Antworten lesen, Unpassendes ausblenden, die Welt bauen lassen und kurz selbst hineinschauen.', 'Leggere le risposte, nascondere quelle inadatte, far costruire il mondo e darci un’occhiata.', 'Read the answers, hide what does not fit, have the world built and take a quick look yourselves.')],
    ]],
    [T('Stunde 2: Prüfen und entscheiden', 'Lezione 2: verificare e decidere', 'Lesson 2: Check and decide'), [
      [15, T('Welt erkunden: erst der Rundgang am Smartboard, dann in Gruppen. Jedes Kind sucht die eigene Idee.', 'Esplorare il mondo: prima la visita guidata alla lavagna digitale, poi a gruppi. Ognuno cerca la propria idea.', 'Explore the world: first the guided tour on the smartboard, then in groups. Everyone looks for their own idea.')],
      [10, T('Die KI prüfen (Gesprächskarte 7): Was hat sie verstanden, was verdreht, was erfunden?', 'Controllare l’IA (carta 7): che cosa ha capito, che cosa ha cambiato, che cosa ha inventato?', 'Check the AI (card 7): what did it understand, what did it twist, what did it invent?')],
      [15, T('Zwei oder drei Gesprächskarten in Gruppen. Mit mehr Zeit: das Rollenspiel „Der Parkplatz“.', 'Due o tre carte di discussione a gruppi. Con più tempo: il gioco di ruolo “Il parcheggio”.', 'Two or three discussion cards in groups. With more time: the role play “The car park”.')],
      [10, T('Hinter dem Knopf ℹ️ in der Welt stehen Vereinbarungen und erste Schritte. Die Klasse streicht, ändert, ergänzt und wählt einen Schritt, der wirklich beginnt.', 'Nel mondo, dietro il pulsante ℹ️, ci sono accordi e primi passi. La classe cancella, modifica, aggiunge e sceglie un passo che inizia davvero.', 'Behind the ℹ️ button in the world there are agreements and first steps. The class deletes, changes, adds, and picks one step that really starts.')],
    ]],
  ],
  sendIn: [T('Dazwischen (plant dafür genug Zeit ein)', 'Nel frattempo (prevedete abbastanza tempo)', 'In between (allow enough time)'), [
    [null, T('Antworten lesen, Unpassendes ausblenden und uns die Klassendatei schicken. Das dauert ungefähr 15 Minuten.', 'Leggere le risposte, nascondere quelle inadatte e mandarci il file della classe. Ci vogliono circa 15 minuti.', 'Read the answers, hide what does not fit and send us the class file. This takes about 15 minutes.')],
    [null, T('Wir bauen die Welt mit der KI Claude und stellen sie online. Legt Stunde 2 erst fest, wenn der Link funktioniert.', 'Noi costruiamo il mondo con l’IA Claude e lo mettiamo online. Fissate la lezione 2 solo quando il link funziona.', 'We build the world with the AI Claude and put it online. Only fix the date of lesson 2 once the link works.')],
  ]],
  other: [T('Wenn es anders sein muss', 'Se serve fare diversamente', 'If it has to be different'), [
    [T('Wenig Zeit:', 'Poco tempo:', 'Little time:'), T('Fragen „Kurz“ wählen, das sind sechs Fragen, eine je Thema.', 'Scegliere le domande “Breve”: sono sei, una per tema.', 'Choose the “Short” questions: six of them, one per topic.')],
    [T('6 bis 9 Jahre:', '6–9 anni:', 'Ages 6 to 9:'), T('Altersgruppe einstellen, dann sind Fragen und Fakten einfacher. Zu zweit arbeiten oder gemeinsam erzählen und mitschreiben.', 'Impostare la fascia d’età: domande e informazioni diventano più semplici. Lavorare in coppia oppure raccontare insieme mentre voi scrivete.', 'Set the age group: questions and facts become simpler. Work in pairs, or talk together while you write.')],
    [T('Ohne Tablets:', 'Senza tablet:', 'No tablets:'), T('Fragebogen auf Papier drucken (unten) und die Antworten danach eintippen.', 'Stampare il questionario (sotto) e poi inserire le risposte al computer.', 'Print the questionnaire (below) and type in the answers afterwards.')],
    [T('Ohne KI:', 'Senza IA:', 'Without AI:'), T('„Sofort aus Antworten bauen“ sucht nur nach Stichwörtern. Dabei werden die Antworten nirgendwohin geschickt.', '“Costruisci subito dalle risposte” cerca solo parole chiave. In questo caso le risposte non vengono inviate da nessuna parte.', '“Build instantly from answers” only looks for keywords. The answers are not sent anywhere then.')],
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
  [AI, T('Hier hat eine KI mitgebaut', 'Qui ha costruito anche un’IA', 'An AI helped build this'), T('Vergleicht eure Antworten mit der Welt. Was hat sie gut verstanden? Was falsch, weggelassen oder dazuerfunden? Wem fällt das auf, und wer darf es ändern?', 'Confrontate le vostre risposte con il mondo. Che cosa ha capito bene? Che cosa ha sbagliato, tralasciato o inventato? Chi se ne accorge e chi può cambiarlo?', 'Compare your answers with the world. What did it understand well? What is wrong, left out or invented? Who notices, and who may change it?')],
  [AI, T('Lohnt sich das?', 'Ne vale la pena?', 'Is it worth it?'), T('Eine KI hilft, Strom zu sparen, braucht aber selbst Strom. Woran merkt ihr, ob es sich lohnt? Wofür würdet ihr keine KI nehmen?', 'Un’IA aiuta a risparmiare elettricità, ma ne consuma. Come capite se ne vale la pena? Per che cosa non usereste l’IA?', 'An AI helps save electricity but uses electricity itself. How can you tell whether it is worth it? What would you not use AI for?')],
  [CLI, T('Was schützt uns?', 'Che cosa ci protegge?', 'What protects us?'), T('Geht durch eure Welt: Was hilft bei Hitze, was bei Starkregen? Welche Stelle in unserem echten Ort bräuchte das am dringendsten?', 'Girate nel vostro mondo: che cosa aiuta con il caldo, che cosa con le piogge forti? Quale punto del nostro vero paese ne avrebbe più bisogno?', 'Walk through your world: what helps against heat, what against heavy rain? Which spot in our real place needs it most?')],
  [CLI, T('Jetzt anfangen', 'Iniziare adesso', 'Start now'), T('Welche Idee kann in diesem Schuljahr beginnen? Wen müssen wir fragen? Was erledigen wir bis nächste Woche?', 'Quale idea può iniziare quest’anno scolastico? A chi dobbiamo chiedere? Che cosa facciamo entro la prossima settimana?', 'Which idea can start this school year? Who do we have to ask? What will we get done by next week?')],
];

const PLAY = {
  id: 'rollenspiel', e: '🎭', name: T('Rollenspiel: Der Parkplatz', 'Gioco di ruolo: il parcheggio', 'Role play: The car park'),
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
  id: 'ki', e: '🤖', name: T('Die KI in diesem Projekt', 'L’IA in questo progetto', 'The AI in this project'),
  items: [
    [T('Was sie macht:', 'Che cosa fa:', 'What it does:'), T('Claude, ein Sprachmodell der Firma Anthropic, liest die eingeblendeten Antworten und schreibt einen Bauplan: welcher Ort wohin kommt und was dazu erklärt wird. Die 3D-Häuser selbst zeichnet ein gewöhnliches Programm.', 'Claude, un modello linguistico dell’azienda Anthropic, legge le risposte visibili e scrive un progetto: quale luogo va dove e come viene spiegato. Le case 3D le disegna un normale programma.', 'Claude, a language model made by the company Anthropic, reads the visible answers and writes a building plan: what goes where and how it is explained. The 3D houses themselves are drawn by an ordinary program.')],
    [T('Was sie bekommt:', 'Che cosa riceve:', 'What it receives:'), T('Antworten mit Tiernamen, Markierungen auf der Karte, Ortsname, Altersgruppe und eine Beschreibung der Karte. Keine echten Namen, solange niemand sie in eine Antwort schreibt.', 'Le risposte con i nomi di animali, i punti sulla mappa, il nome del paese, la fascia d’età e una descrizione della mappa. Nessun nome vero, a meno che qualcuno lo scriva in una risposta.', 'Answers with animal names, marks on the map, the name of the place, the age group and a description of the map. No real names, as long as nobody writes one in an answer.')],
    [T('Was schiefgehen kann:', 'Che cosa può andare storto:', 'What can go wrong:'), T('Sie kann Antworten falsch verstehen, Ungewöhnliches glattbügeln oder etwas dazuerfinden. Deshalb steht bei jedem Ort, von wem die Idee kommt.', 'Può capire male le risposte, rendere banali le idee insolite o aggiungere cose inventate. Per questo in ogni luogo c’è scritto di chi è l’idea.', 'It can misunderstand answers, smooth over unusual ideas or make things up. That is why every place says whose idea it is.')],
    [T('Zum Vergleichen:', 'Per confrontare:', 'To compare:'), T('Baut die Welt einmal mit „Sofort aus Antworten bauen“ und einmal mit Claude. Was ist anders? Wo ist das einfache Programm sogar besser?', 'Costruite il mondo una volta con “Costruisci subito dalle risposte” e una volta con Claude. Che cosa cambia? Dove il programma semplice è addirittura migliore?', 'Build the world once with “Build instantly from answers” and once with Claude. What is different? Where is the simple program even better?')],
    [T('Zahlen in der Welt:', 'I numeri nel mondo:', 'Numbers in the world:'), T('Abkühlung, Energie und Punkte sind Spielwerte. Sie sind keine Vorhersage.', 'Raffrescamento, energia e punti sono valori di gioco. Non sono una previsione.', 'Cooling, energy and points are game values. They are not a forecast.')],
  ],
};

const FEEL = {
  id: 'gefuehle', e: '💛', name: T('Wenn das Thema belastet', 'Quando il tema pesa', 'When the topic weighs on someone'),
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
  id: 'eltern', e: '✉️', name: T('Elternbrief (Vorlage)', 'Lettera ai genitori (modello)', 'Letter to parents (template)'),
  note: T('Eine Vorlage, kein geprüfter Rechtstext. Stimmt sie mit der Schulführung und den Datenschutzverantwortlichen ab. Ihr könnt den Text hier direkt ändern.', 'È un modello, non un testo legale verificato. Concordatelo con la dirigenza e con chi si occupa di privacy. Potete modificare il testo direttamente qui.', 'This is a template, not a checked legal text. Agree it with the school management and whoever is responsible for data protection. You can edit the text right here.'),
  withAi: T('mit Claude', 'con Claude', 'with Claude'), noAi: T('ohne KI', 'senza IA', 'without AI'),
  hello: T('Liebe Eltern und Erziehungsberechtigte,', 'Cari genitori e tutori,', 'Dear parents and guardians,'),
  what: T('unsere Klasse beschäftigt sich mit der Frage, wie {ort} im Jahr 2050 aussehen soll: Klima und Natur, Zusammenleben, Mitbestimmen und der Umgang mit künstlicher Intelligenz (KI). Die Kinder beantworten dazu offene Fragen. Aus den Antworten entsteht eine 3D-Welt, die die Klasse gemeinsam erkundet.', 'la nostra classe si chiede come dovrà essere {ort} nel 2050: clima e natura, convivenza, partecipazione e uso dell’intelligenza artificiale (IA). I ragazzi rispondono a domande aperte. Dalle risposte nasce un mondo 3D che la classe esplora insieme.', 'our class is working on the question of what {ort} should look like in 2050: climate and nature, living together, having a say and dealing with artificial intelligence (AI). The children answer open questions. Their answers become a 3D world that the class explores together.'),
  data: T('Die Kinder verwenden Tiernamen, zum Beispiel „Fuchs 3“. Echte Namen, Adressen oder Fotos werden nicht erfasst. Die Antworten liegen auf den Geräten oder dem Server der Klasse und können jederzeit gelöscht werden.', 'I ragazzi usano nomi di animali, per esempio “Volpe 3”. Non vengono raccolti nomi veri, indirizzi o foto. Le risposte restano sui dispositivi o sul server della classe e possono essere cancellate in qualsiasi momento.', 'The children use animal names, for example “Fox 3”. No real names, addresses or photos are collected. The answers are kept on the class’s devices or server and can be deleted at any time.'),
  ai: T('Zum Bauen der Welt schickt die Lehrperson die Antworten ohne Namen an die KI Claude der Firma Anthropic (USA). Dort werden sie gespeichert (über eine Schnittstelle in der Regel 30 Tage, bei claude.ai im Konto der Lehrperson, bis sie den Chat löscht). Die Lehrperson liest vorher alle Antworten und nimmt heraus, was nicht weitergegeben werden soll.', 'Per costruire il mondo l’insegnante invia le risposte, senza nomi, all’IA Claude dell’azienda Anthropic (USA). Lì vengono conservate (tramite interfaccia di norma per 30 giorni, su claude.ai nell’account dell’insegnante finché non elimina la chat). Prima l’insegnante legge tutte le risposte e toglie ciò che non deve essere trasmesso.', 'To build the world, the teacher sends the answers, without names, to the AI Claude made by the company Anthropic (USA). They are stored there (normally 30 days through the interface for programs; on claude.ai in the teacher’s account until the chat is deleted). The teacher reads all answers first and takes out anything that should not be passed on.'),
  aiWeb: T('Die Lehrperson liest alle Antworten und nimmt heraus, was nicht weitergegeben werden soll. Den Rest schickt sie mit Tiernamen an das Projekt „Unser Ort 2050“ ({team}). Dort baut die KI Claude der Firma Anthropic (USA) daraus die 3D-Welt. Die fertige Welt steht öffentlich im Internet. Darin kommen Tiernamen und Ideen vor, aber keine Namen von Kindern. Auf Wunsch wird sie wieder entfernt.', 'L’insegnante legge tutte le risposte e toglie ciò che non deve essere trasmesso. Il resto lo invia, con i nomi di animali, al progetto “Unser Ort 2050” ({team}). Lì l’IA Claude dell’azienda Anthropic (USA) ne ricava il mondo 3D. Il mondo finito è pubblico su internet. Vi compaiono nomi di animali e idee, ma nessun nome dei ragazzi. Su richiesta viene rimosso.', 'The teacher reads all answers and takes out anything that should not be passed on. The rest is sent, with animal names, to the project “Unser Ort 2050” ({team}). There the AI Claude made by the company Anthropic (USA) turns it into the 3D world. The finished world is public on the internet. It shows animal names and ideas, but no names of children. It is removed again on request.'),
  none: T('Die Welt wird auf dem Gerät oder Server der Schule gebaut. Es wird keine KI verwendet, die Antworten werden nicht weitergegeben.', 'Il mondo viene costruito sul dispositivo o sul server della scuola. Non viene usata nessuna IA e le risposte non vengono trasmesse.', 'The world is built on the school’s device or server. No AI is used, and the answers are not passed on.'),
  free: T('Die Teilnahme ist freiwillig. Kinder, die nicht mitmachen, bekommen eine gleichwertige Aufgabe. Bei Fragen meldet euch gern bei: ____________________', 'La partecipazione è facoltativa. Chi non partecipa riceve un compito equivalente. Per domande: ____________________', 'Taking part is voluntary. Children who do not take part get an equivalent task. If you have questions, contact: ____________________'),
  yes: T('☐ Mein Kind darf mitmachen.   ☐ Mein Kind soll nicht mitmachen.', '☐ Mio figlio / mia figlia può partecipare.   ☐ Preferisco che non partecipi.', '☐ My child may take part.   ☐ My child should not take part.'),
  sign: T('Name des Kindes: ____________________   Datum, Unterschrift: ______________________________', 'Nome del ragazzo / della ragazza: ____________________   Data, firma: ______________________________', 'Name of the child: ____________________   Date, signature: ______________________________'),
  town: T('unser Ort', 'il nostro paese', 'our place'),
};

const PAPER = {
  id: 'fragebogen', e: '🖨️',
  nick: T('Mein Tier und meine Zahl:', 'Il mio animale e il mio numero:', 'My animal and my number:'),
  ideas: T('Ideen:', 'Idee:', 'Ideas:'),
  mapTitle: T('Karte', 'Mappa', 'Map'),
  map: T('Schreib die Nummer der Frage an die Stelle, die du meinst. Bitte nicht dein Zuhause markieren.', 'Scrivi il numero della domanda nel punto che intendi. Per favore non segnare casa tua.', 'Write the number of the question at the spot you mean. Please do not mark your home.'),
  mapHint: T('Vor dem Drucken könnt ihr die Karte verschieben und vergrößern.', 'Prima di stampare potete spostare e ingrandire la mappa.', 'You can move and zoom the map before printing.'),
  type: T('Später eintippen: Fragebogen öffnen, Tier wählen, Antworten übertragen, abschicken, „Nächste Person“.', 'Per inserirle dopo: aprire il questionario, scegliere l’animale, copiare le risposte, inviare, “Prossima persona”.', 'To type them in later: open the questionnaire, choose the animal, copy the answers, send, “Next person”.'),
};
const SOURCES = {id: 'quellen', e: '🔎', name: T('Quellen der Fakten', 'Fonti delle informazioni', 'Sources of the facts'),
  text: T('Diese Fakten stehen im Fragebogen. Jeder wurde im Dezember 2026 auf der genannten Seite nachgelesen.', 'Queste informazioni compaiono nel questionario. Ognuna è stata verificata a dicembre 2026 sulla pagina indicata.', 'These facts appear in the questionnaire. Each was checked against the page named in December 2026.')};

// ---------- the page ----------
const onServer = document.documentElement.hasAttribute('data-server');
const view = document.getElementById('view'), params = new URLSearchParams(location.search);
let cls = {questions: 'short', place: {name: ''}}, store = null, withAi = true, only = params.get('blatt'), map = null;

const sheet = (s, name, body, cls = '') => `<section class="sheet ${cls}" id="${s.id}"><header><h2>${s.e} ${name}</h2><button type="button" class="btn sec small noprint" data-print="${s.id}">🖨️ ${p(W.print)}</button></header>${body}</section>`;

function paper() {
  const flow = flowFor(cls), young = isYoung(cls); let nr = 0;
  const lines = n => '<div class="line"></div>'.repeat(n);
  return `<div class="seg noprint" id="set">${['mini', 'short', 'long', ...(cls.questions === 'custom' ? ['custom'] : [])].map(v => `<button type="button" data-v="${v}" aria-pressed="${cls.questions === v}">${esc(t({mini: 'tMini', short: 'tShort', long: 'tLong', custom: 'tCustom'}[v]))}</button>`).join('')}</div>
    <p class="muted noprint">${esc(t('tQCount', {q: flow.filter(s => s.q).length, s: flow.stations, m: minutesFor(cls)}))}. ${p(PAPER.type)}</p>
    <div class="top-line"><span>${esc(t('appName'))}${cls.place?.name ? ` · ${esc(cls.place.name)}` : ''}</span><span>${p(PAPER.nick)} ______________</span></div>
    <p>${esc(t(onServer ? 'kPrivacy' : 'kPrivacyWeb'))}</p>
    ${flow.map(s => {
      if (s.chapter) { const facts = factsFor(s.chapter, cls); return `<div class="st"><h3>${s.chapter.e} ${p(s.chapter.name)}</h3><p>${p(s.chapter.intro)}</p>${facts.map(f => `<p>💡 ${p(young && f.kid || f.text)} <small>(${esc(f.src)})</small></p>`).join('')}${s.chapter.id === 'climate' ? `<p>💛 ${esc(t('kFeel'))}</p>` : ''}</div>`; }
      const q = wording(s.q, young), sparks = pick(q.sparks);
      return `<div class="q"><b>${++nr}. ${p(q.q)}</b>${sparks.length ? `<small>${p(PAPER.ideas)} ${sparks.map(esc).join(' · ')}</small>` : ''}${lines(young ? 4 : 5)}</div>`;
    }).join('')}
    <div class="mapsheet" id="mapsheet" hidden><h3>🗺️ ${p(PAPER.mapTitle)}</h3><p>${p(PAPER.map)}</p><p class="muted noprint">${p(PAPER.mapHint)}</p><div class="pinmap"><canvas></canvas><div class="zoom"><button type="button" data-z=".7" aria-label="${esc(t('kZoomIn'))}">+</button><button type="button" data-z="1.45" aria-label="${esc(t('kZoomOut'))}">−</button></div></div></div>`;
}

function paint() {
  const facts = CHAPTERS.flatMap(c => c.facts);
  const all = [
    [PLAN, PLAN.name, () => `<p>${p(PLAN.fits)}</p>${PLAN.parts.map(part => !onServer && part === PLAN.parts[2] ? PLAN.sendIn : part).map(([h, rows]) => `<h3>${p(h)}</h3><table>${rows.map(([m, x]) => `<tr><td>${m ? `${m} min` : '•'}</td><td>${p(x)}</td></tr>`).join('')}</table>`).join('')}<h3>${p(PLAN.other[0])}</h3>${list(PLAN.other[1])}`],
    [{id: 'karten', e: '💬'}, T('Gesprächskarten', 'Carte di discussione', 'Discussion cards'), () => `<div class="cards">${CARDS.map(([k, n, x], i) => `<article><span class="cap">${i + 1} · ${p(k)}</span><b>${p(n)}</b><p>${p(x)}</p></article>`).join('')}</div>`],
    [PLAY, PLAY.name, () => `<p>${p(PLAY.text)}</p><div class="cards">${PLAY.roles.map(([n, x]) => `<article><b>${p(n)}</b><p>${p(x)}</p></article>`).join('')}</div>${list(PLAY.steps, 'ol')}`],
    [KI, KI.name, () => list(KI.items)],
    [FEEL, FEEL.name, () => list(FEEL.items)],
    [LETTER, LETTER.name, () => { const ort = cls.place?.name || pick(LETTER.town); return `<p class="muted noprint">${p(LETTER.note)}</p><div class="seg noprint" id="letterAi"><button type="button" data-v="1" aria-pressed="${withAi}">${p(LETTER.withAi)}</button><button type="button" data-v="" aria-pressed="${!withAi}">${p(LETTER.noAi)}</button></div>
      <div class="letter" contenteditable="true" spellcheck="false" style="margin-top:12px">${[LETTER.hello, LETTER.what, LETTER.data, withAi ? onServer ? LETTER.ai : LETTER.aiWeb : LETTER.none, LETTER.free, LETTER.yes, LETTER.sign].map(x => `<p>${esc(pick(x).replace('{ort}', ort).replace('{team}', [KONTAKT.name, KONTAKT.mail].filter(Boolean).join(', ') || '____________________'))}</p>`).join('')}</div>`; }],
    [PAPER, {[lang]: t('tPaper')}, paper, 'paper'],
    [SOURCES, SOURCES.name, () => `<p>${p(SOURCES.text)}</p><ul class="srcs">${facts.map(f => `<li>${p(f.text)}<br><a href="${esc(f.url)}" target="_blank" rel="noopener noreferrer">${esc(f.src)}</a></li>`).join('')}</ul>`],
  ];
  const shown = only ? all.filter(([s]) => s.id === only) : all;
  if (!shown.length) { only = null; return paint(); }
  map?.close(); map = null;
  view.innerHTML = `<h1>${only ? '' : p(W.title)}</h1>${only ? `<p class="noprint"><a href="${esc(link())}">← ${p(W.all)}</a></p>` : `<p class="lead">${p(W.lead)}</p><nav class="toc">${all.map(([s, n]) => `<a class="v-chip" href="#${s.id}">${s.e} ${p(n)}</a>`).join('')}</nav>`}
    ${shown.map(([s, n, body, c]) => sheet(s, p(n), body(), c)).join('')}`;
  if (only) view.querySelector('h1').remove();
  drawPlace();
}
const link = () => { const q = new URLSearchParams(location.search); q.delete('blatt'); const s = q.toString(); return 'unterricht.html' + (s ? '?' + s : ''); };

// the class's own map as the last page of the paper version
async function drawPlace() {
  const box = view.querySelector('#mapsheet');
  if (!box || !store || !cls.place?.realMap) return;
  try {
    const [{PinMap}, site] = await Promise.all([import('./pinmap.js'), store.pupil.site(cls)]);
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
  if (ai) { const y = scrollY; withAi = Boolean(ai.dataset.v); paint(); scrollTo(0, y); }
});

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
  paint();
  if (location.hash) document.querySelector(location.hash)?.scrollIntoView();
})();
