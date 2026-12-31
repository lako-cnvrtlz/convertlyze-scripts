/**
 * Zweck: Verständliche Texte, wenn die eingegebene Seite einer Analyse nicht gelesen werden konnte.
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
    ziel_nicht_gefunden: 'Unter dieser Adresse haben wir keine Seite gefunden. Prüfe die Schreibweise und ob die Seite veröffentlicht ist. Es wurde nichts abgebucht.',
    ziel_abgelehnt: 'Deine Website lässt unseren Abruf nicht zu. Meist liegt das an einem Schutz vor Bots. Bitte deine Technik, Abrufe von Convertlyze zu erlauben, oder prüfe eine andere Seite. Es wurde nichts abgebucht.',
    ziel_keine_antwort: 'Deine Website hat einen Serverfehler gemeldet. Prüfe, ob sich die Seite im Browser öffnen lässt, und versuche es später noch einmal. Es wurde nichts abgebucht.'
  };
  var DASHBOARD_TEXTE = {
    ziel_startseite: 'Seite nicht erreichbar, bitte Adresse prüfen',
    ziel_nicht_gefunden: 'Seite nicht erreichbar, bitte Adresse prüfen',
    ziel_abgelehnt: 'Deine Website lässt unseren Abruf nicht zu',
    ziel_keine_antwort: 'Deine Website hat einen Serverfehler gemeldet'
  };

  function text(texte, code) {
    return Object.prototype.hasOwnProperty.call(texte, code) ? texte[code] : '';
  }

  window.CVZAnalyseFehler = {
    report: function (code) { return text(REPORT_TEXTE, code); },
    dashboard: function (code) { return text(DASHBOARD_TEXTE, code); }
  };
})();
