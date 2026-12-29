// SPEC-096 AK-1, AK-2, AK-3, AK-5: Zwischenschicht, Anmeldung und Registrierung.
// Aufruf: node tests/test-cvz-auth.js  (braucht jsdom, zum Beispiel: npm i --no-save jsdom)
'use strict';
var fs = require('fs');
var path = require('path');
var JSDOM = require('jsdom').JSDOM;

var fehler = 0;
function check(name, ok, detail) {
  console.log((ok ? 'OK     ' : 'FEHLER ') + name + (ok ? '' : '  ' + (detail || '')));
  if (!ok) fehler++;
}
var warte = function (ms) { return new Promise(function (r) { setTimeout(r, ms || 30); }); };
var lies = function (datei) { return fs.readFileSync(path.join(__dirname, '..', 'auth', datei), 'utf8'); };

var LOGIN = '<div><div class="w-form"><form data-ms-form="passwordless-login">' +
  '<input data-ms-member="email" type="email">' +
  '<div data-ms-passwordless="step-2"><input data-ms-member="token" type="text"></div>' +
  '<input type="submit" value="Weiter"></form></div><div id="hinweis">Noch kein Konto? <a href="/register">Jetzt registrieren.</a></div></div>' +
  '<a data-ms-action="logout" href="#">Abmelden</a>';
var REGISTER = '<form data-ms-form="passwordless-signup">' +
  '<input data-ms-member="first-name"><input data-ms-member="last-name"><input data-ms-member="email" type="email">' +
  '<div data-ms-passwordless="step-2"><input data-ms-member="token"></div>' +
  '<input type="checkbox" data-ms-member="agb-accepted"><input type="checkbox" data-ms-member="double-opt-in">' +
  '<input type="submit" value="Account erstellen"></form>';

// Seite mit nachgebautem Anmeldedienst.
async function lade(opt) {
  var dom = new JSDOM('<!doctype html><html><head></head><body>' + (opt.html || '') + '</body></html>',
    { url: opt.url || 'https://convertlyze-2.webflow.io/login', runScripts: 'outside-only' });
  var w = dom.window;
  var u = { dom: dom, w: w, aufrufe: [], ziele: [], sitzung: opt.sitzung || null, hoerer: [] };
  var antworten = opt.antworten || {};
  w.fetch = function (url, init) {
    var name = String(url).split('/functions/v1/')[1];
    u.aufrufe.push({ name: name, body: init.body ? JSON.parse(init.body) : null, headers: init.headers });
    var a = antworten[name] || [500, {}];
    return Promise.resolve({ status: a[0], ok: a[0] < 300, json: function () { return Promise.resolve(a[1]); } });
  };
  var auth = {
    getSession: function () { return Promise.resolve({ data: { session: u.sitzung } }); },
    onAuthStateChange: function (cb) { u.hoerer.push(cb); return { data: {} }; },
    signInWithOtp: function (a) { u.aufrufe.push({ name: 'otp', body: a }); return Promise.resolve({ error: opt.otpFehler || null }); },
    verifyOtp: function (a) {
      u.aufrufe.push({ name: 'verify', body: a });
      if (a.token !== '123456') return Promise.resolve({ data: {}, error: { status: 403 } });
      u.sitzung = SITZUNG();
      u.hoerer.forEach(function (cb) { cb('SIGNED_IN', u.sitzung); });
      return Promise.resolve({ data: { session: u.sitzung }, error: null });
    },
    signOut: function (a) {
      u.aufrufe.push({ name: 'signOut', body: a });
      u.sitzung = null;
      u.hoerer.forEach(function (cb) { cb('SIGNED_OUT', null); });
      return Promise.resolve({ error: null });
    },
  };
  w.supabase = { createClient: function () { return { auth: auth }; } };
  w.cvzGeheZu = function (ziel) { u.ziele.push(ziel); };
  w.cvzErsetze = function (ziel) { u.ziele.push(ziel); };
  w.eval(lies('cvz-auth.js'));
  if (opt.html) w.eval(lies('anmeldung.js'));
  await warte();
  return u;
}
function SITZUNG() {
  return { access_token: 'token-abc', expires_at: Math.floor(Date.now() / 1000) + 3600, user: { id: 'auth-1', email: 'test@beispiel.de' } };
}
function setze(u, feld, wert) {
  var el = u.w.document.querySelector('[data-ms-member="' + feld + '"]');
  if (el.type === 'checkbox') el.checked = wert; else el.value = wert;
}
async function klick(u) { u.w.document.querySelector('[type="submit"]').click(); await warte(); }
var text = function (u) { return u.w.document.body.textContent; };
var namen = function (u) { return u.aufrufe.map(function (a) { return a.name; }).join(','); };
var schritt2 = function (u) { return u.w.document.querySelector('[data-ms-passwordless="step-2"]').style.display; };

