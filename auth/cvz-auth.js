/**
 * cvz-auth.js
 *
 * Zweck: Anmeldung über Supabase Auth. Stellt die Aufrufe bereit, die die übrigen Skripte
 * bisher von Memberstack bekommen haben (window.$memberstackDom), und hält Memberstack
 * auf dieser Adresse davon ab zu starten.
 * Einbindung: Webflow, Site Settings, Custom Code, Head, direkt VOR dem Memberstack-Skript,
 * ohne defer und async:
 *   <script data-cookieconsent="ignore" src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@HASH/auth/cvz-auth.js"></script>
 * Lädt anmeldung.js aus demselben Ordner selbst nach.
 * Benötigte Webflow-Elemente: keine. Abmelden-Knöpfe tragen data-ms-action="logout".
 *
 * Schützt außerdem alle Seiten unter /member und /analyse.
 *
 * Auf convertlyze.com tut das Skript nichts, solange AKTIV_LIVE false ist.
 */
(function () {
  'use strict';
  if (window._cvlyAuthInit) return;
  window._cvlyAuthInit = true;

  var AKTIV_LIVE = false;
  var LIVE_HOSTS = ['convertlyze.com', 'www.convertlyze.com'];
  // Außerhalb der Live-Adresse leitet umgebung.js diese Werte auf Staging um.
  var SUPABASE_URL = 'https://zpkifipmyeunorhtepzq.supabase.co';
  var ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa2lmaXBteWV1bm9yaHRlcHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwMTU5NzUsImV4cCI6MjA3NTU5MTk3NX0.srygp8EElOknEnIBeUxdgHGLw0VzH-etxLhcD0CIPcU';
  var BIBLIOTHEK = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js';
  var BIBLIOTHEK_PRUEFSUMME = 'sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p';
  var SPEICHER = 'cvz_konto';
  var MERKEN_MS = 5000;
  // Alles unterhalb dieser Pfade gibt es nur mit Anmeldung.
  var GESCHUETZT = /^\/(member|analyse)(\/|$)/i;
  var ANMELDESEITE = '/login';
  var NACH_ANMELDUNG = '/member/dashboard';
  var ZIEL_SPEICHER = 'cvz_ziel';

  if (!AKTIV_LIVE && LIVE_HOSTS.indexOf(String(window.location.hostname).toLowerCase()) !== -1) return;

  var dokument = window.document;
  var eigeneAdresse = (dokument.currentScript && dokument.currentScript.src) || '';

  // ── Geschützte Seiten ────────────────────────────────────────────────────────
  // Sofort verdecken, damit Gäste nichts aufblitzen sehen. Die Daten selbst schützt der Server.
  var pfad = String(window.location.pathname);
  var geschuetzt = GESCHUETZT.test(pfad);
  var vorhang = null;
  var meldetAb = false;
  if (geschuetzt) verdecke();

  function verdecke() {
    if (vorhang) return;
    vorhang = dokument.createElement('style');
    vorhang.textContent = 'body{visibility:hidden!important}';
    (dokument.head || dokument.documentElement).appendChild(vorhang);
  }
  function zeigeSeite() {
    if (vorhang && vorhang.parentNode) vorhang.parentNode.removeChild(vorhang);
    vorhang = null;
  }
  function zurAnmeldung() {
    if (window.cvzErsetze) return window.cvzErsetze(ANMELDESEITE);
    window.location.replace(ANMELDESEITE);
  }
  // Die gewünschte Seite merken, damit sie nach der Anmeldung geöffnet wird. Nur in diesem Tab.
  function merkeZiel() {
    try { window.sessionStorage.setItem(ZIEL_SPEICHER, pfad + window.location.search + window.location.hash); } catch (e) {}
  }
  // Liefert die gemerkte Seite genau einmal. Nur Mitgliederseiten dieser Website gelten.
  function zielNachAnmeldung() {
    var ziel = null;
    try {
      ziel = window.sessionStorage.getItem(ZIEL_SPEICHER);
      window.sessionStorage.removeItem(ZIEL_SPEICHER);
    } catch (e) {}
    return ziel && GESCHUETZT.test(ziel.split(/[?#]/)[0]) ? ziel : NACH_ANMELDUNG;
  }
  // Maßstab ist die Sitzung, nicht das Konto: Ein Ausfall beim Konto darf nicht zu
  // einer Schleife zwischen Anmeldeseite und Dashboard führen.
  function pruefeZugang() {
    if (!geschuetzt) return;
    aktuelleSitzung().then(function (s) {
      if (s) return zeigeSeite();
      merkeZiel();
      zurAnmeldung();
    }, function () {
      merkeZiel();
      zurAnmeldung();
    });
  }

  // ── Memberstack nicht starten lassen ─────────────────────────────────────────
  function istMemberstack(el) {
    return el && el.tagName === 'SCRIPT' && /static\.memberstack\.com/.test(el.getAttribute('src') || '');
  }
  if (window.MutationObserver) {
    new window.MutationObserver(function (aenderungen) {
      aenderungen.forEach(function (a) {
        Array.prototype.forEach.call(a.addedNodes, function (el) {
          if (!istMemberstack(el)) return;
          el.type = 'javascript/blocked';
          el.addEventListener('beforescriptexecute', function (e) { e.preventDefault(); }, { once: true });
        });
      });
    }).observe(dokument.documentElement, { childList: true, subtree: true });
  }

  // ── Inhalte für Gäste und Mitglieder ─────────────────────────────────────────
  // Bis feststeht, wer da ist, bleibt beides aus. Die Regeln wirken auch auf Elemente,
  // die erst später in die Seite kommen.
  var stil = dokument.createElement('style');
  stil.textContent =
    'html:not([data-cvz-wer]) [data-ms-content="members"],html:not([data-cvz-wer]) [data-ms-content="!members"],' +
    'html:not([data-cvz-wer]) [data-ms-content="guests"],html[data-cvz-wer="mitglied"] [data-ms-content="guests"],' +
    'html[data-cvz-wer="gast"] [data-ms-content="members"],html[data-cvz-wer="mitglied"] [data-ms-content="!members"]' +
    '{display:none!important}';
  (dokument.head || dokument.documentElement).appendChild(stil);

  function zeigeFuer(m) { dokument.documentElement.setAttribute('data-cvz-wer', m ? 'mitglied' : 'gast'); }

  // ── Sitzung ──────────────────────────────────────────────────────────────────
  var client = null;
  var sitzung = null;
  var hoerer = [];
  var sperre = Promise.resolve();
  var laufend = null;
  var ohneKonto = { wer: '', bis: 0 };

  function ladeBibliothek() {
    if (window.supabase) return Promise.resolve();
    return new Promise(function (fertig, gescheitert) {
      var s = dokument.createElement('script');
      s.src = BIBLIOTHEK;
      s.integrity = BIBLIOTHEK_PRUEFSUMME;
      s.crossOrigin = 'anonymous';
      s.setAttribute('data-cookieconsent', 'ignore');
      s.onload = fertig;
      s.onerror = function () { gescheitert(new Error('Anmeldung konnte nicht geladen werden')); };
      dokument.head.appendChild(s);
    });
  }

  var bereit = ladeBibliothek().then(function () {
    client = window.supabase.createClient(SUPABASE_URL, ANON_KEY, {
      global: { fetch: function (a, b) { return window.fetch(a, b); } },
    });
    client.auth.onAuthStateChange(function (ereignis, neu) {
      sitzung = neu;
      // Abgemeldet in einem anderen Tab oder Sitzung abgelaufen.
      if (ereignis === 'SIGNED_OUT' && geschuetzt && !meldetAb) {
        verdecke();
        zurAnmeldung();
      }
      if (ereignis !== 'SIGNED_IN' && ereignis !== 'SIGNED_OUT') return;
      // Erst nach dem Rückruf weiterarbeiten, sonst blockiert die Bibliothek.
      window.setTimeout(function () {
        if (!hoerer.length) return;
        mitglied().then(function (m) { hoerer.forEach(function (cb) { cb(m); }); });
      }, 0);
    });
    return client.auth.getSession().then(function (antwort) {
      sitzung = antwort.data.session;
      return client;
    });
  });
  bereit.catch(function (e) { window.console.error('[CVZ] ' + e.message); });

  function aktuelleSitzung() {
    return bereit.then(function () {
      return client.auth.getSession().then(function (antwort) {
        sitzung = antwort.data.session;
        return sitzung;
      });
    });
  }

  // ── Functions ────────────────────────────────────────────────────────────────
  function funktion(name, daten, token) {
    var kopf = { 'Content-Type': 'application/json', 'apikey': ANON_KEY };
    if (token) kopf.Authorization = 'Bearer ' + token;
    return window.fetch(SUPABASE_URL + '/functions/v1/' + name, {
      method: 'POST',
      headers: kopf,
      body: JSON.stringify(daten || {}),
    }).then(function (res) {
      return res.json().catch(function () { return {}; }).then(function (json) {
        return { status: res.status, daten: json };
      });
    });
  }

  function gemerkt(wer) {
    try {
      var eintrag = JSON.parse(window.localStorage.getItem(SPEICHER) || 'null');
      return eintrag && eintrag.auth === wer ? eintrag.kennung : null;
    } catch (e) { return null; }
  }

  // Kennung des Kontos, unter der die übrigen Dienste es führen. Gleichzeitige Aufrufe
  // teilen sich eine Anfrage.
  function kennung(s) {
    var wer = s.user.id;
    var bekannt = gemerkt(wer);
    if (bekannt) return Promise.resolve(bekannt);
    if (ohneKonto.wer === wer && Date.now() < ohneKonto.bis) return Promise.resolve(null);
    if (laufend) return laufend;
    laufend = funktion('auth-session', {}, s.access_token).then(function (a) {
      laufend = null;
      if (a.status === 200 && a.daten.kennung) {
        try { window.localStorage.setItem(SPEICHER, JSON.stringify({ auth: wer, kennung: a.daten.kennung })); } catch (e) {}
        return a.daten.kennung;
      }
      ohneKonto = { wer: wer, bis: Date.now() + MERKEN_MS };
      return null;
    }, function () {
      laufend = null;
      return null;
    });
    return laufend;
  }

  function mitglied() {
    return sperre.then(aktuelleSitzung).then(function (s) {
      if (!s) return null;
      return kennung(s).then(function (id) {
        return id ? { id: id, auth: { email: s.user.email }, customFields: {}, planConnections: [] } : null;
      });
    });
  }

  function token() {
    if (sitzung && sitzung.expires_at * 1000 > Date.now() + 60000) return sitzung.access_token;
    return aktuelleSitzung().then(function (s) { return s ? s.access_token : null; });
  }

  function geheZu(ziel) {
    if (window.cvzGeheZu) return window.cvzGeheZu(ziel);
    window.location.href = ziel;
  }

  // Nur dieses Gerät abmelden, andere Geräte bleiben angemeldet.
  function abmelden() {
    meldetAb = true;
    try { window.localStorage.removeItem(SPEICHER); } catch (e) {}
    return bereit.then(function () { return client.auth.signOut({ scope: 'local' }); });
  }

  var ersatz = {
    getMemberCookie: token,
    getCurrentMember: function () {
      return mitglied().then(function (m) { return { data: m }; }, function () { return { data: null }; });
    },
    onAuthChange: function (cb) { hoerer.push(cb); },
    // checkout/stripe-checkout.js ersetzt diesen Aufruf durch den eigenen Kaufweg.
    purchasePlansWithCheckout: function () { return Promise.reject(new Error('Checkout nicht verfügbar')); },
    updateMember: function () { return Promise.resolve({ data: null }); },
    logout: abmelden,
  };
  Object.defineProperty(window, '$memberstackDom', {
    configurable: false,
    get: function () { return ersatz; },
    set: function () {},
  });

  window.cvzAuth = {
    client: function () { return bereit; },
    funktion: funktion,
    token: function () { return Promise.resolve(token()); },
    mitglied: mitglied,
    abmelden: abmelden,
    geheZu: geheZu,
    zielNachAnmeldung: zielNachAnmeldung,
    // Hält Abfragen nach dem Mitglied zurück, bis die Anmeldeseite fertig ist.
    sperren: function () {
      var frei;
      sperre = new Promise(function (r) { frei = r; });
      return function () { sperre = Promise.resolve(); frei(); };
    },
  };

  hoerer.push(zeigeFuer);
  mitglied().then(function (m) {
    zeigeFuer(m);
    // Wer schon angemeldet ist, braucht die Anmeldeseite nicht. Einladungen nimmt
    // die Seite selbst an und bleibt deshalb stehen.
    var einladung = /[?&]invite=/.test(window.location.search) || /(^|; )cvz_invite=/.test(dokument.cookie);
    if (m && pfad.replace(/\/$/, '') === ANMELDESEITE && !einladung) geheZu(zielNachAnmeldung());
  }, function () { zeigeFuer(null); });
  pruefeZugang();
  // Zurück-Knopf: Der Browser zeigt sonst eine gespeicherte Seite nach dem Abmelden.
  window.addEventListener('pageshow', function (e) {
    if (!e.persisted) return;
    meldetAb = false;
    pruefeZugang();
  });

  window.addEventListener('click', function (e) {
    var knopf = e.target && e.target.closest && e.target.closest('[data-ms-action="logout"]');
    if (!knopf) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    abmelden().then(function () { geheZu('/'); });
  }, true);

  function ladeFormulare() {
    if (!eigeneAdresse) return;
    if (!dokument.querySelector('form[data-ms-form^="passwordless-"]')) return;
    var s = dokument.createElement('script');
    s.src = eigeneAdresse.replace(/cvz-auth\.js.*$/, 'anmeldung.js');
    s.setAttribute('data-cookieconsent', 'ignore');
    dokument.body.appendChild(s);
  }
  if (dokument.readyState === 'loading') dokument.addEventListener('DOMContentLoaded', ladeFormulare);
  else ladeFormulare();
})();
