// SPEC-095 AK-2, AK-12, AK-14: Klick-ID nach Einwilligung ans Konto, bei Ablehnung löschen lassen.
// Aufruf: node tests/test-klick-merken.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) failed++;
}

var KLICK = { type: 'gclid', id: 'test123', ts: '2026-12-01T10:00:00.000Z' };
var COOKIE = 'a=1; cvz_click=' + encodeURIComponent(JSON.stringify(KLICK));

function lade(opt) {
  var gesendet = [], hoerer = {}, ablage = {};
  var fenster = {
    location: { hostname: opt.host || 'convertlyze-2.webflow.io' },
    Cookiebot: opt.cookiebot,
    addEventListener: function (n, f) { hoerer[n] = f; },
    sessionStorage: {
      getItem: function (k) { return ablage[k] || null; },
      setItem: function (k, v) { ablage[k] = v; },
    },
    $memberstackDom: {
      getMemberCookie: function () { return opt.token === null ? null : 'test-token'; },
      getCurrentMember: function () { return Promise.resolve({ data: opt.token === null ? null : { id: 'mem_test' } }); },
    },
  };
  var dok = { cookie: opt.ohneCookie ? '' : COOKIE };
  var fetch = function (url, init) {
    gesendet.push({ url: url, body: JSON.parse(init.body) });
    return Promise.resolve({ ok: true });
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'tracking', 'klick-merken.js'), 'utf8'),
    { window: fenster, document: dok, fetch: fetch, setTimeout: setTimeout, console: console });
  return { fenster: fenster, gesendet: gesendet, hoerer: hoerer, dok: dok };
}

var JA = { hasResponse: true, consent: { marketing: true } };
var NEIN = { hasResponse: true, consent: { marketing: false } };
var OFFEN = { hasResponse: false, consent: { marketing: false } };
var warte = function () { return new Promise(function (r) { setTimeout(r, 20); }); };

(async function () {
  var t = lade({ cookiebot: JA }); await warte();
  check('Mit Einwilligung geht der Klick ans Konto', t.gesendet.length === 1 &&
    /\/functions\/v1\/ad-click$/.test(t.gesendet[0].url) && t.gesendet[0].body.einwilligung === 'ja' &&
    t.gesendet[0].body.klick.id === 'test123', JSON.stringify(t.gesendet));
  t.hoerer.CookiebotOnConsentReady(); await warte();
  check('Derselbe Stand wird nicht doppelt gesendet', t.gesendet.length === 1);

  t = lade({ cookiebot: NEIN }); await warte();
  check('Ablehnung wird ohne Klick-ID gemeldet', t.gesendet.length === 1 &&
    t.gesendet[0].body.einwilligung === 'nein' && !t.gesendet[0].body.klick);

  check('Ablehnung löscht das Cookie', /^cvz_click=; max-age=0/.test(t.dok.cookie), t.dok.cookie);
  t = lade({ cookiebot: NEIN, token: null }); await warte();
  check('Ablehnung löscht das Cookie auch ohne Anmeldung', /max-age=0/.test(t.dok.cookie));

  t = lade({ cookiebot: OFFEN }); await warte();
  check('Ohne Entscheidung wird nichts gesendet', t.gesendet.length === 0);
  check('Ohne Entscheidung gilt offen und keine Klick-ID',
    t.fenster.cvzKlick.angaben().einwilligung === 'offen' && !t.fenster.cvzKlick.angaben().klick);

  t = lade({ cookiebot: JA, token: null }); await warte();
  check('Nicht angemeldet wird nichts gesendet', t.gesendet.length === 0);

  t = lade({ cookiebot: JA, ohneCookie: true }); await warte();
  check('Ohne Klick-ID wird nichts gesendet', t.gesendet.length === 0);

  t = lade({ cookiebot: JA, host: 'www.convertlyze.com' }); await warte();
  check('Auf convertlyze.com geht der Klick ans Konto', t.gesendet.length === 1 && t.fenster.cvzKlick !== undefined);

  if (failed > 0) { console.log('\n' + failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
})();
