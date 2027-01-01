import {test} from 'node:test';
import assert from 'node:assert/strict';
import {linesFor, postcardLink, postcardFov, photoWidth, photoHeight} from '../js/postkarte.js';
import {qrMatrix} from '../js/qr.js';
import {MAX, writeView, readView, packCard, readCard, signature, cardHref, cardFromLink, outgoingCard} from '../js/post.js';
import {pack} from '../js/teilen.js';

test('postcard QR codes contain only a public world address', () => {
  const base = 'https://example.org/2050/welt.html?k=secret&lokal=1#plan=private';
  const world = postcardLink({klasse:'abcd1234'}, base);
  assert.equal(world, 'https://example.org/2050/welt.html?klasse=abcd1234');
  assert.ok(qrMatrix(world));
  assert.equal(postcardLink({demo:'meran'}, base), 'https://example.org/2050/welt.html?ort=meran&zukunft=1');
  for (const draft of [{}, {klasse:'../abc'}, {klasse:'abcd', edited:true}, {demo:'meran', edited:true}]) {
    assert.equal(postcardLink(draft, base), '');
  }
});

test('postcard messages preserve paragraphs and wrap long words', () => {
  assert.deepEqual(linesFor('Hallo ihr\n\nSchulgarten', s => s.length <= 6), ['Hallo','ihr','','Schulg','arten']);
});

test('print camera preserves the centred crop on portrait and wide screens', () => {
  const tangent = fov => Math.tan(fov * Math.PI / 360);
  for (const aspect of [375 / 760, 1280 / 860, 21 / 9]) {
    const fov = aspect < 1 ? 62 : 50;
    const projected = tangent(postcardFov(fov, aspect));
    const expected = Math.min(tangent(fov), tangent(fov) * aspect * photoHeight / photoWidth);
    assert.ok(Math.abs(projected - expected) < 1e-10);
  }
});

const shot = {eye: [-120.44, 85.2, 300], at: [10, 12.06, -40], fov: 38.27, hour: 10.5, weather: 'rain'};
test('the view of a card survives the link and damaged ones are ignored', () => {
  const view = writeView(shot);
  assert.equal(view, '-120.4_85.2_300_10_12.1_-40_38.3_10.5_2');
  assert.deepEqual(readView(view), {eye: [-120.4, 85.2, 300], at: [10, 12.1, -40], fov: 38.3, hour: 10.5, weather: 'rain'});
  for (const bad of [null, '', '1_2_3', view + '_1', view.replace('38.3', '170'), view.replace('10.5_2', '10.5_9'), view.replace('300', '3000000'), view.replace('85.2', 'NaN'), '0_0_0_0_0_0_38_10_0'])
    assert.equal(readView(bad), null, String(bad));
  // still a code that a phone reads from a printed card
  const url = postcardLink({klasse: 'abcd1234', view}, 'https://hofda.github.io/suedtirol-2050/welt.html');
  assert.equal(new URL(url).searchParams.get('bild'), view);
  assert.ok(qrMatrix(url).length <= 45, String(qrMatrix(url).length));
});

test('a card travels in the link with the card it answers', async () => {
  const first = {to: 'An unsere Partnerschule', from: 'Klasse 3B', town: 'Meran', message: 'Heute regnet es.\n\nDie Blume geht auf.', lang: 'de'};
  const token = await packCard(first);
  assert.match(token, /^j[\w-]+$/, 'short cards also open on older tablets');
  assert.deepEqual(await readCard(token), {...first, visit: false, re: null});
  const answer = {to: signature(first), from: 'Classe 2A', town: 'Meran', message: 'Che bello! '.repeat(30).trim(), lang: 'it', visit: true, re: {...first, re: {...first, message: 'noch früher'}}};
  const read = await readCard(await packCard(answer));
  assert.equal(read.to, 'Klasse 3B, Meran');
  assert.equal(read.visit, true);
  assert.equal(read.re.message, first.message);
  assert.equal(read.re.re, undefined);
  assert.equal(signature({from: 'Klasse 3B Meran', town: 'Meran'}), 'Klasse 3B Meran');
  assert.equal(signature({from: '', town: 'Meran'}), 'Meran');
  assert.equal(signature({from: 'Klasse 2A, Brixen', town: 'Meran', visit: true}), 'Klasse 2A, Brixen');
});

