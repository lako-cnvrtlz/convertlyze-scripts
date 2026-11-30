/**
 * Convertlyze - Stand und nächste Aktualisierung (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/refresh-notice.js
 *
 * Zweck: Maßnahmenplan und KI-Wissens-Check folgen nicht dem gewählten Zeitraum. Beide zeigen in einer
 * gemeinsamen Zeile, wie aktuell sie sind und wann der nächste Monatslauf erwartet wird.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/refresh-notice.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft die Funktion beim Zeichnen auf. Fehlt dieses Skript
 * oder liefert das Backend das Feld "refresh" noch nicht, zeigt der Tracker die Ansicht ohne diese Zeile.
 *
 * Eingabe (Feld "refresh" aus GET /topics/{id}, je Bereich):
 *   { stand: ISO-Zeit oder null, naechste: ISO-Zeit oder null, zustand: 'ok' | 'aufgeschoben' | 'nie' }
 * Die Rechnung macht das Backend. Dieses Skript formatiert und zeigt nur an.
 */
(function () {
  'use strict';
  if (window._cvzRefreshNoticeInit) return;
  window._cvzRefreshNoticeInit = true;

  // Konfiguration
  var TIME_ZONE = 'Europe/Berlin';
  var LOCALE = 'de-DE';
  var SEPARATOR = ' · ';
  var SENTENCE = 'Zeigt immer den aktuellen Stand, unabhängig vom gewählten Zeitraum.';

  var dateFormat = new Intl.DateTimeFormat(LOCALE, {
    timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric',
  });

  // TT.MM.JJJJ in deutscher Zeit. Leer oder unlesbar ergibt null.
  function formatDate(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    return dateFormat.format(d);
  }

  function paragraph(text) {
    var p = document.createElement('p');
    p.className = 'cvz-card-placeholder-text';
    p.style.margin = '0 0 4px';
    p.textContent = text;
    return p;
  }

  // Liefert ein Element oder null, wenn es nichts (Verlässliches) anzuzeigen gibt.
  function renderLine(info) {
    if (!info || typeof info !== 'object') return null;

    var wrap = document.createElement('div');
    wrap.className = 'cvz-refresh-line';
    wrap.style.marginBottom = '12px';

    if (info.zustand === 'nie') {
      wrap.appendChild(paragraph('Noch nicht erstellt'));
      return wrap;
    }
    if (info.zustand !== 'ok' && info.zustand !== 'aufgeschoben') return null;

    var stand = formatDate(info.stand);
    if (!stand) return null;

    var parts = ['Stand: ' + stand];
    if (info.zustand === 'aufgeschoben') {
      parts.push('Aktualisierung steht aus');
    } else {
      var next = formatDate(info.naechste);
      if (next) parts.push('Nächste Aktualisierung: voraussichtlich ' + next);
    }
    wrap.appendChild(paragraph(parts.join(SEPARATOR)));
    wrap.appendChild(paragraph(SENTENCE));
    return wrap;
  }

  window.CVZRefreshNotice = { version: 1, formatDate: formatDate, renderLine: renderLine };
})();
