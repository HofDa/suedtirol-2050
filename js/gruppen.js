// Group work. Each school level has its own questions, so a saved response
// keeps its original meaning when the teacher changes the level later.
const T = (de, it, en) => ({de, it, en});
export const LEVELS = {
  '6-10': T('6–10 Jahre · Volksschule', '6–10 anni · Scuola primaria', 'Ages 6–10 · Primary school'),
  '10-14': T('10–14 Jahre · Sekundarstufe I', '10–14 anni · Secondaria di I grado', 'Ages 10–14 · Lower secondary'),
  '14-19': T('14–19 Jahre · Sekundarstufe II', '14–19 anni · Secondaria di II grado', 'Ages 14–19 · Upper secondary'),
};
export const LEGACY_AGES = ['6-9', '10-12', '13-15', '16-19'];
export const levelFor = age => Object.hasOwn(LEVELS, age) ? age : age === '6-9' ? '6-10' : age === '16-19' ? '14-19' : '10-14';

const topics = [
  {id: 'g1', e: '🚲',
    name: T('Gruppe 1 · Versorgung, Ernährung und Mobilität', 'Gruppo 1 · Approvvigionamento, alimentazione e mobilità', 'Group 1 · Supplies, food and transport'),
    intro: T('Verfolgt den Weg eines Lebensmittels und euren Schulweg. Was könnte 2050 einfacher und klimafreundlicher sein?', 'Seguite il percorso di un alimento e quello per andare a scuola. Che cosa potrebbe diventare più facile e rispettoso del clima nel 2050?', 'Trace the journey of a food item and your journey to school. What could be easier and better for the climate in 2050?'),
    '6-10': [
      T('Was essen die Menschen in eurem Ort?', 'Che cosa mangiano le persone nel vostro paese?', 'What do people in your town eat?'),
      T('Woher kommen die Lebensmittel?', 'Da dove arriva il cibo?', 'Where does the food come from?'),
      T('Wo können die Menschen einkaufen?', 'Dove si può fare la spesa?', 'Where can people shop?'),
      T('Wie kommen Kinder zur Schule?', 'Come vanno a scuola i bambini?', 'How do children get to school?'),
      T('Wie kommen Erwachsene zur Arbeit?', 'Come vanno al lavoro gli adulti?', 'How do adults get to work?'),
      T('Wie können ältere Menschen gut unterwegs sein?', 'Come possono spostarsi facilmente le persone anziane?', 'How can older people get around easily?'),
      T('Wie sieht der Verkehr in eurem Ort aus?', 'Com’è il traffico nel vostro paese?', 'What is traffic like in your town?'),
    ],
    '10-14': [
      T('Wie werden die Menschen in eurem Ort mit Lebensmitteln versorgt?', 'Come arrivano gli alimenti alle persone del vostro paese?', 'How do people in your town get their food?'),
      T('Wo und wie werden Lebensmittel hergestellt?', 'Dove e come si producono gli alimenti?', 'Where and how is food produced?'),
      T('Wie könnte Einkaufen im Jahr 2050 aussehen?', 'Come si potrebbe fare la spesa nel 2050?', 'What might shopping be like in 2050?'),
      T('Wie bewegen sich Menschen innerhalb und außerhalb des Ortes?', 'Come ci si sposta dentro e fuori dal paese?', 'How do people travel around your town and beyond it?'),
      T('Welche Verkehrsmittel werden in Zukunft genutzt?', 'Quali mezzi di trasporto si useranno in futuro?', 'What forms of transport will people use in the future?'),
      T('Wie können alle Menschen mobil sein?', 'Come si può garantire a tutti la possibilità di spostarsi?', 'How can everyone get around?'),
      T('Wie können Versorgung und Verkehr umweltfreundlicher werden?', 'Come rendere più ecologici gli approvvigionamenti e i trasporti?', 'How could supplies and transport become more environmentally friendly?'),
    ],
    '14-19': [
      T('Wie könnte eine nachhaltige Versorgung eures Ortes aussehen?', 'Come si potrebbe rifornire il vostro paese in modo sostenibile?', 'How could your town meet its supply needs sustainably?'),
      T('Welche Rolle spielen regionale Lebensmittel und kurze Lieferwege?', 'Che ruolo hanno i prodotti locali e le filiere corte?', 'What role do local food and short supply routes play?'),
      T('Wie könnten sich Produktion und Handel verändern?', 'Come potrebbero cambiare la produzione e il commercio?', 'How could production and trade change?'),
      T('Wie sieht ein zukunftsfähiges Mobilitätssystem aus?', 'Come si presenta un sistema di mobilità adatto al futuro?', 'What would a transport system fit for the future look like?'),
      T('Wie bleibt euer Ort auch ohne eigenes Auto gut erreichbar?', 'Come garantire che il vostro paese resti accessibile anche senza auto propria?', 'How can your town stay accessible to people without a car?'),
      T('Wie lassen sich Versorgung, Mobilität und Klimaschutz miteinander verbinden?', 'Come conciliare approvvigionamento, mobilità e tutela del clima?', 'How can your town combine reliable supplies, mobility and climate action?'),
    ]},
  {id: 'g2', e: '🏡',
    name: T('Gruppe 2 · Wohnen, Energie und Lebensräume', 'Gruppo 2 · Abitare, energia e ambienti di vita', 'Group 2 · Housing, energy and habitats'),
    intro: T('Vergleicht einen sonnigen und einen schattigen Platz. Wie können Menschen, Tiere und Pflanzen hier 2050 gut leben?', 'Confrontate un luogo al sole con uno all’ombra. Come potranno vivere bene qui persone, animali e piante nel 2050?', 'Compare a sunny spot with a shady one. How could people, animals and plants thrive here in 2050?'),
    '6-10': [
      T('Wie sehen die Häuser in eurem Ort aus?', 'Come sono le case del vostro paese?', 'What do the houses in your town look like?'),
      T('Wie wohnen die Menschen?', 'Come abitano le persone?', 'What kinds of homes do people live in?'),
      T('Was brauchen Menschen, damit sie sich zu Hause wohlfühlen?', 'Di che cosa hanno bisogno le persone per stare bene a casa?', 'What do people need to feel comfortable at home?'),
      T('Woher kommt der Strom?', 'Da dove arriva l’elettricità?', 'Where does electricity come from?'),
      T('Wie werden Häuser warm oder kühl?', 'Come si riscaldano o si rinfrescano le case?', 'How do houses get warm or cool?'),
      T('Wo können Menschen draußen Zeit verbringen?', 'Dove si può passare del tempo all’aperto?', 'Where can people spend time outdoors?'),
      T('Wo leben Tiere und wachsen Pflanzen?', 'Dove vivono gli animali e crescono le piante?', 'Where do animals live and plants grow?'),
    ],
    '10-14': [
      T('Wie könnten die Menschen im Jahr 2050 wohnen?', 'Come potrebbero abitare le persone nel 2050?', 'How might people live in 2050?'),
      T('Wie sehen die Häuser und Wohnungen aus?', 'Come sono le case e gli appartamenti?', 'What do houses and flats look like?'),
      T('Wie wird Energie gewonnen und genutzt?', 'Come si produce e si usa l’energia?', 'How is energy produced and used?'),
      T('Wie können Häuser Energie sparen?', 'Come possono le case consumare meno energia?', 'How can houses save energy?'),
      T('Wie sehen öffentliche Plätze und Grünflächen aus?', 'Come sono le piazze e gli spazi verdi pubblici?', 'What do public squares and green spaces look like?'),
      T('Wie kann Natur im Ort erhalten bleiben?', 'Come si può preservare la natura in paese?', 'How can your town protect nature?'),
      T('Wie kann sich euer Ort an den Klimawandel anpassen?', 'Come può il vostro paese adattarsi ai cambiamenti climatici?', 'How can your town adapt to climate change?'),
    ],
    '14-19': [
      T('Wie sieht zukunftsfähiges und leistbares Wohnen aus?', 'Come si può abitare in modo sostenibile e a prezzi accessibili?', 'What would affordable housing fit for the future look like?'),
      T('Wie kann vorhandener Wohnraum besser genutzt werden?', 'Come si possono usare meglio le abitazioni esistenti?', 'How could existing housing be put to better use?'),
      T('Wie könnte eine nachhaltige Energieversorgung aussehen?', 'Come potrebbe funzionare un approvvigionamento energetico sostenibile?', 'What could a sustainable energy supply look like?'),
      T('Wie kann euer Ort unabhängiger von Energieimporten werden?', 'Come può il vostro paese dipendere meno dalle importazioni di energia?', 'How could your town rely less on imported energy?'),
      T('Wie muss sich der Lebensraum an den Klimawandel anpassen?', 'Come devono adattarsi gli ambienti di vita ai cambiamenti climatici?', 'How must our living environment adapt to climate change?'),
      T('Wie lassen sich Bauen und Naturschutz vereinbaren?', 'Come conciliare l’edilizia e la tutela della natura?', 'How can construction and nature conservation go hand in hand?'),
      T('Wie kann langfristig eine hohe Lebensqualität gesichert werden?', 'Come garantire un’alta qualità della vita a lungo termine?', 'How can a high quality of life be sustained over time?'),
    ]},
  {id: 'g3', e: '💡',
    name: T('Gruppe 3 · Bildung, Arbeit und Zukunftstechnologien', 'Gruppo 3 · Istruzione, lavoro e tecnologie del futuro', 'Group 3 · Education, work and future technologies'),
    intro: T('Schaut euch eine Schule oder einen Betrieb an. Was könnten Menschen und Maschinen dort 2050 tun? Wer entscheidet darüber?', 'Osservate una scuola o un’azienda. Che cosa potrebbero fare le persone e le macchine nel 2050? Chi decide?', 'Look at a school or workplace. What could people and machines do there in 2050? Who decides?'),
    '6-10': [
      T('Wie sieht die Schule der Zukunft aus?', 'Com’è la scuola del futuro?', 'What does the school of the future look like?'),
      T('Was lernen Kinder im Jahr 2050?', 'Che cosa imparano i bambini nel 2050?', 'What do children learn in 2050?'),
      T('Wie lernen Kinder in der Schule?', 'Come imparano i bambini a scuola?', 'How do children learn at school?'),
      T('Welche Berufe gibt es in eurem Ort?', 'Quali mestieri ci sono nel vostro paese?', 'What jobs are there in your town?'),
      T('Welche neuen Berufe könnte es geben?', 'Quali nuovi mestieri potrebbero nascere?', 'What new jobs might there be?'),
      T('Was können Roboter und Computer übernehmen?', 'Di che cosa si possono occupare i robot e i computer?', 'What tasks can robots and computers take on?'),
      T('Wie sieht ein guter Arbeitsplatz aus?', 'Com’è un buon posto di lavoro?', 'What does a good workplace look like?'),
    ],
    '10-14': [
      T('Wie könnte Lernen im Jahr 2050 aussehen?', 'Come si potrebbe imparare nel 2050?', 'What might learning be like in 2050?'),
      T('Wo und wie lernen Menschen in Zukunft?', 'Dove e come si imparerà in futuro?', 'Where and how will people learn in the future?'),
      T('Welche Berufe wird es geben?', 'Quali professioni ci saranno?', 'What jobs will there be?'),
      T('Welche Berufe könnten verschwinden?', 'Quali professioni potrebbero scomparire?', 'Which jobs might disappear?'),
      T('Wie verändern Computer und künstliche Intelligenz die Arbeit?', 'Come cambiano il lavoro i computer e l’intelligenza artificiale?', 'How are computers and artificial intelligence changing work?'),
      T('Welche Fähigkeiten werden in Zukunft wichtig sein?', 'Quali competenze saranno importanti in futuro?', 'What skills will be important in the future?'),
      T('Wie könnte ein guter Arbeitsplatz aussehen?', 'Come potrebbe essere un buon posto di lavoro?', 'What might a good workplace look like?'),
    ],
    '14-19': [
      T('Wie verändert sich Bildung durch neue Technologien?', 'Come cambia l’istruzione con le nuove tecnologie?', 'How are new technologies changing education?'),
      T('Welche Fähigkeiten werden in einer sich wandelnden Arbeitswelt benötigt?', 'Quali competenze servono in un mondo del lavoro che cambia?', 'What skills are needed in a changing world of work?'),
      T('Wie verändern Digitalisierung und künstliche Intelligenz bestehende Berufe?', 'Come cambiano le professioni esistenti con la digitalizzazione e l’intelligenza artificiale?', 'How are digitalisation and artificial intelligence changing existing jobs?'),
      T('Welche neuen Arbeitsfelder könnten entstehen?', 'Quali nuovi settori di lavoro potrebbero nascere?', 'What new fields of work could emerge?'),
      T('Wie verändert sich das Verhältnis zwischen Arbeit und Freizeit?', 'Come cambia il rapporto tra lavoro e tempo libero?', 'How is the balance between work and leisure changing?'),
      T('Welche Chancen und Herausforderungen bringt die technologische Entwicklung?', 'Quali opportunità e sfide comporta lo sviluppo tecnologico?', 'What opportunities and challenges come with technological change?'),
      T('Wie kann eine zukunftsfähige Arbeitswelt gestaltet werden?', 'Come possiamo costruire un mondo del lavoro adatto al futuro?', 'How can we shape a world of work fit for the future?'),
    ]},
  {id: 'g4', e: '🤝',
    name: T('Gruppe 4 · Zusammenleben, Kultur und Freizeit', 'Gruppo 4 · Convivenza, cultura e tempo libero', 'Group 4 · Community, culture and leisure'),
    intro: T('Beobachtet einen Treffpunkt. Wer ist da und wer fehlt? Stellt euch vor, wie ihr den Ort 2050 gemeinsam nutzen könnt.', 'Osservate un luogo di incontro. Chi c’è e chi manca? Immaginate come usarlo insieme nel 2050.', 'Observe a meeting place. Who is there and who is missing? Imagine how you could share it in 2050.'),
    '6-10': [
      T('Wie leben die Menschen in eurem Ort zusammen?', 'Come vivono insieme le persone nel vostro paese?', 'How do people in your town live together?'),
      T('Wo treffen sich Menschen?', 'Dove si incontrano le persone?', 'Where do people meet?'),
      T('Was können Kinder und Jugendliche in ihrer Freizeit machen?', 'Che cosa possono fare bambini e ragazzi nel tempo libero?', 'What can children and teenagers do in their free time?'),
      T('Wo können Menschen spielen und Sport treiben?', 'Dove si può giocare e fare sport?', 'Where can people play and do sport?'),
      T('Welche Feste gibt es?', 'Quali feste ci sono?', 'What festivals and celebrations are there?'),
      T('Wie können Menschen einander helfen?', 'Come possono aiutarsi le persone?', 'How can people help each other?'),
      T('Was macht euren Ort besonders schön?', 'Che cosa rende particolarmente bello il vostro paese?', 'What makes your town especially beautiful?'),
    ],
    '10-14': [
      T('Wie sieht ein gutes Zusammenleben aus?', 'Che cosa significa vivere bene insieme?', 'What does living well together look like?'),
      T('Wo können sich Menschen treffen?', 'Dove ci si può incontrare?', 'Where can people meet?'),
      T('Welche Freizeitangebote gibt es für verschiedene Altersgruppen?', 'Quali attività per il tempo libero ci sono per le diverse età?', 'What leisure activities are available for different age groups?'),
      T('Welche Rolle spielen Vereine, Kultur und Sport?', 'Che ruolo hanno le associazioni, la cultura e lo sport?', 'What role do clubs, culture and sport play?'),
      T('Wie können Menschen ihre Ideen in den Ort einbringen?', 'Come possono le persone proporre le proprie idee per il paese?', 'How can people contribute their ideas to the town?'),
      T('Wie können unterschiedliche Menschen gut zusammenleben?', 'Come possono vivere bene insieme persone diverse?', 'How can people from different backgrounds live well together?'),
      T('Was macht euren Ort für junge Menschen lebenswert?', 'Che cosa rende il vostro paese un buon posto in cui vivere per i giovani?', 'What makes your town a good place for young people to live?'),
    ],
    '14-19': [
      T('Wie kann ein gutes Zusammenleben für alle gelingen?', 'Come rendere possibile una buona convivenza per tutti?', 'How can everyone live well together?'),
      T('Wie können unterschiedliche Generationen und Kulturen voneinander profitieren?', 'Come possono arricchirsi a vicenda generazioni e culture diverse?', 'How can different generations and cultures benefit from each other?'),
      T('Welche Freizeitangebote gibt es für verschiedene Altersgruppen?', 'Quali attività per il tempo libero ci sono per le diverse età?', 'What leisure activities are available for different age groups?'),
      T('Welche Bedeutung haben Gemeinschaft und soziale Begegnung?', 'Che importanza hanno la comunità e gli incontri tra le persone?', 'Why do community and social interaction matter?'),
      T('Wie können junge Menschen die Entwicklung ihres Ortes mitgestalten?', 'Come possono i giovani contribuire allo sviluppo del proprio paese?', 'How can young people help shape the development of their town?'),
      T('Welche Rolle spielen Kultur, Tradition und neue Ideen?', 'Che ruolo hanno la cultura, la tradizione e le nuove idee?', 'What role do culture, tradition and new ideas play?'),
      T('Wie kann gesellschaftliche Teilhabe für alle ermöglicht werden?', 'Come si può garantire a tutti la partecipazione alla vita sociale?', 'How can everyone take part in society?'),
    ]},
];

export const GROUPS = topics.map(({id, name, intro, e}) => ({id, name, intro, e, facts: [], group: true}));
export const GROUP_QUESTIONS = topics.flatMap(topic => Object.keys(LEVELS).flatMap(age =>
  topic[age].map((q, i) => ({
    id: topic.id + '_' + age.split('-')[0] + '_' + (i + 1), ch: topic.id, age,
    q, pin: true, e: topic.e, sparks: T([], [], []),
  }))));
