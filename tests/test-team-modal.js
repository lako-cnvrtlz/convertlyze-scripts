// Prüft team-modal.js in einer nachgebauten Seite (Aufruf: node tests/test-team-modal.js, braucht jsdom).
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');

let fails = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) fails++;
}
const file = path.join(__dirname, '..', 'team-modal.js');
const tick = () => new Promise(r => setTimeout(r, 30));

(async () => {
  if (!fs.existsSync(file)) { check('team-modal.js ist vorhanden', false); process.exit(1); }
  const code = fs.readFileSync(file, 'utf8');
  const dom = new JSDOM('<!doctype html><body><button id="open-team-modal">Team</button></body>', { runScripts: 'outside-only', url: 'https://example.test/' });
  const w = dom.window;
  const calls = [];
  w.cvlSupabaseUrl = 'https://projekt.example.test';
  w.cvlSupabaseAnonKey = 'anon';
  w.$memberstackDom = {
    getCurrentMember: async () => ({ data: { id: 'mem_1' } }),
    getMemberCookie: async () => 'test-token'
  };
  w.fetch = async (url, opts) => {
    calls.push({ url: String(url), body: opts && opts.body ? JSON.parse(opts.body) : null });
    return { ok: true, status: 200, json: async () => ({
      user_id: 'u1', team_id: 't1', owner_id: 'u1', is_owner: true, max_seats: 3, used_seats: 1,
      members: [{ id: 'm1', role: 'owner', user_id: 'u1', users: { id: 'u1', full_name: 'Erika Beispiel', email: 'erika@example.test' } }],
      pending_invites: [{ id: 'i1', email: '<img src=x onerror=alert(1)>@example.test', created_at: '2026-12-01T00:00:00Z' }]
    }) };
  };
  w.eval(code);
  w.eval(code); // zweites Einbinden darf nichts verdoppeln
  check('Fenster wird genau einmal aufgebaut', w.document.querySelectorAll('#cvl-team-overlay').length === 1);
  w.document.getElementById('open-team-modal').click();
  await tick(); await tick();
  check('Fenster ist offen', w.document.getElementById('cvl-team-overlay').classList.contains('is-open'));
  check('AK-1: Mitglieder sichtbar', w.document.body.textContent.includes('Erika Beispiel'));
  w.document.querySelector('[data-tab="pending"]').click();
  await tick();
  check('AK-1: offene Einladungen sichtbar', w.document.getElementById('cvl-pending-list').textContent.includes('@example.test'));
  check('E-Mail-Adresse wird als Text eingesetzt, nicht als HTML', !w.document.querySelector('#cvl-pending-list img'));
  w.document.getElementById('cvl-invite-email').value = 'neu@example.test';
  w.document.getElementById('cvl-invite-btn').click();
  await tick();
  w.document.querySelector('.cvl-btn-revoke').click();
  await tick();
  const ok = w.document.getElementById('cvl-confirm-ok');
  if (w.document.getElementById('cvl-confirm-modal').style.display !== 'none') ok.click();
  await tick();
  const names = calls.map(c => c.url.split('/').pop());
  check('Einladen und Zurückziehen rufen die Schnittstellen auf', names.includes('invite-team-member') && names.includes('revoke-team-invite'), names.join(','));
  check('AK-2: jeder Aufruf enthält das memberstack_token', calls.length > 0 && calls.every(c => c.body && c.body.memberstack_token === 'test-token'), JSON.stringify(calls.filter(c => !c.body || !c.body.memberstack_token)));
  check('AK-3: kein direkter Datenbankzugriff', calls.every(c => !c.url.includes('/rest/v1')) && !code.includes('/rest/v1'));
  process.exit(fails ? 1 : 0);
})();
