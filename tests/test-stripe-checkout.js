// SPEC-091 AK-1: Einzelpakete starten auf der Testseite den Stripe-Checkout, auf der Live-Seite bleibt der bisherige Weg.
// Aufruf: node tests/test-stripe-checkout.js
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var failed = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) failed++;
}

function lade(host, antwort) {
  var gesendet = [];
  var fenster = {
    location: { hostname: host, href: '' },
    $memberstackDom: { getMemberCookie: function () { return Promise.resolve('test-token'); } },
  };
  var fetch = function (url, init) {
    gesendet.push({ url: url, body: JSON.parse(init.body) });
    return Promise.resolve({ ok: antwort.ok, json: function () { return Promise.resolve(antwort.body); } });
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'checkout', 'stripe-checkout.js'), 'utf8'),
    { window: fenster, fetch: fetch, Promise: Promise, JSON: JSON, Error: Error, String: String });
  return { fenster: fenster, gesendet: gesendet };
}

(async function () {
  check('convertlyze.com bleibt beim bisherigen Weg', lade('convertlyze.com', {}).fenster.cvzKasse.aktiv() === false);
  check('www.convertlyze.com bleibt beim bisherigen Weg', lade('www.convertlyze.com', {}).fenster.cvzKasse.aktiv() === false);

  var t = lade('convertlyze-2.webflow.io', { ok: true, body: { url: 'https://pay.example.invalid/x' } });
  check('Testseite nutzt den neuen Weg', t.fenster.cvzKasse.aktiv() === true);
  await t.fenster.cvzKasse.paketKaufen('prc_test');
  check('Paket und Token gehen an billing-redirect',
    /\/functions\/v1\/billing-redirect$/.test(t.gesendet[0].url) &&
    t.gesendet[0].body.paket === 'prc_test' && t.gesendet[0].body.memberstack_token === 'test-token');
  check('Weiterleitung zum Checkout', t.fenster.location.href === 'https://pay.example.invalid/x');

  var k = lade('convertlyze-2.webflow.io', { ok: true, body: { url: 'https://pay.example.invalid/y' } });
  k.fenster.cvzKlick = { angaben: function () { return { einwilligung: 'ja', klick: { id: 'test123' } }; } };
  await k.fenster.cvzKasse.paketKaufen('prc_test');
  check('Einwilligung und Klick-ID gehen beim Kauf mit',
    k.gesendet[0].body.einwilligung === 'ja' && k.gesendet[0].body.klick.id === 'test123');

  var f = lade('convertlyze-2.webflow.io', { ok: false, body: { error: 'x' } });
  var fehler = false;
  await f.fenster.cvzKasse.paketKaufen('prc_test').catch(function () { fehler = true; });
  check('Fehler wird gemeldet und nicht weitergeleitet', fehler && f.fenster.location.href === '');

  var preise = fs.readFileSync(path.join(__dirname, '..', 'pricing-script.js'), 'utf8');
  var neu = preise.indexOf('window.cvzKasse.paketKaufen(priceId)');
  check('Preisseite ruft den neuen Weg vor der Konto-Abfrage auf',
    neu !== -1 && neu < preise.indexOf('var currentPriceId = await fetchCurrentPriceId();'));

  if (failed > 0) { console.log('\n' + failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
})();