test('text from a foreign link is limited and cleaned', async () => {
  const read = await readCard(await pack({t: 'x'.repeat(500), f: 'a\nb\u202ec', o: ' Meran ', m: 'eins\u0000\r\nzwei\n\n\n\n\ndrei' + 'y'.repeat(2000), l: 'xx', r: 7, k: 'secret'}));
  assert.equal(read.to.length, MAX.to);
  assert.equal(read.from, 'a b c');
  assert.equal(read.town, 'Meran');
  assert.ok(read.message.startsWith('eins \nzwei\n\ndrei') && read.message.length === MAX.message);
  assert.equal(read.lang, 'de');
  assert.equal(read.re, null);
  assert.deepEqual(Object.keys(read).sort(), ['from', 'lang', 'message', 're', 'to', 'town', 'visit']);
  for (const bad of [{}, {m: 'ohne Ort'}, {o: 'Meran'}, null, 'text']) await assert.rejects(async () => readCard(await pack(bad)));
  await assert.rejects(readCard((await packCard(shot)).slice(0, 20)));
});

test('card links carry a private world only behind the #', () => {
  const base = 'https://example.org/2050/welt.html?k=secret&lokal=1&school=Schule#plan=old&ideen=old';
  assert.equal(cardHref({klasse: 'abcd1234', view: 'V', post: 'zP'}, base), 'https://example.org/2050/welt.html?klasse=abcd1234&bild=V#post=zP');
  assert.equal(cardHref({demo: 'meran', ideas: 'jI', post: 'zP'}, base), 'https://example.org/2050/welt.html?ort=meran&zukunft=1#ideen=jI&post=zP');
  assert.equal(cardHref({live: {E: 1, N: 2, name: 'Vahrn'}, post: 'zP'}, base), 'https://example.org/2050/welt.html?E=1&N=2&name=Vahrn&zukunft=1#post=zP');
  const whole = cardHref({klasse: 'abcd1234', plan: 'zW', ideas: 'jI', view: 'V', post: 'zP'}, base);
  assert.equal(whole, 'https://example.org/2050/welt.html?bild=V#plan=zW&ideen=jI&post=zP');
  // the viewer finds each part again
  const {hash} = new URL(whole);
  assert.equal(/^#plan=([jz][\w-]+)/.exec(hash)[1], 'zW');
  assert.equal(/[#&]ideen=([^&]*)/.exec(hash)[1], 'jI');
  assert.equal(/[#&]post=([jz][\w-]+)/.exec(hash)[1], 'zP');
});

test('a link holds nothing beyond the card unless it was chosen', () => {
  const card = {to: 'Klasse 2A', from: 'Klasse 3B', town: 'Meran', message: 'Hallo', lang: 'de', re: {from: 'Klasse 2A', town: 'Brixen', message: 'Nur für euch', lang: 'de'}};
  const open = {klasse: 'abcd1234', view: 'V', plan: '', ideas: null}, whole = {view: 'V', plan: {plan: {title: 'Privat'}}, ideas: [{name: 'Bank'}]};
  assert.deepEqual(outgoingCard(card, open).world, {klasse: 'abcd1234', view: 'V'});
  assert.ok(!('re' in outgoingCard(card, open).card));
  assert.equal(outgoingCard(card, open, {previous: true}).card.re.message, 'Nur für euch');
  assert.equal(outgoingCard(card, whole), null, 'no link for a world that is not public');
  assert.equal(outgoingCard(card, whole, {ideas: true, previous: true}), null);
  const chosen = outgoingCard(card, whole, {world: true});
  assert.ok(chosen.world.plan && !('ideas' in chosen.world) && !('re' in chosen.card));
  assert.equal(outgoingCard(card, whole, {world: true, ideas: true}).world.ideas.length, 1);
});

test('the project team reads a card back out of its link', async () => {
  const base = 'https://example.org/2050/welt.html', view = writeView({eye: [1, 2, 3], at: [4, 5, 6], fov: 40, hour: 10.5, weather: 'sun'});
  const post = await packCard({to: 'Klasse 2A', from: 'Klasse 3B', town: 'Meran', message: 'Heute regnet es.', lang: 'de', re: {from: 'x', town: 'y'}});
  const got = await cardFromLink(cardHref({klasse: 'abcd1234', view, post}, base));
  assert.deepEqual([got.klasse, got.view, got.card.message, 're' in got.card], ['abcd1234', view, 'Heute regnet es.', false]);
  assert.equal((await cardFromLink(cardHref({klasse: 'abcd1234', view: 'kaputt', post}, base))).view, null);
  for (const bad of ['Meran', base, base + '#post=zP', cardHref({klasse: 'abcd1234', view, post}, base).slice(0, -20)]) await assert.rejects(cardFromLink(bad));
});