(async function () {
  var live = await lade({ url: 'https://www.convertlyze.com/login', html: LOGIN });
  check('Live: Zwischenschicht ist aktiv', !!live.w.$memberstackDom && !!live.w.cvzAuth);
  check('Live: zweiter Schritt ist vor dem Absenden verborgen', schritt2(live) === 'none');

  var aus = await lade({});
  var m = await aus.w.$memberstackDom.getCurrentMember();
  check('Ohne Sitzung kein Mitglied', m.data === null);
  check('Ohne Sitzung kein Token', !(await aus.w.$memberstackDom.getMemberCookie()));

  var NAV = '<nav id="g" data-ms-content="!members">Login</nav><nav id="m" data-ms-content="members">Logout</nav>';
  var sichtbar = function (s, id) { return s.w.getComputedStyle(s.w.document.getElementById(id)).display !== 'none'; };
  var gast = await lade({ html: NAV });
  check('Gast sieht nur die Gast-Navigation', sichtbar(gast, 'g') && !sichtbar(gast, 'm'));
  var drin = await lade({ html: NAV, sitzung: SITZUNG(), antworten: { 'auth-session': [200, { verbunden: true, kennung: 'mem_test' }] } });
  check('Mitglied sieht nur die Member-Navigation', !sichtbar(drin, 'g') && sichtbar(drin, 'm'));
  await drin.w.cvzAuth.abmelden(); await warte();
  check('Nach dem Abmelden wieder die Gast-Navigation', sichtbar(drin, 'g') && !sichtbar(drin, 'm'));

  var an = await lade({ sitzung: SITZUNG(), antworten: { 'auth-session': [200, { verbunden: true, kennung: 'mem_test' }] } });
  var ms = an.w.$memberstackDom;
  var beide = await Promise.all([ms.getCurrentMember(), ms.getCurrentMember()]);
  check('Mitglied trägt die bisherige Kennung (AK-1)', beide[0].data && beide[0].data.id === 'mem_test' && beide[0].data.auth.email === 'test@beispiel.de');
  check('Die Kennung wird nur einmal geholt', namen(an) === 'auth-session', namen(an));
  check('Token steht ohne Warten bereit', ms.getMemberCookie() === 'token-abc');
  an.w.$memberstackDom = { fremd: true };
  check('Memberstack kann die Zwischenschicht nicht überschreiben', an.w.$memberstackDom === ms);

  var u = await lade({ html: LOGIN, antworten: { 'auth-code': [200, { bekannt: false }] } });
  check('Code-Feld ist zuerst versteckt', schritt2(u) === 'none');
  setze(u, 'email', 'neu@beispiel.de'); await klick(u);
  check('Unbekannte Adresse: kein Code (AK-2)', namen(u) === 'auth-code', namen(u));
  check('Fester Registrierungshinweis ist dann ausgeblendet', u.w.document.getElementById('hinweis').style.display === 'none');
  var link = u.w.document.querySelector('[data-cvz-meldung] a');
  check('Unbekannte Adresse: Link zur Registrierung (AK-2)', link && link.getAttribute('href').indexOf('/register?email=neu%40beispiel.de') === 0);

  u = await lade({ html: LOGIN, antworten: { 'auth-code': [200, { bekannt: true }], 'auth-session': [200, { verbunden: true, kennung: 'mem_test' }] } });
  setze(u, 'email', ' Test@Beispiel.de '); await klick(u);
  check('Bekannte Adresse: Code wird angefordert', namen(u) === 'auth-code,otp' && u.aufrufe[1].body.options.shouldCreateUser === false, namen(u));
  var box = u.w.document.querySelector('[data-cvz-meldung]');
  check('Meldung steht über dem Absende-Knopf', box.nextElementSibling === u.w.document.querySelector('[type="submit"]'));
  check('Code-Feld erscheint', schritt2(u) === '');
  setze(u, 'token', '000000'); await klick(u);
  check('Falscher Code: keine Anmeldung (AK-3)', u.ziele.length === 0 && /falsch oder abgelaufen/.test(text(u)));
  var neu = u.w.document.querySelector('[data-cvz-meldung] button');
  check('Falscher Code: neuer Code wird angeboten (AK-3)', !!neu);
  neu.click(); await warte();
  check('Neuer Code wird verschickt', u.aufrufe.filter(function (a) { return a.name === 'otp'; }).length === 2);
  setze(u, 'token', '123456'); await klick(u);
  check('Richtiger Code: weiter zum Dashboard', u.ziele[0] === '/member/dashboard', u.ziele.join());

  u = await lade({ url: 'https://convertlyze-2.webflow.io/register?plan=pro&billing=annual', html: REGISTER,
    antworten: { 'auth-code': [200, { bekannt: false }], 'auth-register': [200, { neu: true, team: false }], 'auth-session': [200, { verbunden: true, kennung: 'sb_auth-1' }] } });
  setze(u, 'first-name', 'Erika'); setze(u, 'last-name', 'Muster'); setze(u, 'email', 'erika@beispiel.de');
  await klick(u);
  check('Ohne AGB wird nichts verschickt', u.aufrufe.length === 0 && /AGB/.test(text(u)));
  setze(u, 'agb-accepted', true); await klick(u);
  check('Registrierung fordert Code an', namen(u) === 'auth-code,otp' && u.aufrufe[0].body.registrierung === true, namen(u));
  setze(u, 'token', '123456'); await klick(u);
  var reg = u.aufrufe.filter(function (a) { return a.name === 'auth-register'; })[0];
  check('Konto wird mit AGB und Name angelegt (AK-4)', reg && reg.body.agb === true && reg.body.vorname === 'Erika' && reg.body.newsletter === false);
  check('Kein auth-session vor dem Anlegen', namen(u).indexOf('auth-session') === -1 || namen(u).indexOf('auth-session') > namen(u).indexOf('auth-register'), namen(u));
  check('Gewählter Plan bleibt für den Checkout gemerkt (AK-5)', /cvz_plan=pro/.test(u.w.document.cookie) && /cvz_billing=annual/.test(u.w.document.cookie));
  check('Weiter zur Willkommensseite', u.ziele[0] === '/member/willkommen', u.ziele.join());
  check('sign_up geht an den Tag Manager', (u.w.dataLayer || []).some(function (e) { return e.event === 'sign_up' && e.plan === 'pro'; }));

  u = await lade({ sitzung: SITZUNG(), html: LOGIN });
  u.w.document.querySelector('[data-ms-action="logout"]').click(); await warte();
  check('Abmelden nur auf diesem Gerät', u.aufrufe.some(function (a) { return a.name === 'signOut' && a.body.scope === 'local'; }));
  check('Nach dem Abmelden zur Startseite', u.ziele[0] === '/');

  // AK-12: jede Seite der Soll-Liste
  var ADR = 'https://convertlyze-2.webflow.io';
  var verdeckt = function (s) { return s.w.getComputedStyle(s.w.document.body).visibility === 'hidden'; };
  var ZU = ['/member/dashboard', '/analyse/formular', '/analyse/in-arbeit', '/analyse/optimization-agent', '/analyse/resultat',
    '/member/einstellungen', '/member/danke?checkout=success', '/member/customer-journey-tracker', '/member/content-strategie',
    '/member/aufbau', '/member/seitenplaner', '/member/willkommen'];
  var OFFEN = ['/', '/login', '/register', '/preise', '/einladung', '/invite', '/analyse-beispiel', '/mitglieder', '/loesungen/analyse'];
  var falsch = [];
  for (var i = 0; i < ZU.length; i++) {
    var zu = await lade({ url: ADR + ZU[i] });
    if (zu.ziele[0] !== '/login' || !verdeckt(zu)) falsch.push('Gast ' + ZU[i]);
    var rein = await lade({ url: ADR + ZU[i], sitzung: SITZUNG(), antworten: { 'auth-session': [200, { kennung: 'mem_test' }] } });
    if (rein.ziele.length || verdeckt(rein)) falsch.push('Mitglied ' + ZU[i]);
  }
  for (var j = 0; j < OFFEN.length; j++) {
    var offen = await lade({ url: ADR + OFFEN[j] });
    if (offen.ziele.length || verdeckt(offen)) falsch.push('Offen ' + OFFEN[j]);
  }
  check('Jede Seite der Soll-Liste verhält sich richtig (AK-12)', !falsch.length, falsch.join(', '));

  var konto = await lade({ url: ADR + '/member/dashboard', sitzung: SITZUNG(), antworten: { 'auth-session': [500, {}] } });
  check('Ausfall beim Konto wirft Angemeldete nicht hinaus', !konto.ziele.length && !verdeckt(konto));
  var login = await lade({ url: ADR + '/login', sitzung: SITZUNG(), antworten: { 'auth-session': [200, { kennung: 'mem_test' }] } });
  check('Angemeldete gehen von der Anmeldeseite ins Dashboard', login.ziele[0] === '/member/dashboard', login.ziele.join());
  var mitEinladung = await lade({ url: ADR + '/login?invite=abc', sitzung: SITZUNG(), antworten: { 'auth-session': [200, { kennung: 'mem_test' }] } });
  check('Mit Einladung bleibt die Anmeldeseite stehen', !mitEinladung.ziele.length);
  var anderer = await lade({ url: ADR + '/member/dashboard', sitzung: SITZUNG(), antworten: { 'auth-session': [200, { kennung: 'mem_test' }] } });
  anderer.sitzung = null;
  anderer.hoerer.forEach(function (cb) { cb('SIGNED_OUT', null); });
  check('Abmelden in einem anderen Tab sperrt die Seite (AK-12)', anderer.ziele[0] === '/login' && verdeckt(anderer));

  var rueck = await lade({ url: ADR + '/login', html: LOGIN, antworten: { 'auth-code': [200, { bekannt: true }] } });
  var k = rueck.w.document.querySelector('[type="submit"]');
  k.dispatchEvent(new rueck.w.Event('mouseenter'));
  check('Knopf zeigt Zeiger und Hervorhebung beim Darüberfahren', k.style.cursor === 'pointer' && k.style.filter !== '');
  k.dispatchEvent(new rueck.w.Event('mouseleave'));
  check('Hervorhebung verschwindet wieder', k.style.filter === '');
  setze(rueck, 'email', 'test@beispiel.de');
  k.click();
  check('Während des Wartens: Text und Wartezeiger', k.value === 'Bitte warten ...' && k.style.cursor === 'progress' && k.disabled, k.value);
  await warte();
  check('Danach wieder bedienbar mit neuem Text', k.value === 'Anmelden' && k.style.cursor === 'pointer' && !k.disabled, k.value);

  var KONTO = { 'auth-session': [200, { kennung: 'mem_test' }] };
  var gemerktesZiel = await lade({ url: ADR + '/member/content-strategie?id=7' });
  check('Zielseite wird für Gäste gemerkt', gemerktesZiel.w.sessionStorage.getItem('cvz_ziel') === '/member/content-strategie?id=7');
  async function anmeldenMitZiel(ziel) {
    var s = await lade({ url: ADR + '/login', html: LOGIN, antworten: { 'auth-code': [200, { bekannt: true }], 'auth-session': KONTO['auth-session'] } });
    s.w.sessionStorage.setItem('cvz_ziel', ziel);
    setze(s, 'email', 'test@beispiel.de'); await klick(s);
    setze(s, 'token', '123456'); await klick(s);
    return s;
  }
  var z = await anmeldenMitZiel('/member/content-strategie?id=7');
  check('Nach der Anmeldung weiter zur Zielseite', z.ziele[0] === '/member/content-strategie?id=7', z.ziele.join());
  check('Das Ziel gilt nur einmal', z.w.sessionStorage.getItem('cvz_ziel') === null);
  var fremd = await anmeldenMitZiel('https://example.com/member/x');
  check('Fremde Ziele werden nicht angesteuert', fremd.ziele[0] === '/member/dashboard', fremd.ziele.join());

  console.log(fehler ? fehler + ' FEHLER' : 'Alles OK');
  process.exit(fehler ? 1 : 0);
})();
