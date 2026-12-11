/**
 * Convertlyze - Erklärung der Google-Prüfung (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/serp-check-info.js
 *
 * Zweck: Im Tab Daten, Bereich Keywords, steht über der Tabelle eine eingeklappte Erklärung, wann der Tracker ein
 * Keyword bei Google prüft und was "nicht geprüft" bedeutet. Außerdem liefert das Skript die Prüftiefe je Keyword:
 * Lange Fragen ohne Nachfrage prüft das Backend nur bis Platz 10 (run_topic.serp_params_for), alle anderen Keywords
 * bis zur Tiefe, die das Backend als serp_check_depth meldet.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/serp-check-info.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker keine Erklärung und rechnet mit der
 * Tiefe des Backends für alle Keywords.
 *
 * API: window.CvzSerpCheckInfo
 *   depthFor(keywordRow, depth) -> Prüftiefe für diese Zeile (Zahl)
 *   render(depth)               -> aufklappbares <details>-Element mit der Erklärung
 */
(function () {
  'use strict';
  if (window.CvzSerpCheckInfo) return;

  // Konfiguration, gleiche Werte wie im Backend (run_topic.py: SERP_LIGHT_MIN_WORDS, SERP_LIGHT_DEPTH)
  var LIGHT_MIN_WORDS = 8;
  var LIGHT_DEPTH = 10;
  var TEAL = 'var(--cvz-teal)';
  var MUTED = 'var(--cvz-text-muted,#8b98a5)';

  function depthFor(row, depth) {
    var words = String((row && row.keyword) || '').trim().split(/\s+/).filter(Boolean).length;
    var noDemand = !Number(row && row.search_volume) && !Number(row && row.gsc_impressions);
    return (words >= LIGHT_MIN_WORDS && noDemand) ? Math.min(LIGHT_DEPTH, depth) : depth;
  }

  function render(depth) {
    var details = document.createElement('details');
    details.className = 'cvz-serp-explainer';
    details.style.cssText = 'margin:0 0 12px;';

    var summary = document.createElement('summary');
    summary.style.cssText = 'cursor:pointer;font-size:13px;color:' + TEAL + ';padding:4px 0;';
    summary.textContent = 'Wann prüft der Tracker ein Keyword bei Google?';
    details.appendChild(summary);

    var list = document.createElement('ul');
    list.style.cssText = 'margin:6px 0 0;padding-left:18px;font-size:13px;line-height:1.5;color:' + MUTED + ';';
    [
      'Im Monatslauf fragt der Tracker jedes Keyword bei Google ab: Wo steht eure Domain (bis Platz ' + depth + '), und zeigt Google eine KI-Übersicht?',
      'Neue Keywords, zum Beispiel aus der Search Console oder von euch ergänzt, werden direkt danach geprüft. Pro Durchlauf ist die Zahl begrenzt, zuerst kommen die Keywords mit dem höchsten Suchvolumen. Der Rest folgt im nächsten Durchlauf.',
      'Die wichtigsten Keywords prüft der Tracker zusätzlich wöchentlich, weil sich KI-Übersichten schnell ändern.',
      'Lange Fragen ohne Suchvolumen prüft der Tracker nur bis Platz ' + Math.min(LIGHT_DEPTH, depth) + '.',
      'Keywords aus der Search Console werden nur geprüft, wenn sie zu eurem Thema passen. Andere Suchanfragen eurer Domain bleiben ungeprüft.',
      '„Nicht geprüft“ heißt deshalb: Das Keyword ist neu, wartet auf den nächsten Durchlauf, passt nicht zum Thema, oder die Abfrage bei Google hat nicht geklappt.'
    ].forEach(function (text) {
      var li = document.createElement('li');
      li.textContent = text;
      list.appendChild(li);
    });
    details.appendChild(list);
    return details;
  }

  window.CvzSerpCheckInfo = { depthFor: depthFor, render: render };
})();
