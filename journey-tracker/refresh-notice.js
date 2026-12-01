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
 *
 * Zusätzlich liefert es die Texte für den Hinweis bei einer fehlgeschlagenen oder laufenden Aktualisierung
 * (failureText, RETRY_LABEL, RUNNING_LABEL) und für Schritte ohne Knopf (silentText). Den Hinweis selbst zeichnet
 * renderStepNotice im Tracker.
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
  var RETRY_LABEL = 'Erneut starten';
  var RUNNING_LABEL = 'Aktualisierung läuft';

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

  // Text bei fehlgeschlagener Aktualisierung. failedIso: Zeitpunkt des Versuchs, standIso: Stand des weiterhin
  // angezeigten Ergebnisses (kann fehlen). Ist der Zeitpunkt des Versuchs unlesbar, gibt es keinen Text (null).
  function failureText(failedIso, standIso) {
    var failed = formatDate(failedIso);
    if (!failed) return null;
    var text = 'Die Aktualisierung vom ' + failed + ' ist fehlgeschlagen.';
    var stand = formatDate(standIso);
    if (stand) text += ' Angezeigt wird der Stand vom ' + stand + '.';
    return text;
  }

  var dayFormat = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

  // Tag in deutscher Zeit als fortlaufende Zahl, damit "heute" und "morgen" nicht von der Uhrzeit abhängen.
  function dayNumber(date) {
    var p = dayFormat.format(date).split('-');
    return Date.UTC(+p[0], +p[1] - 1, +p[2]) / 86400000;
  }

  // "heute", "morgen" oder TT.MM.JJJJ, ohne Uhrzeit. Ein überfälliger Termin heißt heute. Leer oder unlesbar ergibt null.
  function dayWord(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    var diff = dayNumber(d) - dayNumber(new Date(Date.now()));
    return diff <= 0 ? 'heute' : diff === 1 ? 'morgen' : dateFormat.format(d);
  }

  // Text für einen fehlgeschlagenen Schritt ohne Knopf (entry aus step_status). Mit Datum der nächsten Wiederholung,
  // sonst "Wir wurden informiert", aber nur, wenn der Cron den Schritt überwacht (auto_retry). Sonst ohne Zusage.
  // Die Rohmeldung des Servers steht nie im Text.
  function silentText(entry) {
    var day = dayWord(entry.next_retry_at);
    if (day) return entry.label + ': Das hat diesmal nicht geklappt. Wir versuchen es automatisch erneut, voraussichtlich ' + day + '.';
    return entry.label + ': Das hat nicht geklappt.' + (entry.auto_retry === true ? ' Wir wurden informiert.' : '');
  }

  window.CVZRefreshNotice = {
    version: 3,
    silentText: silentText,
    formatDate: formatDate,
    renderLine: renderLine,
    failureText: failureText,
    retryLabel: RETRY_LABEL,
    runningLabel: RUNNING_LABEL,
  };
})();
