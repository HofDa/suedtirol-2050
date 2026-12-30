// A short planning conversation at the place the class just visited.
// Notes stay in this dialog until pupils choose to put a figure on the map.
import {pick, t} from './texts.js';
import {sign} from './zeichen.js';
import {x, kindOf, spotName, tasksFor} from './aufgaben.js';
import {noteAt, inWords} from './messwerte.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export function openWorkshop({site, selected, links, example, showFuture, build, tell}) {
  const spots = site?.spots || [];
  const dialog = document.createElement('dialog');
  dialog.className = 'workshop';
  dialog.setAttribute('aria-labelledby', 'wsTitle');
  dialog.innerHTML = `
    <button class="x" type="button" aria-label="${esc(t('wClose'))}">${sign('close')}</button>
    <h2 id="wsTitle">${esc(t('wsMake'))}</h2>
    ${example ? `<p class="ws-example">${esc(t('wsPractice'))}</p>` : ''}
    <form>
      <label class="f" for="wsPlace">${esc(t('wsWhere'))}</label>
      <select class="t" id="wsPlace">
        <option value="">${esc(t('wsStart'))}</option>
        ${spots.map((s, i) => `<option value="${i}">${esc(spotName(s))}, ${esc(pick(kindOf(s).name))}</option>`).join('')}
      </select>
      <p class="note" id="wsQuestion"></p>
      <label class="f" for="wsProblem">${esc(t('wsProblem'))}</label>
      <input class="t" id="wsProblem" maxlength="160" autocomplete="off">
      <label class="f" for="wsIdea">${esc(t('wsIdea'))}</label>
      <textarea class="t" id="wsIdea" rows="3" maxlength="260" required aria-describedby="wsHelp"></textarea>
      <label class="f" for="wsTopic">${esc(t('wsTopic'))}</label>
      <select class="t" id="wsTopic">${TOPICS.map(([, label, themes]) => `<option value="${themes[0]}">${esc(t(label))}</option>`).join('')}</select>
      <p id="wsHelp" class="muted small">${esc(t('wsHelp'))}</p>
      <div class="row"><button class="btn" type="submit" id="wsTell">${esc(t('wsTell'))}</button>
        <button class="btn sec" type="button" id="wsBuild">${esc(t('wBuild'))}</button></div>
    </form>
    <div class="ws-links">
      <a href="${esc(links.strategy)}" target="_blank" rel="noopener">${esc(t('wsPrint'))}</a>
      ${links.project ? `<a href="${esc(links.project)}">${esc(t('stPlan2050'))}</a>` : ''}
      <button type="button" class="link" id="wsFuture">${esc(t(example ? 'stExample' : 'wsSee'))}</button>
    </div>`;
  document.body.append(dialog);
  const el = id => dialog.querySelector('#' + id);
  const choice = el('wsPlace');
  if (selected != null && spots[selected]) choice.value = String(selected);
  const point = () => choice.value === '' ? null : spots[Number(choice.value)];
  let filled = ''; // what the group noted at this place; their own words are never replaced
  const question = () => {
    const note = point() && noteAt(site, point()), box = el('wsProblem');
    if (!box.value.trim() || box.value === filled) box.value = filled = note ? inWords(note).slice(0, 160) : '';
    el('wsQuestion').textContent = point() ? pick(tasksFor(spots, Number(choice.value)).ask) : t('wsAsk');
  };
  question();
  choice.onchange = question;
  dialog.querySelector('.x').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.onkeydown = e => e.stopPropagation();
  el('wsFuture').onclick = () => { dialog.close(); showFuture(); };
  const proposal = () => {
    const s = point();
    return {x: s?.x || 0, z: s?.z || 0, name: s ? spotName(s) : t('wsStart'),
      theme: el('wsTopic').value, problem: el('wsProblem').value.trim(), text: el('wsIdea').value.trim()};
  };
  el('wsIdea').oninput = () => el('wsIdea').setCustomValidity('');
  dialog.querySelector('form').onsubmit = e => {
    e.preventDefault();
    const idea = proposal();
    if (!idea.text) { el('wsIdea').setCustomValidity(t('wsIdea')); el('wsIdea').reportValidity(); return; }
    dialog.close(); tell(idea);
  };
  el('wsBuild').onclick = () => {
    const idea = proposal();
    dialog.close(); build(idea);
  };
  dialog.showModal();
}

// Count actual proposals. No conversion to temperature, simulated energy shares
// or scores. A plan may address the same question through different themes.
export const TOPICS = [
  ['climate', 'wImpactCool', ['climate']],
  ['nature', 'wImpactNature', ['nature', 'food']],
  ['mobility', 'wImpactMobility', ['mobility']],
  ['energy', 'wImpactEnergy', ['energy']],
  ['together', 'wImpactSocial', ['community', 'housing', 'work', 'culture']],
  ['decisions', 'wImpactDecision', ['democracy']],
  ['ai', 'wImpactAI', ['digital']],
  ['other', 'wImpactOther', ['fantasy']],
];
export function countIdeas(places, agreements = []) {
  const counts = Object.fromEntries(TOPICS.map(([key]) => [key, 0]));
  for (const {p} of places) {
    const group = TOPICS.find(([, , themes]) => themes.includes(p.theme));
    counts[group?.[0] || 'other']++;
  }
  for (const a of agreements) if (Object.hasOwn(counts, a.topic)) counts[a.topic]++;
  return counts;
}
