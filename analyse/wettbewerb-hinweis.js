/**
 * Convertlyze: Hinweis zum Wettbewerber im Analyse-Report
 *
 * Zeigt im Abschnitt Differenzierung, mit welcher Seite verglichen wurde oder warum nicht.
 * Den fertigen Satz liefert die API im Feld wettbewerb_hinweis der Analyse, das report.js bereits
 * lädt. Ohne eingetragenen Wettbewerber ist das Feld leer und es erscheint nichts.
 *
 * Einbinden (Webflow, Report-Seite, vor </body>, NACH report.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT>/analyse/wettbewerb-hinweis.js"></script>
 *
 * Benötigte Elemente: keine eigenen. Das Script hängt sich an den Abschnitt
 * .section-deep-dive-differenzierung, den report.js aufbaut, und wartet auf cvz:report-ready.
 */
(function () {
  'use strict';
  if (window._cvlyCompetitorNoteInit) return;
  window._cvlyCompetitorNoteInit = true;

  // ── Konfiguration ──────────────────────────────────────────────────────────
  var TARGET = '.section-deep-dive-differenzierung .cvz-cards';
  var CSS =
    '.cvz-comp-note{margin:0;padding:8px 12px;border-left:3px solid #A9C9C4;color:#B9CDC9;' +
    'font-size:14px;line-height:1.6;overflow-wrap:anywhere}';

  function injectCss() {
    if (document.getElementById('cvz-comp-note-css')) return;
    var style = document.createElement('style');
    style.id = 'cvz-comp-note-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function render() {
    var report = window.CVZ_REPORT;
    var text = report && report.analysis && report.analysis.wettbewerb_hinweis;
    if (!text || typeof text !== 'string') return;
    var target = document.querySelector(TARGET);
    if (!target || target.querySelector('.cvz-comp-note')) return;
    injectCss();
    var note = document.createElement('p');
    note.className = 'cvz-comp-note';
    // textContent, weil die Adresse aus einer Nutzereingabe stammt
    note.textContent = text;
    target.insertBefore(note, target.firstChild);
  }

  document.addEventListener('cvz:report-ready', render);
  // Falls das Ereignis schon vor dem Laden dieses Scripts kam
  if (window.CVZ_REPORT) render();
})();
