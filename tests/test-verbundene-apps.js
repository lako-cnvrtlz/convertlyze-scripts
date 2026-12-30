// Prueft "Verbundene Apps" in den Einstellungen (SPEC-100, AK-4, AK-37).
// Start: NODE_PATH=/pfad/zu/node_modules node tests/test-verbundene-apps.js
'use strict';
const fs = require('fs');
const path = require('path');
const { JSDOM } = require('jsdom');
const DATEI = path.join(__dirname, '..', 'settings', 'verbundene-apps.js');
const CODE = fs.existsSync(DATEI) ? fs.readFileSync(DATEI, 'utf8') : '';
let fehler = 0;
function check(name, ok, detail) { console.log((ok ? 'OK ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || ''))); if (!ok) fehler++; }
const warte = () => new Promise((r) => setTimeout(r, 40));
const APP = (id, name, am) => ({ client: { id, name }, scopes: ['openid'], granted_at: am });

async function oeffne(o) {
  const dom = new JSDOM(o.html || '<div id="cvly-settings"></div><p id="danach"></p>', { url: 'https://www.convertlyze.com/member/einstellungen', runScripts: 'outside-only' });
  const w = dom.window;
  let apps = o.apps || [];
  const log = [];
  const namen = Object.assign({}, o.namen);
  if (o.staging) w.cvlyUmgebung = 'staging';
  w.fetch = async (url, init) => {
    log.push('nutzung ' + url + ' ' + init.headers.Authorization);
    if (o.nutzungHaengt) return new Promise(() => {});
    if (!o.nutzung) return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => ({ nutzung: o.nutzung }) };
  };
  w.cvzAuth = { client: async () => ({ auth: {
    getSession: async () => ({ data: { session: { access_token: 'zugang-1' } } }),
    getUser: async () => (o.namenFehler ? { data: { user: null }, error: { status: 500 } } : { data: { user: { user_metadata: Object.assign({}, namen) } }, error: null }),
    updateUser: async ({ data }) => { log.push('name ' + JSON.stringify(data)); if (o.speicherFehler) return { data: null, error: { status: 500 } }; Object.assign(namen, data); return { data: {}, error: null }; },
    oauth: {
    listGrants: async () => { log.push('liste'); return o.listeFehler ? { data: null, error: o.listeFehler } : { data: apps, error: null }; },
    revokeGrant: async ({ clientId }) => { log.push('trennen ' + clientId); if (o.trennFehler) return { data: null, error: { status: 500 } }; apps = apps.filter((a) => a.client.id !== clientId); return { data: {}, error: null }; },
  } } }) };
  w.eval(CODE);
  await warte();
  const d = w.document;
  return { log, d, box: () => d.getElementById('cvz-verbundene-apps'), text: () => (d.getElementById('cvz-verbundene-apps') || {}).textContent || '',
    knoepfe: (t) => [...d.querySelectorAll('#cvz-verbundene-apps button')].filter((b) => b.textContent === t) };
}

(async () => {
  let s = await oeffne({ apps: [APP('a', 'Claude', '2026-12-30T11:07:40Z'), APP('b', 'Claude', '2026-12-30T11:27:05Z')] });
  check('AK-37: zeigt je Verbindung Datum und Uhrzeit', (s.text().match(/Verbunden am 30\.12\.2026/g) || []).length === 2 && s.knoepfe('Trennen').length === 2, s.text());
  check('steht unter der Plan-Karte', s.d.getElementById('cvly-settings').nextElementSibling === s.box());
  check('Knöpfe sind für Vorlesehilfen unterscheidbar', new Set(s.knoepfe('Trennen').map((b) => b.getAttribute('aria-label'))).size === 2);

  s.knoepfe('Trennen')[0].click(); await warte();
  check('Trennen fragt erst nach', s.log.filter((l) => l.startsWith('trennen')).length === 0 && s.knoepfe('Ja, trennen').length === 1 && s.knoepfe('Abbrechen').length === 1, s.text());
  s.knoepfe('Abbrechen')[0].click(); await warte();
  check('Abbrechen ändert nichts', s.knoepfe('Trennen').length === 2 && !s.log.some((l) => l.startsWith('trennen')));
  s.knoepfe('Trennen')[0].click(); await warte();
  const erste = s.log.length;
  s.knoepfe('Ja, trennen')[0].click(); await warte();
  check('AK-4: trennt genau diese Verbindung', s.log[erste] === 'trennen b' || s.log[erste] === 'trennen a', s.log.join());
  check('AK-4: Liste ist danach aktuell', s.knoepfe('Trennen').length === 1 && /getrennt/.test(s.text()), s.text());

  s = await oeffne({ apps: [APP('alt', 'Claude', '2026-12-01T10:00:00Z'), APP('neu', 'Claude', '2026-12-30T10:00:00Z')] });
  check('neueste Verbindung zuerst', s.text().indexOf('30.12.2026') < s.text().indexOf('01.12.2026'), s.text());

  s = await oeffne({ apps: [APP('a', 'Claude', '2026-12-30T11:07:40Z')], trennFehler: true });
  s.knoepfe('Trennen')[0].click(); await warte();
  s.knoepfe('Ja, trennen')[0].click(); await warte();
  check('Fehler beim Trennen: sagt, dass die Verbindung noch besteht', /besteht noch/.test(s.text()) && s.knoepfe('Trennen').length === 1, s.text());

  const ZWEI = [APP('a', 'Claude', '2026-12-30T11:07:40Z'), APP('b', 'Claude', '2026-12-29T11:27:05Z')];
  s = await oeffne({ apps: ZWEI, namen: { cvz_app_b: 'Claude Arbeit' } });
  check('AK-39: zeigt den eigenen Namen und die App', /Claude Arbeit/.test(s.text()) && /App: Claude/.test(s.text()), s.text());
  s.knoepfe('Umbenennen')[0].click(); await warte();
  let feld = s.d.querySelector('#cvz-verbundene-apps input');
  check('AK-39: Umbenennen öffnet ein beschriftetes Feld', feld && feld.getAttribute('aria-label') && s.d.activeElement === feld);
  feld.value = ' Claude privat '; s.knoepfe('Speichern')[0].click(); await warte();
  check('AK-39: speichert nur diese Verbindung', s.log.includes('name {"cvz_app_a":"Claude privat"}') && /Claude privat/.test(s.text()) && /Claude Arbeit/.test(s.text()), s.log.join());
  s.knoepfe('Umbenennen')[1].click(); await warte();
  s.d.querySelector('#cvz-verbundene-apps input').value = ''; s.knoepfe('Speichern')[0].click(); await warte();
  check('AK-39: leeres Feld entfernt den Namen', s.log.includes('name {"cvz_app_b":null}') && !/Claude Arbeit/.test(s.text()), s.log.join());
  s.knoepfe('Trennen')[0].click(); await warte(); s.knoepfe('Ja, trennen')[0].click(); await warte();
  check('AK-39: Trennen räumt den Namen auf und nennt ihn', s.log.includes('name {"cvz_app_a":null}') && /Claude privat ist getrennt/.test(s.text()), s.text());
  s = await oeffne({ apps: ZWEI, speicherFehler: true });
  s.knoepfe('Umbenennen')[0].click(); await warte();
  s.d.querySelector('#cvz-verbundene-apps input').value = 'x'; s.knoepfe('Speichern')[0].click(); await warte();
  check('AK-39: Fehler beim Speichern wird gemeldet', /Name wurde nicht gespeichert/.test(s.text()) && s.knoepfe('Trennen').length === 2, s.text());
  s = await oeffne({ apps: ZWEI, namenFehler: true });
  check('AK-39: ohne Namen bleibt Trennen möglich', s.knoepfe('Trennen').length === 2, s.text());

  const vor = (tage) => new Date(Date.now() - tage * 86400000).toISOString();
  const heute = new Date(); heute.setHours(0, 5, 0, 0);
  s = await oeffne({ apps: [APP('a', 'Claude', vor(3)), APP('b', 'Claude', vor(4)), APP('c', 'Claude', vor(200))], nutzung: { a: heute.toISOString(), b: null, c: null } });
  check('AK-41: fragt nur nach den eigenen Verbindungen, mit Anmeldung', s.log.includes('nutzung https://app.convertlyze.com/api/user/verbundene-apps/nutzung?apps=a,b,c Bearer zugang-1'), s.log.join());
  check('AK-41: letzte Nutzung heute', /Zuletzt genutzt: heute, 00:05 Uhr/.test(s.text()), s.text());
  check('AK-41: noch nicht genutzt', (s.text().match(/Noch nicht genutzt/g) || []).length === 1, s.text());
  check('AK-41: das Protokoll reicht nur 90 Tage zurück', (s.text().match(/Seit über 90 Tagen nicht genutzt/g) || []).length === 1, s.text());
  s.knoepfe('Umbenennen')[0].click(); await warte();
  s.knoepfe('Speichern')[0].click(); await warte();
  check('AK-41: bleibt nach dem Umbenennen stehen', /Zuletzt genutzt: heute/.test(s.text()), s.text());
  s = await oeffne({ apps: ZWEI, nutzung: { a: '2026-01-02T10:00:00Z', b: null } });
  check('AK-41: ältere Nutzung mit Datum', /Zuletzt genutzt: 02\.01\.2026, \d\d:00 Uhr/.test(s.text()), s.text());
  for (const stoerung of [{}, { nutzungHaengt: true }]) {
    s = await oeffne(Object.assign({ apps: ZWEI }, stoerung));
    check('AK-41: ohne Auskunft keine Aussage zur Nutzung, Trennen geht', !/genutzt/i.test(s.text()) && s.knoepfe('Trennen').length === 2, s.text());
  }
  s = await oeffne({ apps: ZWEI, staging: true, nutzung: {} });
  check('Staging fragt nie die Produktion', s.log.some((l) => l.startsWith('nutzung https://app-staging.convertlyze.com/')) && !s.log.some((l) => l.includes('//app.convertlyze.com')), s.log.join());

  s = await oeffne({ apps: [] });
  check('Ohne Verbindung keine Abfrage der Nutzung', !s.log.some((l) => l.startsWith('nutzung')));
  check('Keine App: Hinweis stimmt auch nach dem Trennen', /Zurzeit ist keine App verbunden/.test(s.text()), s.text());
  check('Überschrift steht links wie in den Nachbarkarten', s.d.querySelector('#cvz-verbundene-apps h2').style.textAlign === 'left');
  s = await oeffne({ listeFehler: { status: 404 } });
  check('Funktion nicht verfügbar: Bereich bleibt weg', !s.box());
  s = await oeffne({ listeFehler: { status: 500 } });
  check('Störung: Hinweis statt falscher leerer Liste', /nicht geladen/.test(s.text()) && !/keine App verbunden/.test(s.text()), s.text());
  s = await oeffne({ apps: [APP('a', '<b>x</b>', '2026-12-30T11:07:40Z')] });
  check('Name der App wird nie als HTML gelesen', !s.d.querySelector('#cvz-verbundene-apps b') && s.text().includes('<b>x</b>'));
  s = await oeffne({ html: '<div id="cvz-verbundene-apps"></div><div id="cvly-settings"></div>', apps: [] });
  check('Nutzt ein vorhandenes Element', s.d.querySelectorAll('#cvz-verbundene-apps').length === 1 && /keine App verbunden/.test(s.text()));
  s = await oeffne({ html: '<p>andere Seite</p>', apps: [] });
  check('Auf anderen Seiten passiert nichts', !s.box() && s.log.length === 0);
  process.exit(fehler ? 1 : 0);
})().catch((e) => { console.log('FEHLER ' + e.message); process.exit(1); });
