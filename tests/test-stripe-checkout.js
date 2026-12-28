// SPEC-091 AK-1: Einzelpakete starten den Stripe-Checkout, auf der Testseite und auf convertlyze.com.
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
  var alteAufrufe = [];
  fenster.$memberstackDom.purchasePlansWithCheckout = function (a) { alteAufrufe.push(a); return Promise.resolve(); };
  fenster.setInterval = function () {};
  fenster.setTimeout = function (fn) { fn(); };
  var fetch = function (url, init) {
    gesendet.push({ url: url, body: JSON.parse(init.body) });
    var a = Array.isArray(antwort) ? antwort[Math.min(gesendet.length, antwort.length) - 1] : antwort;
    return Promise.resolve({ ok: a.ok, status: a.status, json: function () { return Promise.resolve(a.body); } });
  };
  vm.runInNewContext(fs.readFileSync(path.join(__dirname, '..', 'checkout', 'stripe-checkout.js'), 'utf8'),
    { window: fenster, fetch: fetch, Promise: Promise, JSON: JSON, Error: Error, String: String });
  return { fenster: fenster, gesendet: gesendet, alteAufrufe: alteAufrufe };
}

(async function () {
  check('convertlyze.com nutzt den neuen Weg', lade('convertlyze.com', {}).fenster.cvzKasse.aktiv() === true);
  check('www.convertlyze.com nutzt den neuen Weg', lade('www.convertlyze.com', {}).fenster.cvzKasse.aktiv() === true);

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

  // Abos: auf der Testseite neu, auf convertlyze.com bis zur Freigabe wie bisher.
  var ABO = 'prc_pro-yearly-l4c0gnw';
  var live = lade('convertlyze.com', {}).fenster.cvzKasse;
  check('Abo auf convertlyze.com noch ueber den bisherigen Weg', live.aktivFuer(ABO) === false);
  check('Paket auf convertlyze.com ueber den neuen Weg', live.aktivFuer('prc_pay-per-use-14750y0n') === true);

  var a = lade('convertlyze-2.webflow.io', { ok: true, body: { url: 'https://pay.example.invalid/abo' } });
  check('Abo auf der Testseite neu', a.fenster.cvzKasse.aktivFuer(ABO) === true);
  await a.fenster.cvzKasse.kaufen(ABO);
  check('Abo wird mit Plan und Abrechnung gesendet',
    a.gesendet[0].body.plan === 'pro' && a.gesendet[0].body.billing === 'annual' && !a.gesendet[0].body.paket);
  check('Weiterleitung beim Abo', a.fenster.location.href === 'https://pay.example.invalid/abo');

  var p = lade('convertlyze-2.webflow.io', { ok: true, body: { url: 'https://pay.example.invalid/p' } });
  await p.fenster.cvzKasse.kaufen('prc_pay-per-use-14750y0n');
  check('Einzelpaket ueber kaufen() bleibt ein Paket', p.gesendet[0].body.paket === 'prc_pay-per-use-14750y0n');

  var m = lade('convertlyze-2.webflow.io', { ok: true, body: { team_role: 'member' } });
  var hinweis = '';
  await m.fenster.cvzKasse.kaufen(ABO).catch(function (e) { hinweis = m.fenster.cvzKasse.fehlerText(e); });
  check('Team-Mitglied bekommt eine verstaendliche Meldung', /Team/.test(hinweis) && m.fenster.location.href === '');

  var u = lade('convertlyze-2.webflow.io', { ok: true, body: { url: 'https://pay.example.invalid/u' } });
  await u.fenster.$memberstackDom.purchasePlansWithCheckout({ priceId: ABO });
  check('Alter Kauf-Aufruf laeuft auf der Testseite ueber Stripe', u.gesendet.length === 1 && u.alteAufrufe.length === 0);

  var l = lade('convertlyze.com', { ok: true, body: { url: 'https://pay.example.invalid/l' } });
  await l.fenster.$memberstackDom.purchasePlansWithCheckout({ priceId: ABO });
  check('Alter Abo-Aufruf bleibt auf convertlyze.com bei Memberstack', l.gesendet.length === 0 && l.alteAufrufe.length === 1);

  var fehlt = { ok: false, status: 404, body: { error: 'Konto nicht gefunden' } };
  var n = lade('convertlyze-2.webflow.io', [fehlt, fehlt, { ok: true, status: 200, body: { url: 'https://pay.example.invalid/n' } }]);
  await n.fenster.cvzKasse.kaufen(ABO);
  check('Neues Konto noch nicht angelegt: Kasse versucht es erneut',
    n.gesendet.length === 3 && n.fenster.location.href === 'https://pay.example.invalid/n');

  var nie = lade('convertlyze-2.webflow.io', fehlt);
  var gescheitert = false;
  await nie.fenster.cvzKasse.kaufen(ABO).catch(function () { gescheitert = true; });
  check('Bleibt das Konto weg, endet der Versuch mit einem Fehler', gescheitert && nie.gesendet.length === 8);

  ['pricing-script.js', 'preise-member.js', 'danke-script.js', 'dashboard.js'].forEach(function (datei) {
    var code = fs.readFileSync(path.join(__dirname, '..', datei), 'utf8');
    check(datei + ' fragt die neue Kasse', code.indexOf('window.cvzKasse.aktivFuer(') !== -1 &&
      code.indexOf('window.cvzKasse.kaufen(') !== -1);
  });

  if (failed > 0) { console.log('\n' + failed + ' Prüfung(en) fehlgeschlagen.'); process.exit(1); }
})();
