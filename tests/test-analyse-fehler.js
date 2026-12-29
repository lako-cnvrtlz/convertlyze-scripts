// Prueft: Scheitert der Start einer Analyse, bleibt man im Formular und sieht, warum.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-analyse-fehler.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM, VirtualConsole } = require('jsdom');
const CODE = fs.readFileSync(path.join(__dirname, '..', 'analyse', 'analyse-formular-steps.js'), 'utf8');
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = () => new Promise((r) => setTimeout(r, 40));

const EINGABEN = { step: 3, url: 'https://beispiel.de', keyword: 'Thema', goal: 'Demo-Anfrage', audience: '', competitor: '' };
const GUTHABEN = { credits: { credits_limit: 5, credits_used_current_period: 0 } };
const antwort = (status, body) => ({ ok: status < 300, status, json: async () => body });

async function starte(opt) {
  const seitenwechsel = [];
  let geklickt = false, seitKlick = 0; // Das Token fehlt erst beim Absenden, die Guthabenabfrage davor hat es noch.
  const konsole = new VirtualConsole();
  konsole.on('jsdomError', (e) => { if (/navigation/i.test(e.message)) seitenwechsel.push(e.message); });
  const dom = new JSDOM('<div id="cvz-analyse-app"></div>', { url: 'https://www.convertlyze.com/analyse/formular', runScripts: 'outside-only', virtualConsole: konsole });
  const w = dom.window;
  w.sessionStorage.setItem('cvz_analyse_draft_v1', JSON.stringify(EINGABEN));
  w.$memberstackDom = {
    getCurrentMember: async () => ({ data: { id: 'mem_test', auth: { email: 'test@beispiel.de' } } }),
    getMemberCookie: async () => (opt.ohneToken && geklickt && ++seitKlick > 1 ? null : 'token-fuer-den-test'),
  };
  w.fetch = async (url) => {
    if (url.includes('effective-credits')) return antwort(200, GUTHABEN);
    if (opt.netzfehler) throw new Error('offline');
    return antwort(opt.status, opt.body);
  };
  w.eval(CODE);
  await warte();
  geklickt = true;
  w.document.querySelector('[data-act="next"]').click();
  await warte();
  const d = w.document;
  const knopf = d.querySelector('[data-act="next"]');
  return {
    text: (d.querySelector('.cvz-an-err') || {}).textContent || '',
    bedienbar: !!knopf && !knopf.disabled,
    entwurf: w.sessionStorage.getItem('cvz_analyse_draft_v1'),
    seitenwechsel,
  };
}

async function pruefe(name, opt, muster) {
  const s = await starte(opt);
  check(name + ': Meldung steht im Formular', muster.test(s.text), s.text);
  check(name + ': kein Seitenwechsel, Eingaben bleiben, Knopf bedienbar', !s.seitenwechsel.length && !!s.entwurf && s.bedienbar);
}

(async () => {
  await pruefe('Anmeldung abgelehnt', { status: 401, body: {} }, /melde dich neu an/i);
  await pruefe('Kein Token', { ohneToken: true, status: 200, body: {} }, /melde dich neu an/i);
  await pruefe('Serverfehler', { status: 500, body: {} }, /nicht gestartet/);
  await pruefe('Kein Guthaben', { status: 200, body: { success: false, status: 'ok' } }, /keine Analysen mehr/i);
  await pruefe('Plan abgelaufen', { status: 200, body: { status: 'license_block' } }, /Plan ist abgelaufen/);
  await pruefe('Netzfehler', { netzfehler: true }, /Dashboard/);
  console.log(fehler ? 'FEHLER: ' + fehler : 'Alles OK');
  process.exit(fehler ? 1 : 0);
})();
