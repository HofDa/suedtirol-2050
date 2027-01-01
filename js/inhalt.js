// What is about to leave the device, as text a teacher can read before it goes.
// It holds every sentence and every name somebody wrote. Numbers, colours and
// map ids stay out; the exact data can be opened below it.
import {t} from './texts.js';
import './texts-klasse.js';
import {plainName} from './zeichen.js';
import {answeredQuestions, wording, isYoung} from './questions.js';

const who = list => list?.length ? ` (${list.map(plainName).join(', ')})` : '';
const line = (...parts) => parts.filter(Boolean).join(' ');
const block = (title, rows) => rows.length ? ['', title, ...rows.map(r => '· ' + r)] : [];

export function planText(plan) {
  const of = (list, row) => (list || []).map(row);
  return [plan.title, plan.tagline, plan.summary,
    ...block(t('iParts'), of(plan.districts, d => line(d.name + ':', d.description))),
    ...block(t('wIdeas'), [...of(plan.places, p => line(p.name + who(p.contributors) + ':', p.description, p.why)),
      ...of(plan.changes, c => line(c.title + who(c.contributors) + ':', c.text))]),
    ...block(t('xCare'), of(plan.strategies, s => line(s.title + who(s.contributors) + ':', s.problem, s.text))),
    ...block(t('wFirstSteps'), of(plan.first_steps, s => line(s.title + who(s.contributors) + ':', s.text, s.who && t('wWho') + ' ' + s.who))),
    ...block(t('wAgreements'), of(plan.agreements, a => line(a.title + who(a.contributors) + ':', a.text))),
    ...block(t('wVoices'), of(plan.voices, v => `${plainName(v.from)}: ${v.text}`)),
    ...block(t('wTensions'), of(plan.tensions, q => line(q.topic + ':', (q.sides || []).join(' / '), q.question))),
    ...block(t('wTour'), of(plan.tour, s => s.text)),
    ...block(t('wMissing'), plan.missing || []),
  ].filter(s => s != null).join('\n');
}

// the file for the project team
export function wishesText({settings, answers, title, list}) {
  const asked = new Map(answeredQuestions(settings, answers).map(q => [q.id, wording(q, isYoung(settings)).q[settings.lang]]));
  return [line(settings.place.name + (title ? ':' : ''), title), t(list ? 'iListed' : 'iUnlisted'),
    ...(settings.own?.length ? block(t('iOwn'), settings.own) : []),
    ...answers.flatMap(a => [...block(plainName(a.nick), Object.entries(a.answers).map(([q, text]) => `${asked.get(q) || q} ${text}`)),
      ...(Object.keys(a.spots || {}).length ? ['· ' + t('iMarks', {n: Object.keys(a.spots).length})] : [])]),
  ].join('\n');
}

// a postcard link: the card, and what goes along with it only if chosen
export function cardText({card, world}) {
  const sides = c => [line(t('iTo'), c.to), line(t('iFrom'), [c.from, c.town].filter(Boolean).join(', ')), c.message];
  return [...sides(card), ...(card.re ? ['', t('iBefore'), ...sides(card.re)] : []),
    ...(world.ideas ? block(t('iLocal'), world.ideas.map(i => line(i.name + ':', i.why, i.strategy?.problem, i.strategy?.text))) : []),
    ...(world.plan ? ['', t('iWorld'), planText(world.plan.plan)] : [])].join('\n');
}
