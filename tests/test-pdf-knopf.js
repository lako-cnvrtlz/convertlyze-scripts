// Prueft den PDF-Button in Dashboard und Bericht: Er richtet sich nach pdf_erlaubt vom Server und
// nennt Grund und Fehler als Text. Alle Daten sind erfunden.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-pdf-knopf.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = (ms) => new Promise((r) => setTimeout(r, ms));

const GRUND = 'PDFs bekommst du mit einem bezahlten Plan, dann auch für diese Analyse.';
const FEHLER = 'Das PDF konnte nicht erstellt werden. Versuche es in ein paar Minuten noch einmal.';
const ANALYSE = { id: 'a1', user_id: 'u1', status: 'completed', landing_page_url: 'https://beispiel.test/angebot', keyword: 'Thema', created_at: '2026-01-15T10:00:00Z', overall_score_weighted: 70 };
const antwort = (status, body) => ({ ok: status < 300, status, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

async function oeffne(seite, analyse, pdfAntwort) {
  const bericht = seite === 'report.js';
  const dom = new JSDOM(bericht ? '<div class="section-ki-agent-btn"></div>' : '<div id="cvz-dashboard-app"></div>', {
    url: 'https://www.convertlyze.com/' + (bericht ? 'report?id=a1' : 'member/dashboard'), runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  });
  const w = dom.window;
  const pdfAufrufe = [];
  w.alert = () => {};
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} }; // kennt jsdom nicht
  w.$memberstackDom = { getCurrentMember: async () => ({ data: { id: 'mem_test' } }), getMemberCookie: async () => 'token-fuer-den-test' };
  w.supabase = { createClient: () => ({}) };
  w.fetch = async (url) => {
    url = String(url);
    if (url.includes('generate-pdf-report')) { pdfAufrufe.push(url); return antwort(pdfAntwort.status, pdfAntwort.body); }
    if (url.includes('/analyses/')) return antwort(200, { analysis: analyse, current_user_id: 'u1' });
    if (url.includes('/analyses')) return antwort(200, { analyses: [analyse] });
    if (url.includes('dashboard-account')) return antwort(200, { user: { id: 'u1', email: 'test@beispiel.test', license_type: 'Free', license_status: 'active' }, plan_limits: { name: 'Free', page_agent_sessions_limit: 1, content_strategy_sessions_limit: 0 }, tracker_quota: { used: 0, limit: 0 } });
    return antwort(200, {});
  };
  w.eval(fs.readFileSync(path.join(__dirname, '..', seite), 'utf8'));
  let knopf = null;
  for (let i = 0; i < 60 && !knopf; i++) { await warte(50); knopf = w.document.querySelector(bericht ? '.cvz-pdf-btn' : '[aria-label^="Report herunterladen"]'); }
  if (!knopf) return { fehlt: true, hinweis: '', gesperrt: null, aufrufe: 0, schliesse: () => w.close() };
  const gesperrt = knopf.getAttribute('aria-disabled') === 'true';
  knopf.click();
  await warte(150);
  const h = w.document.getElementById('cvz-click-hint');
  const ergebnis = { gesperrt, hinweis: h ? h.textContent : '', aufrufe: pdfAufrufe.length, bedienbar: !knopf.disabled, knopfText: knopf.textContent.trim() };
  w.close();
  return ergebnis;
}

(async () => {
  for (const seite of ['dashboard.js', 'report.js']) {
    const nein = { status: 403, body: { error: 'x', code: 'PLAN_RESTRICTED' } };
    let e = await oeffne(seite, { ...ANALYSE, analysis_source: 'Free', pdf_erlaubt: false }, nein);
    check(seite + ' AK-6: gesperrt, nennt den Grund, fragt den Server nicht', e.gesperrt === true && e.hinweis === GRUND && e.aufrufe === 0, JSON.stringify(e));

    const kaputt = { status: 502, body: { error: 'PDF-Generierung fehlgeschlagen' } };
    e = await oeffne(seite, { ...ANALYSE, analysis_source: 'Free', pdf_erlaubt: true }, kaputt);
    check(seite + ' AK-1: kostenlose Analyse mit Erlaubnis ist nicht gesperrt', e.gesperrt === false && e.aufrufe === 1, JSON.stringify(e));
    check(seite + ' AK-7: Fehler steht als Text da, Knopf bleibt bedienbar', e.hinweis === FEHLER && e.bedienbar === true, JSON.stringify(e));

    e = await oeffne(seite, { ...ANALYSE, analysis_source: 'Free' }, nein);
    check(seite + ' ohne Angabe vom Server: nicht gesperrt, Ablehnung nennt den Grund', e.gesperrt === false && e.aufrufe === 1 && e.hinweis === GRUND, JSON.stringify(e));
  }
  console.log(fehler ? 'FEHLER: ' + fehler : 'Alles OK');
  process.exit(fehler ? 1 : 0);
})();
