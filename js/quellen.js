// ---------- where the data comes from ----------
const link = (href, text) => `<a href="${href}" target="_blank" rel="noopener">${text}</a>`, BY = link('https://creativecommons.org/licenses/by/4.0/deed.de', 'CC BY 4.0');
const OSM = link('https://www.openstreetmap.org/copyright', 'OpenStreetMap');
const SOURCES = {
  title: {de: 'Datenquellen', it: 'Fonti dei dati', en: 'Data sources'},
  osm: {de: `Gebäude, Straßen und Gewässer: © ${OSM}-Mitwirkende, ODbL.`, it: `Edifici, strade e acque: © contributori ${OSM}, ODbL.`, en: `Buildings, streets and water: © ${OSM} contributors, ODbL.`},
  suedtirol: {
    de: `Südtirol: Gelände, Gebäudehöhen, Luftbild 2023, Baudenkmäler und Naturdenkmäler: ${link('https://geoservices.buergernetz.bz.it', 'Autonome Provinz Bozen – Südtirol')} (Luftbild ${BY}).`,
    it: `Alto Adige: terreno, altezze degli edifici, ortofoto 2023, beni architettonici e monumenti naturali: ${link('https://geoservices.buergernetz.bz.it', 'Provincia autonoma di Bolzano – Alto Adige')} (ortofoto ${BY}).`,
    en: `South Tyrol: terrain, building heights, aerial photo 2023, listed buildings and natural monuments: ${link('https://geoservices.buergernetz.bz.it', 'Autonomous Province of Bolzano – South Tyrol')} (photo ${BY}).`},
  around: {
    de: 'Gelände rundherum: Copernicus DEM GLO-90, © DLR e.V. 2010–2014 und © Airbus Defence and Space GmbH 2014–2018, bereitgestellt im Rahmen von COPERNICUS durch die Europäische Union und die ESA.',
    it: 'Terreno circostante: Copernicus DEM GLO-90, © DLR e.V. 2010–2014 e © Airbus Defence and Space GmbH 2014–2018, fornito nell’ambito di COPERNICUS dall’Unione europea e dall’ESA.',
    en: 'Terrain around it: Copernicus DEM GLO-90, © DLR e.V. 2010–2014 and © Airbus Defence and Space GmbH 2014–2018, provided under COPERNICUS by the European Union and ESA.'},
  measured: {de: 'Flächen und Längen in den Beispieltexten sind auf dem Kartenausschnitt gemessen, die ganze Gemeinde ist meist größer.', it: 'Superfici e lunghezze nei testi degli esempi sono misurate sulla porzione di mappa mostrata: il territorio comunale è di solito più grande.', en: 'Areas and lengths in the example texts are measured on the part of the map shown here. The whole municipality is usually larger.'},
  changed: {de: 'Alles vereinfacht und umgerechnet.', it: 'Dati semplificati e rielaborati.', en: 'All of it simplified and converted.'},
};
export function sourcesHtml(lang, around = true) {
  const p = o => o[lang] || o.de;
  return `<b>${p(SOURCES.title)}:</b> ${[SOURCES.osm, SOURCES.suedtirol, ...(around ? [SOURCES.around] : []), SOURCES.changed, SOURCES.measured].map(p).join(' ')}`;
}
