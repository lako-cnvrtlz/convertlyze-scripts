/**
 * klick-merken.js
 *
 * Zweck: Merkt die Klick-ID aus einer Google-Anzeige am Konto, wenn jemand angemeldet ist und der
 * Marketing-Einwilligung zugestimmt hat. Bei Ablehnung wird sie im Browser und am Konto gelöscht.
 * Die Klick-ID selbst steht im Cookie "cvz_click", das ein Skript im Website-Footer setzt.
 * Einbindung: Webflow, Website-Footer, nach dem Cookie-Skript.
 * Benötigte Webflow-Elemente: keine.
 *
 * Mit LIVE_EINGESCHALTET = false bleibt das Skript auf convertlyze.com wirkungslos.
 */
(function () {
  'use strict';
  if (window._cvlyKlickInit) return;
  window._cvlyKlickInit = true;

  var ENDPUNKT = 'https://zpkifipmyeunorhtepzq.supabase.co/functions/v1/ad-click';
  var LIVE_HOSTS = ['convertlyze.com', 'www.convertlyze.com'];
  var LIVE_EINGESCHALTET = true;
  var SPEICHER = 'cvz_click_gesendet';

  var istLive = LIVE_HOSTS.indexOf(String(window.location.hostname).toLowerCase()) !== -1;
  if (istLive && !LIVE_EINGESCHALTET) return;

  function einwilligung() {
    var bot = window.Cookiebot;
    if (!bot || !bot.consent) return 'offen';
    if (bot.consent.marketing) return 'ja';
    return bot.hasResponse ? 'nein' : 'offen';
  }

  function leseCookie() {
    var treffer = document.cookie.match(/(?:^|; )cvz_click=([^;]*)/);
    if (!treffer) return null;
    try { return JSON.parse(decodeURIComponent(treffer[1])); } catch (e) { return null; }
  }

  // Die Klick-ID geht nur mit Einwilligung mit.
  function angaben() {
    var stand = einwilligung();
    var klick = stand === 'ja' ? leseCookie() : null;
    return klick ? { einwilligung: stand, klick: klick } : { einwilligung: stand };
  }

  // Wartet bis zu 10 Sekunden auf die Anmeldung.
  function warteAufMitglied() {
    return new Promise(function (fertig) {
      var versuche = 0;
      (function pruefe() {
        var ms = window.$memberstackDom;
        if (ms && ms.getCurrentMember) {
          ms.getCurrentMember()
            .then(function (antwort) { fertig((antwort && antwort.data) || null); })
            .catch(function () { fertig(null); });
          return;
        }
        versuche += 1;
        if (versuche >= 50) return fertig(null);
        setTimeout(pruefe, 200);
      })();
    });
  }

  function schonGesendet(marke) {
    try { return window.sessionStorage.getItem(SPEICHER) === marke; } catch (e) { return false; }
  }

  function merkeGesendet(marke) {
    try { window.sessionStorage.setItem(SPEICHER, marke); } catch (e) { /* dann eben erneut senden */ }
  }

  var laeuft = '';

  function loescheCookie() {
    document.cookie = 'cvz_click=; max-age=0; path=/; SameSite=Lax; Secure';
  }

  async function abgleichen() {
    var daten = angaben();
    if (daten.einwilligung === 'nein') loescheCookie();
    if (daten.einwilligung === 'offen' || (daten.einwilligung === 'ja' && !daten.klick)) return;

    var mitglied = await warteAufMitglied();
    if (!mitglied) return;
    var marke = mitglied.id + '|' + daten.einwilligung + '|' + (daten.klick ? daten.klick.id : '');
    if (laeuft === marke || schonGesendet(marke)) return;
    laeuft = marke;

    try {
      daten.memberstack_token = await window.$memberstackDom.getMemberCookie();
      var antwort = await fetch(ENDPUNKT, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(daten),
      });
      if (antwort.ok) merkeGesendet(marke);
      else laeuft = '';
    } catch (e) {
      laeuft = '';
    }
  }

  window.cvzKlick = { angaben: angaben };

  ['CookiebotOnAccept', 'CookiebotOnDecline', 'CookiebotOnConsentReady'].forEach(function (name) {
    window.addEventListener(name, abgleichen);
  });
  abgleichen();
})();
