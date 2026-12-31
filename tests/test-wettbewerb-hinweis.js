// Prueft den Hinweis zum Wettbewerber im Report. Laeuft mit dem echten report.js. Alle Daten sind erfunden.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-wettbewerb-hinweis.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = (ms) => new Promise((r) => setTimeout(r, ms));
const lies = (datei) => { try { return fs.readFileSync(path.join(__dirname, '..', datei), 'utf8'); } catch (e) { return ''; } };
const SKRIPT = lies('analyse/wettbewerb-hinweis.js');
const antwort = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

async function oeffne(hinweis, spaet) {
  const analyse = {
    id: 'a1', user_id: 'u1', status: 'completed', landing_page_url: 'https://beispiel.test/angebot', keyword: 'Thema',
    created_at: '2026-01-15T10:00:00Z', overall_score_weighted: 70, score_wettbewerb: 6,
    wettbewerb_summary: '<p>Zusammenfassung Differenzierung</p>',
  };
  if (hinweis !== undefined) analyse.wettbewerb_hinweis = hinweis;
  const dom = new JSDOM('<div class="section-ki-agent-btn"></div><div class="section-deep-dive-content"></div><div class="section-deep-dive-differenzierung"></div>', {
    url: 'https://www.convertlyze.com/report?id=a1', runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  });
  const w = dom.window;
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.$memberstackDom = { getCurrentMember: async () => ({ data: { id: 'mem_test' } }), getMemberCookie: async () => 'token-fuer-den-test' };
  w.supabase = { createClient: () => ({}) };
  w.fetch = async (url) => (String(url).includes('/analyses/') ? antwort({ analysis: analyse, current_user_id: 'u1' }) : antwort({}));
  w.eval(lies('report.js'));
  if (!spaet) w.eval(SKRIPT);
  for (let i = 0; i < 60 && !w.CVZ_REPORT; i++) await warte(50);
  await warte(50);
  if (spaet) w.eval(SKRIPT);
  return w;
}
const HOST = '.section-deep-dive-differenzierung';

(async () => {
  const text = 'Verglichen mit mitbewerber.test/angebot';
  let w = await oeffne(text);
  let knoten = w.document.querySelectorAll('.cvz-comp-note');
  check('AK-1: Satz steht genau einmal im Abschnitt Differenzierung', knoten.length === 1 && knoten[0].textContent === text && !!knoten[0].closest(HOST), String(knoten.length));
  check('AK-1: Satz steht vor den Karten', !!knoten[0] && !knoten[0].previousElementSibling);
  const kurzinfo = w.document.querySelector(HOST + ' .cvz-acc-teaser');
  check('Kurzinfo der zugeklappten Zeile bleibt die Zusammenfassung', !!kurzinfo && kurzinfo.textContent === 'Zusammenfassung Differenzierung', kurzinfo && kurzinfo.textContent);
  w.document.dispatchEvent(new w.CustomEvent('cvz:report-ready'));
  check('Zweites Ereignis verdoppelt den Satz nicht', w.document.querySelectorAll('.cvz-comp-note').length === 1);
  w.close();

  w = await oeffne(text, true);
  check('Script lädt nach dem Bericht: Satz steht trotzdem da', w.document.querySelectorAll('.cvz-comp-note').length === 1);
  w.close();

  for (const leer of [null, undefined, '', 7]) {
    w = await oeffne(leer);
    check('AK-3: kein Hinweis bei ' + String(leer), !!w.CVZ_REPORT && w.document.querySelectorAll('.cvz-comp-note').length === 0);
    w.close();
  }

  w = await oeffne('Eingetragener Wettbewerber: <img src=x onerror=alert(1)>');
  const n = w.document.querySelector('.cvz-comp-note');
  check('Text wird nicht als HTML ausgegeben', !!n && n.children.length === 0 && n.textContent.includes('<img'));
  w.close();
  console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung');
  process.exit(fehler ? 1 : 0);
})();
