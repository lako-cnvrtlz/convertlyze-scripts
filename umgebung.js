/**
 * umgebung.js: trennt die Testseite von der Live-Seite.
 *
 * Auf convertlyze.com und www.convertlyze.com tut das Skript nichts.
 * Auf jeder anderen Adresse (zum Beispiel *.webflow.io) gilt:
 *   - Anfragen an Supabase gehen an das Staging-Projekt, mit dessen öffentlichem Schlüssel.
 *   - Anfragen an die übrigen Dienste der Live-Seite werden abgebrochen (noch kein Staging).
 *   - Unten links steht der Hinweis "Staging".
 *
 * Einbindung: Webflow, Site Settings, Custom Code, Head, als allererstes Skript,
 * ohne defer und async:
 *   <script data-cookieconsent="ignore" src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@HASH/umgebung.js"></script>
 * Benötigte Webflow-Elemente: keine.
 */
(function () {
  'use strict';
  if (window._cvlyUmgebungInit) return;
  window._cvlyUmgebungInit = true;

  var LIVE_HOSTS = ['convertlyze.com', 'www.convertlyze.com'];
  var LIVE_SUPABASE = 'https://zpkifipmyeunorhtepzq.supabase.co';
  var LIVE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa2lmaXBteWV1bm9yaHRlcHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwMTU5NzUsImV4cCI6MjA3NTU5MTk3NX0.srygp8EElOknEnIBeUxdgHGLw0VzH-etxLhcD0CIPcU';
  var STAGING_SUPABASE = 'https://lwzcnfijswgusocneedu.supabase.co';
  var STAGING_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx3emNuZmlqc3dndXNvY25lZWR1Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMjg0MzAsImV4cCI6MjExMjYwNDQzMH0.sButFUgEduPakfuuHUAssdlzx6t7c0WtOvpdUkv3xYc';
  var GESPERRT = /^https?:\/\/([a-z0-9-]+\.up\.railway\.app)(?=[\/:?#]|$)/i;
  var TEAL = '#4fd1c5';
  var DUNKELBLAU = '#0d1117';

  var istLive = LIVE_HOSTS.indexOf(String(window.location.hostname).toLowerCase()) !== -1;
  window.cvlyUmgebung = istLive ? 'production' : 'staging';
  if (istLive) return;

  function gesperrt(url) {
    if (!GESPERRT.test(url)) return false;
    window.console.warn('[Staging] Gesperrt, dieser Dienst hat noch kein Staging: ' + url);
    return true;
  }

  function umleiten(url) {
    return url.indexOf(LIVE_SUPABASE) === 0 ? STAGING_SUPABASE + url.slice(LIVE_SUPABASE.length) : url;
  }

  function schluesselTauschen(wert) {
    return String(wert).split(LIVE_KEY).join(STAGING_KEY);
  }

  function koepfeTauschen(headers) {
    var neu = new window.Headers(headers);
    var paare = [];
    neu.forEach(function (wert, name) { paare.push([name, wert]); });
    paare.forEach(function (p) { neu.set(p[0], schluesselTauschen(p[1])); });
    return neu;
  }

  var fetchOriginal = window.fetch;
  window.fetch = function (input, init) {
    var istText = typeof input === 'string' || input instanceof window.URL;
    var url = istText ? String(input) : input.url;
    if (gesperrt(url)) return Promise.reject(new TypeError('Auf Staging gesperrt: ' + url));
    var ziel = umleiten(url);
    var optionen = init;
    if (init && init.headers) {
      optionen = Object.assign({}, init, { headers: koepfeTauschen(init.headers) });
    }
    if (!istText && ziel !== url) {
      var anfrage = new window.Request(ziel, input);
      input = new window.Request(anfrage, { headers: koepfeTauschen(anfrage.headers) });
    } else if (istText) {
      input = ziel;
    }
    return fetchOriginal.call(window, input, optionen);
  };

  if (window.XMLHttpRequest) {
    var proto = window.XMLHttpRequest.prototype;
    var openOriginal = proto.open;
    var kopfOriginal = proto.setRequestHeader;
    proto.open = function (methode, url) {
      var text = String(url);
      if (gesperrt(text)) throw new Error('Auf Staging gesperrt: ' + text);
      var args = Array.prototype.slice.call(arguments);
      args[1] = umleiten(text);
      return openOriginal.apply(this, args);
    };
    proto.setRequestHeader = function (name, wert) {
      return kopfOriginal.call(this, name, schluesselTauschen(wert));
    };
  }

  if (window.navigator && window.navigator.sendBeacon) {
    var beaconOriginal = window.navigator.sendBeacon.bind(window.navigator);
    window.navigator.sendBeacon = function (url, daten) {
      var text = String(url);
      return gesperrt(text) ? false : beaconOriginal(umleiten(text), daten);
    };
  }

  function hinweis() {
    var box = window.document.createElement('div');
    box.textContent = 'Staging';
    box.setAttribute('role', 'status');
    box.style.cssText = 'position:fixed;right:12px;bottom:12px;z-index:2147483646;padding:6px 12px;' +
      'background:' + TEAL + ';color:' + DUNKELBLAU + ';font:700 14px/1.4 system-ui,sans-serif;pointer-events:none;';
    window.document.body.appendChild(box);
  }
  if (window.document.readyState === 'loading') {
    window.document.addEventListener('DOMContentLoaded', hinweis);
  } else {
    hinweis();
  }
})();
