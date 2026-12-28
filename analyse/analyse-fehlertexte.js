/**
 * Zweck: Verständliche Texte, wenn die eingegebene Seite einer Analyse nicht vorhanden ist.
 * Einbindung: vor report.js bzw. dashboard.js (Report-Seite und Dashboard).
 * Webflow-Elemente: keine.
 * Nutzung: window.CVZAnalyseFehler.report(code) und .dashboard(code). Bei unbekanntem Code
 * kommt '', dann zeigt der Aufrufer seinen bisherigen Text.
 */
(function () {
  'use strict';
  if (window._cvlyAnalyseFehlerInit) return;
  window._cvlyAnalyseFehlerInit = true;

  var REPORT_TEXTE = {
    ziel_startseite: 'Deine Adresse leitet auf eine Startseite weiter. Prüfe, ob die Seite veröffentlicht ist. Wenn du die Startseite meinst, gib sie direkt ein. Es wurde nichts abgebucht.',
    ziel_nicht_gefunden: 'Unter dieser Adresse haben wir keine Seite gefunden. Prüfe die Schreibweise und ob die Seite veröffentlicht ist. Es wurde nichts abgebucht.'
  };
  var DASHBOARD_TEXT = 'Seite nicht erreichbar, bitte Adresse prüfen';

  function bekannt(code) {
    return Object.prototype.hasOwnProperty.call(REPORT_TEXTE, code);
  }

  window.CVZAnalyseFehler = {
    report: function (code) { return bekannt(code) ? REPORT_TEXTE[code] : ''; },
    dashboard: function (code) { return bekannt(code) ? DASHBOARD_TEXT : ''; }
  };
})();
