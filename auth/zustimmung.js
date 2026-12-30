/**
 * zustimmung.js
 *
 * Zweck: Seite, auf der man einer KI-App erlaubt, das eigene Convertlyze-Konto zu lesen.
 * Einbindung: Webflow-Seite /member/app-verbinden, Feld vor </body>:
 *   <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@HASH/auth/zustimmung.js"></script>
 * Benötigt: cvz-auth.js (Site Settings, Head). Es schützt die Seite und bringt nach der Anmeldung hierher zurück.
 * Benötigte Webflow-Elemente: <div id="cvz-zustimmung"></div>. Fehlt es, wird es angelegt.
 */
(function () {
  'use strict';
  if (window._cvlyZustimmungInit) return;
  window._cvlyZustimmungInit = true;

  // Nur an diese Adressen wird zurückgeleitet, Zeichen für Zeichen gleich.
  var ERLAUBTE_ZIELE = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback'];
  // Programme wie Claude Code nehmen die Antwort auf dem eigenen Rechner entgegen, mit wechselndem Port.
  var LOKALE_RECHNER = ['localhost', '127.0.0.1'];
  var LOKALER_PFAD = '/callback';
  // Unter diesem Namen plus Kennung der App liegt der eigene Name der Verbindung am Konto (auch in settings/verbundene-apps.js).
  var NAME_SCHLUESSEL = 'cvz_app_';
  var NAME_LAENGE = 40;
  var NAME_WARTE_MS = 3000;
  var GERADE_ANGEMELDET_MS = 3 * 60 * 1000;
  var EINSTELLUNGEN = '/member/einstellungen';
  var DATENSCHUTZ = '/unternehmen/datenschutz';
  var DUNKELBLAU = '#0d1117';
  var TEAL = '#4fd1c5';
  var SCHRIFT = '#e8edf5';

  var dokument = window.document;
  var test = window.cvzZustimmungTest || {};
  var anfrage = new URLSearchParams(window.location.search).get('authorization_id');
  var box;
  var auth;
  var oauth;
  var gezeigtesZiel = null;

  function gehe(ziel) { (test.gehe || function (z) { window.location.assign(z); })(ziel); }
  function neuLaden() { (test.neuLaden || function () { window.location.reload(); })(); }

  // ── Anzeige ──────────────────────────────────────────────────────────────────
  function el(tag, text, stil) {
    var e = dokument.createElement(tag);
    if (text) e.textContent = text;
    if (stil) e.style.cssText = stil;
    return e;
  }
  function absatz(text) { return el('p', text, 'margin:0 0 12px;line-height:1.6;overflow-wrap:anywhere;'); }
  function link(text, ziel) {
    var a = el('a', text, 'color:' + TEAL + ';text-decoration:underline;');
    a.href = ziel;
    a.target = '_blank';
    a.rel = 'noopener';
    return a;
  }
  function liste(paare) {
    var dl = el('dl', '', 'margin:0 0 16px;padding:16px;border:1px solid ' + TEAL + ';');
    paare.forEach(function (p) {
      dl.appendChild(el('dt', p[0], 'font-size:14px;opacity:.8;'));
      dl.appendChild(el('dd', p[1], 'margin:0 0 10px;font-weight:600;overflow-wrap:anywhere;'));
    });
    return dl;
  }
  function zeige(titel, inhalt, knoepfe) {
    box.textContent = '';
    var h = el('h1', titel, 'margin:0 0 16px;font-size:24px;line-height:1.3;color:inherit;');
    // Der Fokus springt mit, damit Vorlesehilfen den neuen Schritt ankündigen.
    h.tabIndex = -1;
    h.style.outline = 'none';
    box.appendChild(h);
    inhalt.forEach(function (i) { box.appendChild(typeof i === 'string' ? absatz(i) : i); });
    if (knoepfe && knoepfe.length) {
      var reihe = el('div', '', 'display:flex;flex-wrap:wrap;gap:12px;margin-top:20px;');
      knoepfe.forEach(function (k) {
        var b = el('button', k.text, 'font:inherit;font-weight:600;padding:12px 22px;cursor:pointer;border:1px solid ' + TEAL + ';' +
          (k.haupt ? 'background:' + TEAL + ';color:' + DUNKELBLAU + ';' : 'background:transparent;color:inherit;'));
        b.type = 'button';
        b.addEventListener('click', function () {
          Array.prototype.forEach.call(reihe.querySelectorAll('button'), function (x) { x.disabled = true; });
          Promise.resolve().then(k.tun).catch(stoerung);
        });
        reihe.appendChild(b);
      });
      box.appendChild(reihe);
    }
    h.focus();
  }

  function nichtMoeglich() {
    zeige('Verbindung nicht möglich', ['Diese App ist für Convertlyze nicht freigegeben. Zurzeit kannst du Claude verbinden.']);
  }
  function abgelaufen() {
    zeige('Die Anfrage ist abgelaufen', ['Eine Anfrage gilt nur wenige Minuten und nur für ein Konto. Starte die Verbindung in Claude noch einmal.']);
  }
  function stoerung(e) {
    window.console.error('[CVZ] Zustimmung:', e);
    zeige('Das hat nicht geklappt', ['Bitte versuche es in einem Moment erneut. Klappt es dann nicht, starte die Verbindung in Claude noch einmal.'],
      [{ text: 'Erneut versuchen', haupt: true, tun: neuLaden }]);
  }

  // ── Ablauf ───────────────────────────────────────────────────────────────────
  function istLokal(adresse) {
    var u = new URL(adresse);
    return u.protocol === 'http:' && LOKALE_RECHNER.indexOf(u.hostname) !== -1 && Boolean(u.port) && u.pathname === LOKALER_PFAD;
  }
  function ohneAngaben(adresse) { var u = new URL(adresse); return u.origin + u.pathname; }
  function zielErlaubt(adresse) {
    try {
      var u = new URL(adresse);
      return !u.username && !u.password && (ERLAUBTE_ZIELE.indexOf(ohneAngaben(adresse)) !== -1 || istLokal(adresse));
    } catch (e) { return false; }
  }
  function weiterleiten(ziel) {
    // Die Rückleitung muss zu dem Ziel gehören, das auf der Seite stand.
    if (!zielErlaubt(ziel) || (gezeigtesZiel && ohneAngaben(ziel) !== gezeigtesZiel)) return nichtMoeglich();
    gehe(ziel);
  }
  function pruefe(antwort) {
    if (!antwort.error) return antwort.data;
    var status = antwort.error.status;
    if (status >= 400 && status < 500 && status !== 429) { abgelaufen(); return null; }
    throw antwort.error;
  }

  // Die Anfrage gehört ab dem Laden fest zum angemeldeten Konto. Deshalb kommt die Frage nach dem Konto davor.
  function frageKonto(email) {
    zeige('Mit welchem Konto möchtest du dich verbinden?', [
      liste([['Angemeldet bei Convertlyze als', email]]),
    ], [
      { text: 'Weiter mit diesem Konto', haupt: true, tun: ladeAnfrage },
      // Ohne Anmeldung führt cvz-auth.js zur Anmeldeseite und danach zu genau dieser Adresse zurück.
      { text: 'Anderes Konto verwenden', tun: function () { return window.cvzAuth.abmelden().then(neuLaden); } },
    ]);
  }

  async function ladeAnfrage() {
    zeige('Einen Moment', ['Die Anfrage wird geladen.']);
    var d = pruefe(await oauth.getAuthorizationDetails(anfrage));
    if (!d) return;
    // Hat dieses Konto der App schon zugestimmt, geht es ohne neue Frage zurück.
    if (d.redirect_url) return weiterleiten(d.redirect_url);
    if (!zielErlaubt(d.redirect_uri)) return nichtMoeglich();
    zeigeFrage(d);
  }

  function zeigeFrage(d) {
    var app = (d.client && d.client.name) || 'Unbekannte App';
    var lokal = istLokal(d.redirect_uri);
    gezeigtesZiel = ohneAngaben(d.redirect_uri);
    var hinweis = absatz('Die gelesenen Inhalte gehen an den Anbieter ' + (lokal ? 'dieser App. ' : 'von Claude. '));
    hinweis.appendChild(link('Datenschutz', DATENSCHUTZ));
    var trennen = absatz('Du kannst die Verbindung jederzeit trennen: ');
    trennen.appendChild(link('Einstellungen, Verbundene Apps', EINSTELLUNGEN));
    var name = namensfeld();
    zeige(app + ' möchte auf dein Convertlyze-Konto zugreifen', [
      liste([
        ['App', app],
        ['Zurück an', lokal ? 'Programm auf diesem Rechner (' + new URL(d.redirect_uri).host + ')' : new URL(d.redirect_uri).hostname],
        ['Convertlyze-Konto', (d.user && d.user.email) || 'unbekannt'],
      ]),
      'Die App kann lesen: deinen Plan, dein Kontingent und die Analysen deines Teams. Sie kann nichts starten, ändern oder löschen.',
      lokal
        ? 'Die Anfrage kommt von einem Programm auf diesem Rechner, zum Beispiel Claude Code. Den Namen gibt das Programm selbst an, wir können ihn nicht prüfen. Erlaube den Zugriff nur, wenn du die Verbindung gerade selbst gestartet hast.'
        : 'Verbunden wird das Claude-Konto, das gerade in diesem Browser angemeldet ist.',
      hinweis,
      trennen,
      name.zeile,
    ], [
      { text: 'Erlauben', haupt: true, tun: function () { return entscheide('approveAuthorization', d.client && d.client.id, name.feld.value.trim()); } },
      { text: 'Ablehnen', tun: function () { return entscheide('denyAuthorization'); } },
    ]);
  }

  function namensfeld() {
    var zeile = el('div', '', 'margin:16px 0 0;');
    var beschriftung = el('label', 'Name für diese Verbindung (freiwillig)', 'display:block;margin:0 0 6px;font-weight:600;');
    beschriftung.htmlFor = 'cvz-verbindung-name';
    var feld = el('input', '', 'font:inherit;width:100%;box-sizing:border-box;padding:10px 12px;background:transparent;color:inherit;border:1px solid ' + TEAL + ';');
    feld.id = 'cvz-verbindung-name';
    feld.type = 'text';
    feld.maxLength = NAME_LAENGE;
    feld.autocomplete = 'off';
    feld.setAttribute('aria-describedby', 'cvz-verbindung-hilfe');
    var hilfe = el('p', 'Zum Beispiel „Claude Arbeit“. Hilft dir, wenn du mehrere Claude-Konten verbindest.', 'margin:6px 0 0;font-size:14px;opacity:.8;');
    hilfe.id = 'cvz-verbindung-hilfe';
    [beschriftung, feld, hilfe].forEach(function (e) { zeile.appendChild(e); });
    return { zeile: zeile, feld: feld };
  }

  // Der Name ist eine Beigabe. Klappt das Speichern nicht oder dauert es zu lange, geht es ohne ihn weiter.
  async function speichereName(appId, name) {
    var daten = {};
    daten[NAME_SCHLUESSEL + appId] = name;
    try {
      var antwort = await Promise.race([
        auth.updateUser({ data: daten }),
        new Promise(function (r) { window.setTimeout(function () { r({ error: 'Zeit abgelaufen' }); }, test.nameWarteMs || NAME_WARTE_MS); }),
      ]);
      if (antwort.error) throw antwort.error;
    } catch (e) { window.console.warn('[CVZ] Name der Verbindung nicht gespeichert:', e); }
  }

  async function entscheide(wie, appId, name) {
    var d = pruefe(await oauth[wie](anfrage, { skipBrowserRedirect: true }));
    if (!d) return;
    if (appId && name) await speichereName(appId, name);
    weiterleiten(d.redirect_url);
  }

  async function start() {
    box = dokument.getElementById('cvz-zustimmung') || dokument.body.appendChild(el('div'));
    box.id = 'cvz-zustimmung';
    box.style.cssText = 'max-width:560px;margin:64px auto;padding:32px 24px;box-sizing:border-box;width:calc(100% - 32px);background:' +
      DUNKELBLAU + ';color:' + SCHRIFT + ';border:1px solid ' + TEAL + ';';
    // Die Zustimmung gibt es nur im eigenen Fenster, nicht eingebettet in eine andere Seite.
    if (test.imRahmen || window.top !== window.self) {
      return zeige('Bitte öffne die Seite direkt', ['Starte die Verbindung in Claude noch einmal.']);
    }
    if (!anfrage) {
      return zeige('Convertlyze mit Claude verbinden', ['Starte die Verbindung in Claude. Du kommst dann automatisch hierher.']);
    }
    zeige('Einen Moment', ['Die Seite wird geladen.']);
    try {
      if (!window.cvzAuth) throw new Error('cvz-auth.js fehlt');
      var client = await window.cvzAuth.client();
      auth = client.auth;
      oauth = auth.oauth;
      var sitzung = (await client.auth.getSession()).data.session;
      if (!sitzung) return; // cvz-auth.js führt zur Anmeldung
      var seit = Date.now() - new Date(sitzung.user.last_sign_in_at).getTime();
      if (seit < GERADE_ANGEMELDET_MS) return await ladeAnfrage();
      frageKonto(sitzung.user.email);
    } catch (e) { stoerung(e); }
  }

  if (dokument.readyState === 'loading') dokument.addEventListener('DOMContentLoaded', start);
  else start();
})();
