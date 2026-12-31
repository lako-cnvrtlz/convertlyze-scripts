// Prueft die Texte zu fehlgeschlagenen Analysen in Report und Dashboard. Alle Daten sind erfunden.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-analyse-fehlertexte.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const lies = (d) => fs.readFileSync(path.join(__dirname, '..', d), 'utf8');
const antwort = (body) => ({ ok: true, status: 200, json: async () => body, text: async () => JSON.stringify(body), headers: { get: () => 'application/json' } });

const TECHNISCH = 'technischer Fehler';
const ERWARTET = {
  ziel_startseite: ['Deine Adresse leitet auf eine Startseite weiter.', 'Seite nicht erreichbar, bitte Adresse prüfen'],
  ziel_nicht_gefunden: ['Unter dieser Adresse haben wir keine Seite gefunden.', 'Seite nicht erreichbar, bitte Adresse prüfen'],
  ziel_abgelehnt: ['Deine Website lässt unseren Abruf nicht zu. Meist liegt das an einem Schutz vor Bots. Bitte deine Technik, Abrufe von Convertlyze zu erlauben, oder prüfe eine andere Seite. Es wurde nichts abgebucht.', 'Deine Website lässt unseren Abruf nicht zu'],
  ziel_keine_antwort: ['Deine Website hat einen Serverfehler gemeldet. Prüfe, ob sich die Seite im Browser öffnen lässt, und versuche es später noch einmal. Es wurde nichts abgebucht.', 'Deine Website hat einen Serverfehler gemeldet'],
};

async function seite(datei, code) {
  const bericht = datei === 'report.js';
  const analyse = { id: 'a1', user_id: 'u1', status: 'failed', error_message: code, landing_page_url: 'https://beispiel.test/angebot', keyword: 'Thema', created_at: '2026-01-15T10:00:00Z' };
  const dom = new JSDOM(bericht ? '<div class="section-ki-agent-btn"></div>' : '<div id="cvz-dashboard-app"></div>', {
    url: 'https://www.convertlyze.com/' + (bericht ? 'report?id=a1' : 'member/dashboard'), runScripts: 'outside-only', pretendToBeVisual: true, virtualConsole: new VirtualConsole(),
  });
  const w = dom.window;
  w.IntersectionObserver = class { observe() {} unobserve() {} disconnect() {} };
  w.$memberstackDom = { getCurrentMember: async () => ({ data: { id: 'mem_test' } }), getMemberCookie: async () => 'token-fuer-den-test' };
  w.supabase = { createClient: () => ({}) };
  w.fetch = async (url) => {
    url = String(url);
    if (url.includes('/analyses/')) return antwort({ analysis: analyse, current_user_id: 'u1' });
    if (url.includes('/analyses')) return antwort({ analyses: [analyse] });
    if (url.includes('dashboard-account')) return antwort({ user: { id: 'u1', email: 'test@beispiel.test', license_type: 'Free', license_status: 'active' }, plan_limits: { name: 'Free', page_agent_sessions_limit: 1, content_strategy_sessions_limit: 0 }, tracker_quota: { used: 0, limit: 0 } });
    return antwort({});
  };
  w.eval(lies('analyse/analyse-fehlertexte.js'));
  w.eval(lies(datei));
  const muster = bericht ? /abgebucht|technischer Fehler/ : /beispiel\.test/;
  let text = '';
  for (let i = 0; i < 60 && !muster.test(text); i++) {
    await new Promise((r) => setTimeout(r, 50));
    const ort = bericht ? w.document.body : w.document.querySelector('.cvz-p-meta-error');
    text = ort ? ort.textContent : '';
    if (!bericht && text) break;
  }
  w.close();
  return text;
}

(async () => {
  for (const [code, [report, dashboard]] of Object.entries(ERWARTET)) {
    let t = await seite('report.js', code);
    check('Report nennt den Grund: ' + code, t.includes(report) && !t.includes(TECHNISCH), t.slice(0, 200));
    t = await seite('dashboard.js', code);
    check('Dashboard nennt den Grund: ' + code, t.endsWith(' · ' + dashboard), t);
  }
  for (const code of [null, 'constructor', 'HTTP 500']) {
    check('Unbekannter Grund bleibt technischer Fehler: ' + code, (await seite('report.js', code)).includes(TECHNISCH));
    check('Dashboard, unbekannter Grund: ' + code, (await seite('dashboard.js', code)).endsWith('Analyse fehlgeschlagen, bitte neu starten'));
  }
  console.log(fehler ? fehler + ' Fehler' : 'Alles in Ordnung');
  process.exit(fehler ? 1 : 0);
})();
