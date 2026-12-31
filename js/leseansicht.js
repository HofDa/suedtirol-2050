// A classroom can still investigate its own place on a device without WebGL.
// Use the same points and street graph as the 3D walk and the printed sheets.
import {t, lang, langSwitch, pick} from './texts.js';
import {x, kindOf, tasksFor, spotName, walkInfo} from './aufgaben.js';
import {walkMap} from './arbeitsblatt.js';
import {Walks, withWish} from './stationen.js';
import {sourcesHtml} from './quellen.js';
import {focusedSpot} from './ortswahl.js';
import {TOPICS} from './werkstatt.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

export function readTown({site, plan, name, links, example, today, sketch, noMap = false, proposals = [], post = null}) {
  const root = document.createElement('main');
  root.className = 'wrap';
  const style = document.createElement('link');
  style.rel = 'stylesheet'; style.href = 'css/unterricht.css';
  document.head.append(style);
  document.querySelector('link[href="css/welt.css"]')?.remove();
  document.body.className = '';
  document.body.replaceChildren(root);
  const spots = site?.spots || [], walks = site ? new Walks(site, new URLSearchParams(location.search).get('runde')) : null, walk = walks?.route;
  const marked = walk?.stops || [];
  const order = [...marked, ...spots.map((_, i) => i).filter(i => !marked.includes(i))];
  const ideas = [...plan.places, ...plan.changes, ...proposals];
  const strategies = [...proposals.map(p => p.strategy).filter(Boolean), ...plan.strategies];
  let now = Boolean(today && (site || noMap));
  function paint() {
    document.title = (now ? name : plan.title) + ' · ' + t('appName');
    const seen = new Set([...root.querySelectorAll('details[open]')].map(el => el.id));
    root.innerHTML = `<header class="top noprint"><a class="brand" href="./">${esc(t('appName'))}</a><div class="langs"></div></header>
      <p class="note noprint">${esc(t(noMap ? 'wMapMissing' : 'wNoWebgl'))}</p>
      ${site || noMap ? `<div class="seg noprint"><button type="button" aria-pressed="${now}" data-today>${esc(t('wToday'))}</button><button type="button" aria-pressed="${!now}" data-future>2050</button></div>` : ''}
      ${post === 'broken' ? `<p class="note">${esc(t('poBroken'))}</p>` : post ? `<article class="card" id="post"><h2>${esc(t('poFrom', {o: post.from || post.town}))}</h2>
        <p lang="${post.lang}" style="white-space:pre-line">${esc(post.message)}</p></article>` : ''}
      <h1>${esc(now ? t('wBrixenToday', {o: name}) : sketch ? t('wsSketch') : plan.title)}</h1>
      <nav class="row noprint">
        ${site ? `<a class="btn" href="${esc(withWish(links.walk, walks.wish))}">${esc(t('stWalk'))}</a>` : ''}
        <a class="btn ${now ? 'sec' : ''}" href="${esc(links.strategy)}">${esc(t('wsPrint'))}</a>
        ${links.project ? `<a class="btn sec" href="${esc(links.project)}">${esc(t('stPlan2050'))}</a>` : ''}
      </nav>
      ${now ? `
        <section class="sheet walk" style="margin-top:18px">
          ${walk ? `<h2>${esc(x('walkTitle', {o: name}))}</h2><p>${esc(walkInfo(walk))}</p>
            <p class="note">${esc(x('walkCheck'))}</p>${walkMap(site, walk)}` : ''}
          <h2>${esc(x('spots'))}</h2>
          ${order.map((i, j) => { const s = spots[i], {two, ask} = tasksFor(spots, i, marked);
            return `<details id="spot${i}" ${seen.has('spot' + i) ? 'open' : ''}><summary>${j < marked.length ? j + 1 + '. ' : ''}${esc(spotName(s))} <small>${esc(pick(kindOf(s).name))}</small></summary>
            ${two.map(([sub, task]) => `<p><b>${esc(pick(sub))}</b> ${esc(pick(task))}</p>`).join('')}
            <p class="note">${esc(pick(ask))}</p></details>`;
          }).join('') || `<p>${esc(t('wsAsk'))}</p>`}
        </section><button class="btn noprint" data-future>${esc(t('wsSee'))}</button>` : `
        <p class="lead" style="margin-top:18px">${esc(sketch ? t('wsAsk') : plan.summary)}</p>
        ${example ? `<p class="note">${esc(x('example'))} · ${esc(t('wImpactNote'))}</p>` : ''}
        ${strategies.map(s => `<article class="card"><h2>${esc(s.title)}</h2>${s.local ? `<small>${esc(t('wsLocal'))}</small>` : ''}<p>${esc(s.problem)}</p><q>${esc(s.text)}</q></article>`).join('')}
        ${plan.agreements.length ? `<article class="card"><h2>${esc(t('wAgreements'))}</h2>${plan.agreements.map(a => `<p><b>${esc(a.title)}</b> ${esc(a.text)}</p>`).join('')}</article>` : ''}
        ${plan.first_steps.length ? `<article class="card"><h2>${esc(t('wFirstSteps'))}</h2>${plan.first_steps.map(a => `<p><b>${esc(a.title)}</b> ${esc(a.text)} ${esc(a.who)}</p>`).join('')}</article>` : ''}
        ${TOPICS.map(([id, key, themes]) => {
          const subset = ideas.filter(i => i.type !== 'voice' && themes.includes(i.theme));
          return subset.length ? `<details id="topic-${id}" class="card"><summary>${esc(t(key))}</summary>
            ${subset.map(i => `<p><b>${esc(i.name || i.title)}</b> ${esc(i.description || i.text)} ${esc(i.why)}</p>`).join('')}</details>` : '';
        }).join('')}
        ${plan.tensions.map(a => `<p><b>${esc(a.topic)}</b> ${a.sides.map(esc).join(' · ')} ${esc(a.question)}</p>`).join('')}
        <p class="note">${esc(t('wImpactTip'))}</p>`}
      <p><a href="suedtirol.html">${esc(t('wBackMap'))}</a></p>
      ${site ? `<p class="muted foot">${sourcesHtml(lang, false)}</p>` : ''}`;
    langSwitch(root.querySelector('.langs'), paint);
    root.querySelectorAll('[data-today],[data-future]').forEach(button => button.onclick = () => {
      now = 'today' in button.dataset; paint(); window.scrollTo(0, 0);
    });
  }
  paint();
  const focus = focusedSpot(spots, new URLSearchParams(location.search));
  const stop = root.querySelector('#spot' + focus);
  if (now && stop) { stop.open = true; stop.querySelector('summary').focus(); }
}
