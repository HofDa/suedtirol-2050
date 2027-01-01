import {test} from 'node:test';
import assert from 'node:assert/strict';

// a browser with one permanent store and one per tab
class Store { m = new Map(); get length() { return this.m.size; } key(i) { return [...this.m.keys()][i] ?? null; } getItem(k) { return this.m.get(k) ?? null; } setItem(k, v) { this.m.set(k, String(v)); } removeItem(k) { this.m.delete(k); } }
const local = globalThis.localStorage = new Store(), tab = globalThis.sessionStorage = new Store();
globalThis.location ??= {href: 'https://ort.test/'};
const {teacher, pupil} = await import('../js/store.js');
const {handover} = await import('../js/device.js');
const put = (s, o) => Object.entries(o).forEach(([k, v]) => s.setItem(k, JSON.stringify(v)));
const reset = () => { local.m.clear(); tab.m.clear(); };

test('keys to classes on a server move out of the permanent store', () => {
  put(local, {'zk-teacher': {code: 'ABCDE', key: 'secret1'}, 'zk-classes': [{code: 'ABCDE', key: 'secret1', name: '2B'}, {code: 'FGHJK', key: 'secret2', name: '3A'}]});
  assert.deepEqual(teacher.saved(), {code: 'ABCDE', key: 'secret1'});
  assert.deepEqual(teacher.mine().map(c => c.name), ['2B', '3A']);
  assert.ok(![...local.m.values()].join().includes('secret'), 'nothing left for the next person at this device');
  teacher.forget();
  assert.equal(teacher.saved(), null);
});

test('an unfinished questionnaire belongs to this tab and expires', () => {
  reset(); put(local, {'zk-draft': {code: 'X', answers: {love: 'old'}}});
  assert.equal(pupil.draft.get(), null, 'drafts of older versions go');
  assert.equal(local.length, 0);
  pupil.draft.set({code: 'X', answers: {love: 'Bach'}});
  assert.equal(pupil.draft.get().answers.love, 'Bach'); assert.equal(local.length, 0);
  const now = Date.now; try { Date.now = () => now() + 31 * 60_000; assert.equal(pupil.draft.get(), null); assert.equal(tab.getItem('zk-draft'), null); } finally { Date.now = now; }
});

test('a new class leaves nothing of the previous one', async () => {
  reset(); put(local, {'zk-teacher': {code: 'LOCAL', key: ''}, 'zk-class': {id: 'aaaa1111'}, 'zk-answers': [{nick: 'Fuchs 1'}], 'zk-world': {plan: {}}, 'zk-site': {}, 'zk-publication': {}, 'zk-post': {}}); put(tab, {'zk-draft': {}, 'zk-file-world': {}});
  teacher.forget();
  assert.deepEqual([local.length, tab.length], [0, 0]);
});

test('before the device is passed on, everything of this site goes and nothing else', async () => {
  reset(); const own = ['zk-teacher', 'zk-classes', 'zk-class', 'zk-answers', 'zk-world', 'zk-site', 'zk-publication', 'zk-draft', 'zk-post', 'zk-messung', 'zk-custom-world:x', 'zk-custom-spot:1_2', 'zk-runde:1_2', 'zk-da:1_2', 'zk-seen-x'];
  for (const k of own) local.setItem(k, '"Fuchs"'); local.setItem('zk-lang', 'it'); local.setItem('other-site', 'keep');
  for (const k of ['zk-teacher', 'zk-classes', 'zk-draft', 'zk-file-world', 'zk-post']) tab.setItem(k, '"Fuchs"');
  assert.equal(await handover(), true);
  assert.deepEqual([...local.m.keys()].sort(), ['other-site', 'zk-handover', 'zk-lang']);
  assert.deepEqual([...tab.m.keys()], ['zk-handover']);
  assert.equal(tab.getItem('zk-handover'), local.getItem('zk-handover'), 'other tabs notice that theirs is older');
});
