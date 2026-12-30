/**
 * verbundene-apps.js
 *
 * Zweck: Zeigt in den Einstellungen, welche KI-Apps mit dem Konto verbunden sind, und trennt sie.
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

  var DUNKELBLAU = '#0d1117';
  var TEAL = '#4fd1c5';
  var SCHRIFT = '#e8edf5';

  var dokument = window.document;
  var box = null;
  var oauth = null;

  function el(tag, text, stil) {
    var e = dokument.createElement(tag);
    if (text) e.textContent = text;
    if (stil) e.style.cssText = stil;
    return e;
  }
  function knopf(text, haupt, tun) {
    var b = el('button', text, 'font:inherit;font-weight:600;padding:8px 16px;cursor:pointer;border:1px solid ' + TEAL + ';' +
      (haupt ? 'background:' + TEAL + ';color:' + DUNKELBLAU + ';' : 'background:transparent;color:inherit;'));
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

  function zeichne(apps, meldung) {
    if (!box) {
      box = dokument.getElementById('cvz-verbundene-apps') || el('section');
      box.id = 'cvz-verbundene-apps';
      box.style.cssText = 'margin:24px 0;padding:24px;box-sizing:border-box;background:' + DUNKELBLAU + ';color:' + SCHRIFT + ';border:1px solid ' + TEAL + ';';
      if (!box.parentNode) dokument.getElementById('cvly-settings').insertAdjacentElement('afterend', box);
    }
    box.textContent = '';
    box.appendChild(el('h2', 'Verbundene Apps', 'margin:0 0 8px;font-size:20px;color:inherit;'));
    var status = el('p', meldung || '', 'margin:0 0 12px;');
    status.setAttribute('role', 'status');
    status.tabIndex = -1;
    status.style.outline = 'none';
    box.appendChild(status);
    if (!apps) return status;
    if (!apps.length) {
      box.appendChild(el('p', 'Du hast noch keine App verbunden.', 'margin:0;'));
      return status;
    }
    box.appendChild(el('p', 'Diese Apps können deinen Plan und die Analysen deines Teams lesen.', 'margin:0 0 12px;'));
    var ul = el('ul', '', 'list-style:none;margin:0;padding:0;');
    apps.slice().sort(function (a, b) { return new Date(b.granted_at) - new Date(a.granted_at); }).forEach(function (a) { ul.appendChild(zeile(a, apps)); });
    box.appendChild(ul);
    return status;
  }

  function zeile(app, apps) {
    var name = (app.client && app.client.name) || 'Unbekannte App';
    var wann = zeitpunkt(app.granted_at);
    var li = el('li', '', 'display:flex;flex-wrap:wrap;gap:12px;align-items:center;justify-content:space-between;padding:12px 0;border-top:1px solid ' + TEAL + ';');
    var text = el('div', '', 'min-width:0;overflow-wrap:anywhere;');
    text.appendChild(el('strong', name, 'display:block;'));
    text.appendChild(el('span', 'Verbunden am ' + wann));
    li.appendChild(text);
    var rechts = el('div', '', 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;');
    li.appendChild(rechts);

    function normal() {
      rechts.textContent = '';
      var b = knopf('Trennen', false, frage);
      b.setAttribute('aria-label', name + ', verbunden am ' + wann + ', trennen');
      rechts.appendChild(b);
      return b;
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

  async function trenne(app, name, apps) {
    var fehler = null;
    try { fehler = (await oauth.revokeGrant({ clientId: app.client.id })).error; } catch (e) { fehler = e; }
    if (fehler) {
      window.console.error('[CVZ] Verbundene Apps:', fehler);
      zeichne(apps, 'Das hat nicht geklappt. Die Verbindung besteht noch, bitte versuche es erneut.').focus();
      return;
    }
    await lade(name + ' ist getrennt und kann dein Konto nicht mehr lesen.');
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
    var status = zeichne(antwort.data || [], meldung);
    if (meldung) status.focus();
  }

  async function start() {
    if (!dokument.getElementById('cvz-verbundene-apps') && !dokument.getElementById('cvly-settings')) return;
    if (!window.cvzAuth) return;
    try {
      oauth = (await window.cvzAuth.client()).auth.oauth;
    } catch (e) { return; } // Die Anmeldung meldet ihren Fehler selbst.
    await lade('');
  }

  if (dokument.readyState === 'loading') dokument.addEventListener('DOMContentLoaded', start);
  else start();
})();
