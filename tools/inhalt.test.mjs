import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {PLAN_SCHEMA, checkPlan} from '../js/plan.js';
import {plainName} from '../js/zeichen.js';
import {forTeam} from '../js/questions.js';
import {planText, wishesText, cardText} from '../js/inhalt.js';

// names of things in the plan itself, nobody's words
const INTERNAL = new Set(['id', 'anchor', 'feature', 'place', 'district', 'color', 'moves']);
function words(schema, value, key = '', out = []) {
  const s = schema.anyOf ? schema.anyOf.find(x => x.type !== 'null') : schema;
  if (value == null) return out;
  if (Array.isArray(value)) value.forEach(v => words(s.items, v, key, out));
  else if (typeof value === 'object') for (const [k, v] of Object.entries(value)) s.properties?.[k] && words(s.properties[k], v, k, out);
  else if (typeof value === 'string' && value && !s.enum && !INTERNAL.has(key)) out.push(value);
  return out;
}

test('a teacher reads every sentence and every name before a world is shared', async () => {
  for (const file of ['welt', 'meran-welt']) {
    const {plan} = checkPlan(JSON.parse(await readFile(new URL(`../demo/${file}.json`, import.meta.url))).plan);
    plan.strategies.push({id: 's1', title: 'Wasserdienst', problem: 'Die Linde hat Durst.', text: 'Wir gießen sie.', place: null, anchor: null, contributors: ['🦊 Fuchs 6']});
    const text = planText(plan), found = words(PLAN_SCHEMA, plan);
    assert.ok(found.length > 60);
    for (const w of found) assert.ok(text.includes(w) || text.includes(plainName(w)), `${file}: ${w}`);
  }
});

test('the file for the project team is shown with every visible answer, and only those', () => {
  const settings = {place: {name: 'Klausen', realMap: false, school: 'Geheime Schule'}, lang: 'de', age: '10-12', questions: 'long', own: ['Was fehlt im Dorf?']};
  const data = forTeam({id: 'abcd1234'}, settings, [{nick: '🦊 Fuchs 1', answers: {love: 'Der Bach', own0: 'Ein Kino'}}, {nick: '🦉 Uhu 2', hidden: true, answers: {love: 'Versteckt'}}], {title: '2B', list: true});
  const text = wishesText(data);
  for (const a of data.answers) for (const w of Object.values(a.answers)) assert.ok(text.includes(w), w);
  assert.ok(text.includes('Klausen: 2B') && text.includes('Fuchs 1') && text.includes('Was fehlt im Dorf?'));
  assert.ok(!/Versteckt|Uhu|Geheime/.test(text));
});

test('the text of a card link names all that goes with it', () => {
  const card = {to: 'Klasse 2A', from: '3B', town: 'Meran', message: 'Hallo\nihr', re: {from: '2A', town: 'Brixen', message: 'Zuerst wir'}};
  const text = cardText({card, world: {ideas: [{name: 'Bank', why: 'Zum Sitzen'}], plan: {plan: {title: 'Meran 2050', places: [], changes: []}}}});
  for (const w of ['Klasse 2A', '3B, Meran', 'Hallo\nihr', 'Zuerst wir', 'Bank: Zum Sitzen', 'Meran 2050']) assert.ok(text.includes(w), w);
  assert.ok(!cardText({card: {...card, re: undefined}, world: {}}).includes('Zuerst'));
});
