/**
 * zustimmung-test.js
 *
 * Zweck: Testseite, auf der man einer App erlaubt, sich mit dem eigenen Konto zu verbinden.
 * Nur für die Testumgebung, auf convertlyze.com macht das Skript nichts.
 * Einbindung: Webflow-Seite /oauth/consent, Feld vor </body>.
 * Benötigte Webflow-Elemente: <div id="cvz-zustimmung"></div>. Fehlt es, wird es angelegt.
 */
(function () {
  'use strict';
  if (window._cvlyZustimmungTestInit) return;
  window._cvlyZustimmungTestInit = true;
  if (['convertlyze.com', 'www.convertlyze.com'].indexOf(window.location.hostname) !== -1) return;

  // Außerhalb der Live-Adresse werden diese Werte auf die Testumgebung umgeleitet.
  var SUPABASE_URL = 'https://zpkifipmyeunorhtepzq.supabase.co';
  var ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa2lmaXBteWV1bm9yaHRlcHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwMTU5NzUsImV4cCI6MjA3NTU5MTk3NX0.srygp8EElOknEnIBeUxdgHGLw0VzH-etxLhcD0CIPcU';
  var ERLAUBTE_ZIELE = ['claude.ai', 'claude.com'];
  var anfrage = new URLSearchParams(window.location.search).get('authorization_id');
  var begonnen = Date.now();
  var box;

  function el(tag, text, stil) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (stil) e.style.cssText = stil;
    return e;
  }
  function zeige(titel, absaetze, knoepfe) {
    box.textContent = '';
    box.appendChild(el('h1', titel, 'margin:0 0 16px;font-size:24px;line-height:1.3;'));
    absaetze.forEach(function (t) { box.appendChild(el('p', t, 'margin:0 0 12px;line-height:1.6;overflow-wrap:anywhere;')); });
    var reihe = el('div', '', 'display:flex;flex-wrap:wrap;gap:12px;margin-top:20px;');
    (knoepfe || []).forEach(function (k) {
      var b = el('button', k.text, 'font:inherit;font-weight:600;padding:12px 22px;cursor:pointer;border:1px solid #4fd1c5;' +
        (k.haupt ? 'background:#4fd1c5;color:#0d1117;' : 'background:transparent;color:inherit;'));
      b.type = 'button';
      b.addEventListener('click', k.tun);
      reihe.appendChild(b);
    });
    box.appendChild(reihe);
  }
  function neuLaden() { return { text: 'Seite neu laden', haupt: true, tun: function () { window.location.reload(); } }; }

  async function ruf(token, zusatz, entscheidung) {
    var res = await window.fetch(SUPABASE_URL + '/auth/v1/oauth/authorizations/' + encodeURIComponent(anfrage) + zusatz, {
      method: entscheidung ? 'POST' : 'GET',
      headers: { apikey: ANON_KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
      body: entscheidung ? JSON.stringify({ action: entscheidung }) : undefined,
    });
    var daten = await res.json().catch(function () { return {}; });
    if (!res.ok) throw new Error('HTTP ' + res.status + ' ' + (daten.msg || daten.message || daten.error_description || ''));
    return daten;
  }
  // Weitergeleitet wird nur an bekannte Adressen über HTTPS.
  function zielErlaubt(adresse) {
    try {
      var u = new URL(adresse);
      return u.protocol === 'https:' && ERLAUBTE_ZIELE.indexOf(u.hostname) !== -1;
    } catch (e) { return false; }
  }
  function weiter(daten) {
    if (!zielErlaubt(daten.redirect_url)) return zeige('Verbindung nicht möglich', ['Die App möchte an eine unbekannte Adresse zurückleiten.']);
    window.location.assign(daten.redirect_url);
  }
  function fehler(e) {
    zeige('Das hat nicht geklappt', ['Starte die Verbindung in der App noch einmal.',
      'Meldung: ' + e.message + ' (Seite offen seit ' + Math.round((Date.now() - begonnen) / 1000) + ' Sekunden)'], [neuLaden()]);
  }

  async function start() {
    box = document.getElementById('cvz-zustimmung') || document.body.appendChild(el('div'));
    box.style.cssText = 'max-width:560px;margin:64px auto;padding:32px;box-sizing:border-box;background:#0d1117;color:#fff;border:1px solid #4fd1c5;';
    if (!anfrage) return zeige('Keine Anfrage gefunden', ['Öffne diese Seite über die App, die du verbinden möchtest.']);
    zeige('Einen Moment', ['Die Anfrage wird geladen.']);
    try {
      for (var i = 0; i < 100 && !(window.$memberstackDom && window.$memberstackDom.getMemberCookie); i++) {
        await new Promise(function (r) { window.setTimeout(r, 100); });
      }
      var token = window.$memberstackDom ? await window.$memberstackDom.getMemberCookie() : null;
      if (!token) {
        return zeige('Bitte melde dich zuerst an', ['Melde dich in einem neuen Tab an. Komm danach hierher zurück und lade die Seite neu.'], [
          { text: 'Anmeldung öffnen', haupt: true, tun: function () { window.open('/login', '_blank', 'noopener'); } },
          { text: 'Seite neu laden', tun: function () { window.location.reload(); } },
        ]);
      }
      var d = await ruf(token, '');
      if (d.redirect_url) return weiter(d);
      if (!zielErlaubt(d.redirect_uri)) return zeige('Verbindung nicht möglich', ['Die App möchte an eine unbekannte Adresse zurückleiten.']);
      var entscheide = function (was) {
        return async function () {
          box.querySelectorAll('button').forEach(function (b) { b.disabled = true; });
          try { weiter(await ruf(token, '/consent', was)); } catch (e) { fehler(e); }
        };
      };
      zeige('Darf sich diese App mit Convertlyze verbinden?', [
        'App: ' + ((d.client && d.client.name) || 'ohne Namen'),
        'Zurück an: ' + new URL(d.redirect_uri).hostname,
        'Dein Konto: ' + ((d.user && d.user.email) || 'unbekannt'),
        'Im Test liest die App keine Analysen, sie prüft nur die Verbindung.',
      ], [
        { text: 'Erlauben', haupt: true, tun: entscheide('approve') },
        { text: 'Ablehnen', tun: entscheide('deny') },
      ]);
    } catch (e) { fehler(e); }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
