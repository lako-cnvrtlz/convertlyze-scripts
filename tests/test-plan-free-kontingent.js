// Prueft: Im Free-Plan zeigt die Plan-Karte neben der Analyse auch Aufbau-Session und Tracker-Test.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-plan-free-kontingent.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const DATEI = path.join(__dirname, '..', 'settings', 'plan-free-kontingent.js');
const CODE = fs.existsSync(DATEI) ? fs.readFileSync(DATEI, 'utf8') : '';
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = () => new Promise((r) => setTimeout(r, 60));

const FREI = { license_type: 'Free', license_status: 'active', owner_user_id: null, page_agent_sessions_used_current_period: 0, ai_visibility_trial_started_at: null };
const vorTagen = (n) => new Date(Date.now() - n * 86400000).toISOString();

async function zeige(user) {
  const dom = new JSDOM('<div id="cvly-settings"><div id="cvly-credits-row"><p class="cvly-credits-label">Analysen diesen Monat</p></div><div id="cvly-tiles" class="cvly-tiles" style="display:none"></div></div>', { url: 'https://www.convertlyze.com/member/einstellungen', runScripts: 'outside-only' });
  const w = dom.window;
  w.$memberstackDom = { getMemberCookie: async () => 'token-fuer-den-test' };
  w.fetch = async () => ({ ok: true, status: 200, json: async () => ({ user, owner: null }) });
  w.eval(CODE);
  await warte();
  const box = w.document.getElementById('cvly-free-kontingent');
  return { text: box ? box.textContent : '', label: w.document.querySelector('.cvly-credits-label').textContent };
}

(async () => {
  let s = await zeige(FREI);
  check('Free: Aufbau-Session unbenutzt', /Aufbau-Session/.test(s.text) && /0 \/ 1 genutzt/.test(s.text), s.text);
  check('Free: Tracker-Test noch nicht gestartet', /7-Tage-Test/.test(s.text) && /Noch nicht gestartet/.test(s.text), s.text);
  check('Free: Analyse ist als einmalig beschriftet', s.label === 'Kostenlose Analyse (einmalig)', s.label);
  s = await zeige({ ...FREI, page_agent_sessions_used_current_period: 1, ai_visibility_trial_started_at: vorTagen(2) });
  check('Free: Aufbau verbraucht', /1 \/ 1 genutzt/.test(s.text), s.text);
  check('Free: Test läuft mit Enddatum', /Läuft/.test(s.text) && /Bis \d{2}\.\d{2}\.\d{4}/.test(s.text), s.text);
  s = await zeige({ ...FREI, ai_visibility_trial_started_at: vorTagen(9) });
  check('Free: Test beendet', /Beendet/.test(s.text), s.text);
  const ohneFeld = { ...FREI }; delete ohneFeld.ai_visibility_trial_started_at;
  s = await zeige(ohneFeld);
  check('Ohne Angabe zum Test keine Test-Kachel', /Aufbau-Session/.test(s.text) && !/7-Tage-Test/.test(s.text), s.text);
  s = await zeige({ ...FREI, license_type: 'Pro' });
  check('Bezahlter Plan: nichts Zusätzliches', s.text === '' && s.label === 'Analysen diesen Monat', s.text + s.label);
  s = await zeige({ ...FREI, owner_user_id: 'abc' });
  check('Teammitglied: nichts Zusätzliches', s.text === '', s.text);
  process.exit(fehler ? 1 : 0);
})();
