// Prueft: Das Profilformular wird aus den Kontodaten befuellt und ueberschreibt nie mit leeren Feldern.
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-profile-form.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const CODE = fs.readFileSync(path.join(__dirname, '..', 'profile-form.js'), 'utf8');
let fehler = 0;
function check(name, ok) { console.log((ok ? 'OK ' : 'FEHLER ') + name); if (!ok) fehler++; }
const warte = () => new Promise((r) => setTimeout(r, 30));

async function lade(billing) {
  const dom = new JSDOM('<input id="profile-salutation"><input id="profile-firstname"><input id="profile-lastname">' +
    '<input id="profile-email"><button id="profile-save">Speichern</button>', { runScripts: 'outside-only' });
  const w = dom.window, gespeichert = [];
  w.console.error = () => {};
  w.$memberstackDom = {
    getCurrentMember: async () => ({ data: { id: 'mem_test', auth: { email: 'test@beispiel.de' }, customFields: {} } }),
    getMemberCookie: async () => 'token-fuer-den-test',
  };
  w.fetch = async (url, o) => {
    if (url.endsWith('get-user-billing')) return { ok: billing.status === 200, json: async () => billing.body };
    gespeichert.push(JSON.parse(o.body));
    return { ok: true, json: async () => ({ success: true }) };
  };
  w.eval(CODE);
  await warte();
  const d = w.document;
  return { d, gespeichert, klick: async () => { d.getElementById('profile-save').click(); await warte(); } };
}

(async () => {
  const s = await lade({ status: 200, body: { data: { salutation: 'Frau', firstname: 'Erika', lastname: 'Muster' } } });
  check('Felder kommen aus den Kontodaten', s.d.getElementById('profile-firstname').value === 'Erika' &&
    s.d.getElementById('profile-lastname').value === 'Muster');
  await s.klick();
  check('Speichern behält die Namen', s.gespeichert[0] && s.gespeichert[0].firstname === 'Erika' && s.gespeichert[0].lastname === 'Muster');

  const f = await lade({ status: 500, body: { error: 'x' } });
  await f.klick();
  check('Ohne geladene Daten wird nicht gespeichert', f.gespeichert.length === 0);

  console.log(fehler ? 'FEHLER: ' + fehler : 'Alles OK');
  process.exit(fehler ? 1 : 0);
})();
