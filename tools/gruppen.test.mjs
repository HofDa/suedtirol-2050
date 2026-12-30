import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GROUPS, GROUP_QUESTIONS, LEVELS, levelFor} from '../js/gruppen.js';
import {flowFor, questionsFor, answeredQuestions, cleanEntry, isYoung} from '../js/questions.js';
import {packClass, readClass, packAnswers, readAnswers} from '../js/teilen.js';
import {buildUserMessage} from '../js/prompt.js';

const cls = {id: 'team42', place: {name: 'Aldein'}, questions: 'groups', lang: 'de', age: '14-19'};

test('four topics at three school levels preserve all 83 prompts with distinct answer IDs', () => {
  assert.equal(GROUPS.length, 4);
  assert.equal(GROUP_QUESTIONS.length, 83);
  assert.equal(new Set(GROUP_QUESTIONS.map(q => q.id)).size, 83);
  for (const age of Object.keys(LEVELS)) {
    const all = questionsFor({...cls, age});
    assert.equal(all.length, age === '14-19' ? 27 : 28);
    for (const group of GROUPS) {
      const flow = flowFor({...cls, age, group: group.id});
      assert.equal(flow.stations, 1);
      assert.equal(flow[0].chapter, group);
      const qs = flow.slice(1).map(s => s.q);
      assert.equal(qs.length, age === '14-19' && group.id === 'g1' ? 6 : 7);
      assert.deepEqual(qs, all.filter(q => q.ch === group.id));
      for (const q of qs) for (const l of ['de', 'it', 'en']) assert.ok(q.q[l].endsWith('?'));
    }
  }
  assert.equal(questionsFor({...cls, group: 'g1'})[0].q.de, 'Wie könnte eine nachhaltige Versorgung eures Ortes aussehen?');
  assert.equal(questionsFor({...cls, age: '6-10', group: 'g4'}).at(-1).q.de, 'Was macht euren Ort besonders schön?');
});

test('one class link serves every group and additional teacher questions stay common', async () => {
  for (const age of Object.keys(LEVELS)) {
    const back = await readClass(await packClass({...cls, age, own: ['Was tun wir zuerst?']}));
    assert.equal(back.age, age);
    assert.equal(back.questions, 'groups');
    for (const {id} of GROUPS) {
      const qs = questionsFor({...back, group: id});
      assert.equal(qs.at(-1).id, 'owna');
      assert.ok(qs.slice(0, -1).every(q => q.ch === id && q.age === age));
    }
  }
  assert.equal(levelFor('16-19'), '14-19');
  assert.ok(isYoung({age: '6-9'}) && isYoung({age: '6-10'}));
  assert.equal((await readClass(await packClass({...cls, age: '13-15'}))).age, '13-15');
});

test('group prompts, answers and map pins survive sharing and changes of level', async () => {
  const q = questionsFor({...cls, group: 'g3'})[2];
  const entry = cleanEntry({answers: {[q.id]: 'Wir prüfen die KI.', unknown: 'discard'}, spots: {[q.id]: {x: 2, z: 5}}});
  const back = await readAnswers(await packAnswers(cls, {...entry, nick: 'Fuchs 2', cid: 'fox2'}));
  assert.deepEqual(back.answers, {[q.id]: 'Wir prüfen die KI.'});
  assert.deepEqual(back.spots, entry.spots);
  const updated = {...cls, age: '6-10'};
  assert.ok(answeredQuestions(updated, [back]).includes(q));
  const prompt = buildUserMessage(updated, [back]);
  assert.ok(prompt.includes(q.q.en) && prompt.includes('Wir prüfen die KI.'));
  assert.ok(!buildUserMessage(updated, [{...back, off: [q.id]}]).includes('Wir prüfen die KI.'));
  assert.ok(!questionsFor({...cls, questions: 'long'}).some(q => q.age));
});
