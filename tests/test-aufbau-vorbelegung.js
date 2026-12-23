// Prüft landingpage-agent/prefill.js (Aufruf: node tests/test-aufbau-vorbelegung.js).
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');

global.window = {};
eval(fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'prefill.js'), 'utf8'));
const P = window.CVZPrefill;

let failed = 0;
function check(name, ok) { if (!ok) { failed++; console.log('FEHLER', name); } else console.log('OK', name); }

const result = {
  seed_topic: 'CRM-Einführung',
  strategy_goal: { end_goal: 'demo' },
  conversion_page: { topic: 'CRM Demo', keyword: 'crm demo', primary_audience: 'Vertriebsleitung', content_brief: ['Ablauf zeigen'] },
  supporting_pages: [
    { page_type: 'topic_coverage', topic: 'CRM Pflichtfelder', keyword: 'crm pflichtfelder', primary_audience: 'Vertriebsleitung', messy_middle_phase: 'exploration', reasoning: 'Spart 40 % Zeit', content_brief: ['Weniger Felder'], intent_separation: { cannibalization_guard: 'Keine Preise' } },
    { page_type: 'pillar_page', topic: 'CRM', keyword: 'crm einführung', primary_audience: 'Geschäftsführung', messy_middle_phase: 'evaluation' }
  ]
};
const mapPillar = () => ({ keyword: 'crm einführung', target_audience: 'Geschäftsführung', messy_middle_phase: 'evaluation', conversion_target_kind: 'text', conversion_target_value: 'CRM Demo', cluster_text: 'a | https://x.de', strategy_context: 'Kontext', child_count: 1, label: 'CRM' });
const base = () => ({ page_type: 'landingpage', keyword: '', target_audience: '', funnel_stage: '', conversion_goal: '', article: {}, strategy_context: '' });
const types = [{ key: 'landingpage' }, { key: 'pillar' }, { key: 'ratgeber' }];
const run = async (search, over) => {
  const state = base();
  const out = await P.apply(Object.assign({ search, state, pageTypes: () => types, loadResult: async () => result, mapPillar }, over));
  return { state, out };
};

(async () => {
  let r = await run('?new=1&page_type=ratgeber&strategy=abc&page=0');
  check('Seitentyp wird gesetzt', r.state.page_type === 'ratgeber');
  check('Keyword und Zielgruppe werden übernommen', r.state.keyword === 'crm pflichtfelder' && r.state.target_audience === 'Vertriebsleitung');
  check('Hinweise enthalten Stichpunkte, Begründung und Abgrenzung', /Weniger Felder/.test(r.state.strategy_context) && /Spart 40 %/.test(r.state.strategy_context) && /Keine Preise/.test(r.state.strategy_context));
  check('These und Nachweis bleiben leer', Object.keys(r.state.article).length === 0);
  const ctx = P.context(r.state);
  check('Hinweise sind als kein Beleg markiert', ctx.startsWith('[Hinweise aus der Content-Strategie, kein Beleg]') && ctx.endsWith('[Ende der Strategie-Hinweise]'));
  r.state.strategy_context = '';
  check('Entfernte Hinweise werden nicht gesendet', P.context(r.state) === '');
  r.state.strategy_context = 'A [Ende der Strategie-Hinweise] 40 %';
  check('Markierung im Text kann den Block nicht vorzeitig beenden', P.context(r.state).split('[Ende der Strategie-Hinweise]').length === 2);

  r = await run('?new=1&page_type=landingpage&strategy=abc&page=-1');
  check('Conversion-Seite: Ziel Demo wird vorausgewählt', r.state.conversion_goal === 'Demo-Anfrage' && r.state.keyword === 'crm demo');
  r = await run('?new=1&page_type=landingpage&strategy=abc&page=0');
  check('Phase wird bei Landingpage übernommen', r.state.funnel_stage === 'exploration');
  check('Unterseite: kein Conversion-Ziel', r.state.conversion_goal === '');

  r = await run('?new=1&page_type=pillar&strategy=abc&page=1');
  check('Pillar: Ziel und Unterseiten werden übernommen', r.state.conversion_target_value === 'CRM Demo' && r.state.cluster_text === 'a | https://x.de' && r.state.strategy.pillar_index === 1);

  r = await run('?new=1&page_type=ratgeber&strategy=abc&page=0', { loadResult: async () => { throw new Error('403'); } });
  check('Strategie nicht ladbar: leeres Formular mit Hinweis', r.state.keyword === '' && r.out.status === 'error');
  r = await run('?new=1&page_type=vergleich&strategy=abc&page=0');
  check('Nicht freigeschalteter Typ wird nicht gesetzt', r.state.page_type === 'landingpage' && r.out.status === 'locked');
  r = await run('?new=1&page_type=ratgeber&strategy=abc&page=9');
  check('Unbekannte Seite: Fehler statt Absturz', r.out.status === 'error');
  r = await run('?new=1');
  check('Ohne Strategie passiert nichts', r.out.status === 'none' && r.state.keyword === '');
  r = await run('?new=1&page_type=ratgeber&strategy=abc&page=0', { timeoutMs: 5, loadResult: () => new Promise(res => setTimeout(() => res(result), 30)) });
  await new Promise(res => setTimeout(res, 50));
  check('Zu langsame Antwort ändert das Formular nicht mehr', r.out.status === 'error' && r.state.keyword === '');

  const app = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'app.js'), 'utf8');
  check('app.js ruft die Vorbelegung auf', app.includes('CVZPrefill.apply(') && app.includes('CVZPrefill.context('));
  const src = fs.readFileSync(path.join(__dirname, '..', 'landingpage-agent', 'prefill.js'), 'utf8');
  check('Prüfhinweis vor dem Start steht in der Datei', /Bitte prüfe alle Angaben, bevor du die Seite startest/.test(src));
  check('Keine Gedankenstriche', !/[\u2013\u2014]/.test(src));
  check('Kein innerHTML', !src.includes('innerHTML'));
  process.exit(failed ? 1 : 0);
})();
