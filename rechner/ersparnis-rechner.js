/*
 * Ersparnisrechner der Lösungsseiten (Analyse, Aufbau, Pillar Page, Content-Strategie).
 * Einbindung: Webflow-Embed mit dem HTML (.roi-calculator), dazu ersparnis-rechner.css und dieses Skript mit defer.
 * Die Felder heißen je Rechner gleich und unterscheiden sich nur im Kürzel, zum Beispiel auf-pages.
 */
(function () {
  'use strict';
  if (window._cvlyErsparnisInit) return;
  window._cvlyErsparnisInit = true;

  var EIGENE_ZEIT = 0.5; // Stunden je Vorgang mit Convertlyze
  var RECHNER = [
    { kuerzel: 'ana', menge: 'analyses', einheit: ['Analyse', 'Analysen'], einzel: 29, fuenfer: 99 },
    { kuerzel: 'auf', menge: 'pages', einheit: ['Seite', 'Seiten'], einzel: 69, fuenfer: 275 },
    { kuerzel: 'pil', menge: 'pages', einheit: ['Pillar Page', 'Pillar Pages'], einzel: 69, fuenfer: 275 },
    { kuerzel: 'str', menge: 'sessions', einheit: ['Strategie', 'Strategien'], einzel: 99, fuenfer: 395 }
  ];

  function zahl(n, stellen) {
    return new Intl.NumberFormat('de-DE', { minimumFractionDigits: stellen, maximumFractionDigits: stellen }).format(n);
  }

  function starte(r) {
    function el(name) { return document.getElementById(r.kuerzel + '-' + name); }
    // Fehlt ein Regler auf der Seite (zum Beispiel das Honorar), zählt er mit 0.
    function wert(name) { var e = el(name); return e ? parseFloat(e.value) : 0; }
    function zeige(name, text) { var e = el(name); if (e) e.textContent = text; }

    if (!el('hourly-rate') || !el(r.menge) || !el('manual-time')) return;

    function rechne() {
      var satz = wert('hourly-rate');
      var menge = wert(r.menge);
      var zeit = wert('manual-time');
      var cms = wert('cms-time');
      var honorar = wert('honorar');

      // Einzelpreis oder 5er-Paket, je nachdem, was günstiger ist.
      var preis = Math.floor(menge / 5) * r.fuenfer + Math.min((menge % 5) * r.einzel, r.fuenfer);
      var ohne = menge * (honorar + zeit * satz);
      var mit = preis + menge * (EIGENE_ZEIT + cms) * satz;
      var ersparnis = Math.max(0, ohne - mit);

      zeige('hourly-rate-display', zahl(satz, 0) + ' €');
      zeige(r.menge + '-display', zahl(menge, 0) + ' ' + r.einheit[menge === 1 ? 0 : 1]);
      zeige('manual-time-display', zahl(zeit, 1) + ' Stunden');
      zeige('cms-time-display', zahl(cms, 1) + ' Stunden');
      zeige('honorar-display', zahl(honorar, 0) + ' €');

      zeige('time-saved', zahl(Math.max(0, menge * (zeit - EIGENE_ZEIT - cms)), 0));
      zeige('cost-saved', zahl(ersparnis, 0));
      zeige('per-page-savings', zahl(ersparnis / menge, 0));
      zeige('per-session-savings', zahl(ersparnis / menge, 0));
      zeige('yearly-savings', zahl(ersparnis * 12, 0));
      zeige('manual-cost', zahl(ohne, 0));
      zeige('convertlyze-cost', zahl(mit, 0));
      zeige('total-savings', zahl(ersparnis, 0));
    }

    ['hourly-rate', r.menge, 'manual-time', 'cms-time', 'honorar'].forEach(function (name) {
      if (el(name)) el(name).addEventListener('input', rechne);
    });
    rechne();
  }

  function init() { RECHNER.forEach(starte); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
