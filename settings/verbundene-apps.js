/**
 * verbundene-apps.js
 *
 * Zweck: Zeigt in den Einstellungen, welche KI-Apps mit dem Konto verbunden sind, benennt und trennt sie.
 * Einbindung: Webflow-Seite /member/einstellungen, Feld vor </body>:
 *   <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@HASH/settings/verbundene-apps.js"></script>
 * Benötigt: cvz-auth.js (Site Settings, Head).
 * Benötigte Webflow-Elemente: <div id="cvz-verbundene-apps"></div>. Fehlt es, erscheint der Bereich unter der
 * Plan-Karte (#cvly-settings). Gibt es beides nicht, macht das Skript nichts.
 */
(function () {
  'use strict';
  if (window._cvlyVerbundeneAppsInit) return;
  window._cvlyVerbundeneAppsInit = true;

  // umgebung.js setzt cvlyUmgebung. Die Testseite fragt nie die Produktion.
  var API = window.cvlyUmgebung === 'staging' ? 'https://app-staging.convertlyze.com' : 'https://app.convertlyze.com';
  // So lange bewahrt der Server die Aufrufe auf, und so viele Apps beantwortet er auf einmal.
  var PROTOKOLL_TAGE = 90;
  var HOECHSTENS = 50;

  // Dieselben Farben wie die Plan-Karte (.cvly-card) auf der Einstellungsseite.
  var DUNKELBLAU = '#0B1F22';
  var TEAL = '#A9C9C4';
  var KARTE = '#17343A';
  var RAND = '#35565C';
  var KNOPF = '#35565C';
  var SCHRIFT = '#EDF3F1';

  // Eigene Namen der Verbindungen liegen am Konto, je Verbindung ein Eintrag.
  var NAME_SCHLUESSEL = 'cvz_app_';
  var NAME_LAENGE = 40;

  var dokument = window.document;
  var box = null;
  var auth = null;
  var oauth = null;
  var namen = {};
  var nutzung = null; // Kennung der App: Zeitpunkt oder null. Ohne Auskunft bleibt es leer.
  var nutzungsFelder = [];

  function el(tag, text, stil) {
    var e = dokument.createElement(tag);
    if (text) e.textContent = text;
    if (stil) e.style.cssText = stil;
    return e;
  }
  function knopf(text, haupt, tun) {
    var b = el('button', text, 'font:inherit;font-weight:600;padding:8px 16px;cursor:pointer;border:1px solid ' + (haupt ? TEAL : RAND) + ';' +
      (haupt ? 'border-color:var(--cvz-cta,#FF8A5C);background:var(--cvz-cta,#FF8A5C);color:' + DUNKELBLAU + ';' : 'background:' + KNOPF + ';color:inherit;'));
    b.type = 'button';
    b.addEventListener('click', tun);
    return b;
  }
  function zeitpunkt(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return 'unbekannt';
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ', ' +
      d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }

  function nutzungstext(app) {
    if (!nutzung || !(app.client.id in nutzung)) return '';
    var zuletzt = nutzung[app.client.id];
    if (zuletzt) {
      var text = zeitpunkt(zuletzt);
      return 'Zuletzt genutzt: ' + (new Date(zuletzt).toDateString() === new Date().toDateString() ? 'heute, ' + text.split(', ')[1] : text);
    }
    var alter = Date.now() - new Date(app.granted_at).getTime();
    return alter > PROTOKOLL_TAGE * 86400000 ? 'Seit über ' + PROTOKOLL_TAGE + ' Tagen nicht genutzt' : 'Noch nicht genutzt';
  }
  function zeigeNutzung() {
    nutzungsFelder.forEach(function (f) { f.feld.textContent = nutzungstext(f.app); });
  }

  function zeichne(apps, meldung) {
    nutzungsFelder = [];
    if (!box) {
      box = dokument.getElementById('cvz-verbundene-apps') || el('section');
      box.id = 'cvz-verbundene-apps';
      box.style.cssText = 'margin:16px 0;padding:24px;box-sizing:border-box;text-align:left;background:' + KARTE + ';color:' + SCHRIFT + ';border:1px solid ' + RAND + ';';
      if (!box.parentNode) dokument.getElementById('cvly-settings').insertAdjacentElement('afterend', box);
    }
    box.textContent = '';
    box.appendChild(el('h2', 'Verbundene Apps', 'margin:0 0 8px;font-family:inherit;font-size:16px;font-weight:700;line-height:1.4;text-align:left;color:inherit;'));
    var status = el('p', meldung || '', 'margin:0 0 12px;');
    status.setAttribute('role', 'status');
    status.tabIndex = -1;
    status.style.outline = 'none';
    box.appendChild(status);
    if (!apps) return status;
    if (!apps.length) {
      box.appendChild(el('p', 'Zurzeit ist keine App verbunden.', 'margin:0;'));
      return status;
    }
    box.appendChild(el('p', 'Diese Apps können deinen Plan und die Ergebnisse deines Teams lesen und nach deiner Bestätigung Analysen starten.', 'margin:0 0 12px;'));
    var ul = el('ul', '', 'list-style:none;margin:0;padding:0;');
    apps.slice().sort(function (a, b) { return new Date(b.granted_at) - new Date(a.granted_at); }).forEach(function (a) { ul.appendChild(zeile(a, apps)); });
    box.appendChild(ul);
    return status;
  }

  function zeile(app, apps) {
    var appName = (app.client && app.client.name) || 'Unbekannte App';
    var eigener = namen[NAME_SCHLUESSEL + app.client.id];
    var name = eigener || appName;
    var wann = zeitpunkt(app.granted_at);
    var li = el('li', '', 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid ' + RAND + ';');
    var text = el('div', '', 'min-width:0;overflow-wrap:anywhere;');
    text.appendChild(el('strong', name, 'display:block;'));
    text.appendChild(el('span', (eigener ? 'App: ' + appName + ', verbunden am ' : 'Verbunden am ') + wann));
    var genutzt = el('span', nutzungstext(app), 'display:block;');
    nutzungsFelder.push({ app: app, feld: genutzt });
    text.appendChild(genutzt);
    li.appendChild(text);
    var rechts = el('div', '', 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;');
    li.appendChild(rechts);

    function normal() {
      rechts.textContent = '';
      var u = knopf('Umbenennen', false, benenne);
      u.setAttribute('aria-label', name + ', verbunden am ' + wann + ', umbenennen');
      rechts.appendChild(u);
      var b = knopf('Trennen', false, frage);
      b.setAttribute('aria-label', name + ', verbunden am ' + wann + ', trennen');
      rechts.appendChild(b);
      return b;
    }
    function benenne() {
      rechts.textContent = '';
      var feld = el('input', '', 'font:inherit;min-width:0;max-width:100%;box-sizing:border-box;padding:8px 12px;background:transparent;color:inherit;border:1px solid ' + TEAL + ';');
      feld.type = 'text';
      feld.maxLength = NAME_LAENGE;
      feld.value = eigener || '';
      feld.setAttribute('aria-label', 'Name für die Verbindung vom ' + wann);
      var sichern = knopf('Speichern', true, function () { sichern.disabled = true; speichere(app, feld.value.trim(), apps); });
      feld.addEventListener('keydown', function (e) { if (e.key === 'Enter') sichern.click(); });
      rechts.appendChild(feld);
      rechts.appendChild(sichern);
      rechts.appendChild(knopf('Abbrechen', false, function () { normal().focus(); }));
      feld.focus();
    }
    function frage() {
      rechts.textContent = '';
      rechts.appendChild(el('span', 'Wirklich trennen?'));
      var ja = knopf('Ja, trennen', true, function () { ja.disabled = true; trenne(app, name, apps); });
      rechts.appendChild(ja);
      rechts.appendChild(knopf('Abbrechen', false, function () { normal().focus(); }));
      ja.focus();
    }
    normal();
    return li;
  }

  // Ein leerer Name entfernt den Eintrag.
  async function setzeName(app, name) {
    var daten = {};
    daten[NAME_SCHLUESSEL + app.client.id] = name || null;
    var fehler;
    try { fehler = (await auth.updateUser({ data: daten })).error; } catch (e) { fehler = e; }
    if (fehler) window.console.error('[CVZ] Name der Verbindung:', fehler);
    else namen[NAME_SCHLUESSEL + app.client.id] = name || null;
    return !fehler;
  }

  async function speichere(app, name, apps) {
    var ok = await setzeName(app, name);
    zeichne(apps, ok ? 'Der Name ist gespeichert.' : 'Der Name wurde nicht gespeichert, bitte versuche es erneut.').focus();
  }

  async function trenne(app, name, apps) {
    var fehler = null;
    try { fehler = (await oauth.revokeGrant({ clientId: app.client.id })).error; } catch (e) { fehler = e; }
    if (fehler) {
      window.console.error('[CVZ] Verbundene Apps:', fehler);
      zeichne(apps, 'Das hat nicht geklappt. Die Verbindung besteht noch, bitte versuche es erneut.').focus();
      return;
    }
    if (namen[NAME_SCHLUESSEL + app.client.id]) await setzeName(app, '');
    await lade(name + ' ist getrennt und hat keinen Zugriff mehr auf dein Konto.');
  }

  // Kommt nach der Liste, damit Trennen nie darauf wartet.
  async function ladeNutzung(apps) {
    if (!apps.length) return;
    try {
      var sitzung = (await auth.getSession()).data.session;
      var kennungen = apps.slice(0, HOECHSTENS).map(function (a) { return a.client.id; });
      var antwort = await window.fetch(API + '/api/user/verbundene-apps/nutzung?apps=' + kennungen.join(','), { headers: { Authorization: 'Bearer ' + sitzung.access_token } });
      if (!antwort.ok) throw new Error('Status ' + antwort.status);
      nutzung = (await antwort.json()).nutzung;
      zeigeNutzung();
    } catch (e) { window.console.warn('[CVZ] Nutzung der Verbindungen nicht geladen:', e); }
  }

  async function lade(meldung) {
    var antwort;
    try { antwort = await oauth.listGrants(); } catch (e) { antwort = { error: e }; }
    if (antwort.error) {
      // Ist die Funktion in dieser Umgebung nicht eingeschaltet, bleibt der Bereich weg.
      if (antwort.error.status === 404 && !box) return;
      window.console.error('[CVZ] Verbundene Apps:', antwort.error);
      zeichne(null, (meldung ? meldung + ' ' : '') + 'Deine verbundenen Apps konnten nicht geladen werden. Bitte lade die Seite neu.');
      return;
    }
    // Ohne Namen bleibt die Liste nutzbar, Trennen muss immer gehen.
    try { namen = (await auth.getUser()).data.user.user_metadata || {}; } catch (e) { window.console.warn('[CVZ] Namen der Verbindungen nicht geladen:', e); }
    var status = zeichne(antwort.data || [], meldung);
    if (meldung) status.focus();
    ladeNutzung(antwort.data || []);
  }

  async function start() {
    if (!dokument.getElementById('cvz-verbundene-apps') && !dokument.getElementById('cvly-settings')) return;
    if (!window.cvzAuth) return;
    try {
      auth = (await window.cvzAuth.client()).auth;
      oauth = auth.oauth;
    } catch (e) { return; } // Die Anmeldung meldet ihren Fehler selbst.
    await lade('');
  }

  if (dokument.readyState === 'loading') dokument.addEventListener('DOMContentLoaded', start);
  else start();
})();
