/**
 * Convertlyze - Status vor der ersten Messung (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/run-status.js
 *
 * Zweck (SPEC-050): Ein neu angelegtes Thema soll bis zur ersten Messung klar sagen, wie lange es ungefähr dauert und was als
 * Nächstes kommt, und keine Infos zu einem Durchlauf zeigen, den es noch nicht gibt.
 * - Wartebereich der Vorbereitung (Status "preparing"): Zeitspanne, nächster Schritt, Hinweis zur Themenliste, nach
 *   PREP_SLOW_MINUTES ein Zusatzhinweis.
 * - Regel für die Kopfkarte: Welche Status keine Durchlauf-Zeilen zeigen (hidesRunInfo) und die Statuszeile für wartende Themen.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js und vor prompt-review.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/run-status.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigen Tracker und Prüfschritt ihre bisherigen Texte.
 * Das Skript fragt keinen Server. Es liest nur Felder, die ein Thema schon liefert (status, collecting_started_at, created_at).
 */
(function () {
  'use strict';
  if (window._cvzRunStatusInit) return;
  window._cvzRunStatusInit = true;

  // Konfiguration
  var PREP_TYPICAL_TEXT = '2 bis 4 Minuten';
  var PREP_SLOW_MINUTES = 6;
  var STYLE_ID = 'cvz-run-status-style';
  // Status, in denen es noch keinen abgeschlossenen Durchlauf gibt. Die Kopfkarte zeigt dann keine Durchlauf-Zeilen.
  var NO_RUN_YET = { preparing: true, prompts_review: true, prep_error: true, collecting: true, analyzing: true, queued: true };

  function hidesRunInfo(status) {
    return Object.prototype.hasOwnProperty.call(NO_RUN_YET, status);
  }

  function queuedLine() {
    return 'Wartet auf einen freien Platz. Die Vorbereitung der Prompts startet automatisch, sobald einer frei ist.';
  }

  // Beginn der Vorbereitung. collecting_started_at wird beim Anlegen und beim Nachrücken aus der Warteschlange neu gesetzt,
  // created_at wäre bei einem nachgerückten Thema viel zu früh.
  function startedMs(topic) {
    var raw = topic && (topic.collecting_started_at || topic.created_at);
    var ms = raw ? new Date(raw).getTime() : NaN;
    return isNaN(ms) ? null : ms;
  }

  function isSlow(topic, nowMs) {
    var started = startedMs(topic);
    return started !== null && (nowMs - started) / 60000 >= PREP_SLOW_MINUTES;
  }

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '.cvz-rs-box { border-left: 3px solid var(--cvz-teal); padding: 16px 20px; margin: 0 0 16px; display: flex; flex-direction: column; gap: 8px; }' +
      '.cvz-rs-box .cvz-section-title { margin: 0; }' +
      '.cvz-rs-text { font-size: 15px; line-height: 1.5; margin: 0; color: var(--cvz-text); }' +
      '.cvz-rs-hint { font-size: 13px; line-height: 1.5; margin: 0; color: var(--cvz-text-muted); }';
    document.head.appendChild(style);
  }

  // Wartebereich der Vorbereitung. Gibt ein Element zurück, das der Tracker an die Stelle des Reports hängt.
  function prepareBox(topic) {
    addStyle();
    var box = document.createElement('div');
    box.className = 'cvz-card cvz-rs-box';
    box.setAttribute('role', 'status');
    box.setAttribute('data-cvz-prompt-review', '');
    var slow = isSlow(topic, Date.now());
    box.innerHTML =
      '<h3 class="cvz-section-title">Wir bereiten dein Thema vor</h3>' +
      '<p class="cvz-rs-text"><span class="cvz-spinner"></span>Das dauert meist ' + PREP_TYPICAL_TEXT + '. ' +
        'Du kannst diese Seite offen lassen, sie aktualisiert sich automatisch.</p>' +
      '<p class="cvz-rs-text">Danach prüfst du die Prompts, ergänzt bei Bedarf eigene und bestätigst. Erst dann startet die erste Messung.</p>' +
      '<p class="cvz-rs-hint">Schließt du die Seite, findest du das Thema danach in deiner Themenliste mit dem Hinweis „Prompts bestätigen“.</p>' +
      (slow ? '<p class="cvz-rs-text" data-rs-slow>Das dauert länger als üblich. Du kannst die Seite schließen und später wiederkommen.</p>' : '');
    return box;
  }

  // Statusbereich des ersten Durchlaufs (Status "collecting" und "analyzing"). Das Attribut data-cvz-run-status sagt dem Tracker,
  // dass hier kein Leerraum von der vorherigen, höheren Ansicht gehalten werden soll.
  var RUN_STEPS = {
    collecting: ['Schritt 1 von 2', 'Daten werden gesammelt (KI-Antworten, Keywords, Google-Rankings). Das kann mehrere Minuten dauern.'],
    analyzing: ['Schritt 2 von 2', 'Wettbewerber, Content-Lücken, Maßnahmenplan und Zusammenfassung werden erstellt.'],
  };

  function runBox(topic, status) {
    addStyle();
    var step = RUN_STEPS[status] || RUN_STEPS.collecting;
    var box = document.createElement('div');
    box.className = 'cvz-card cvz-rs-box';
    box.setAttribute('role', 'status');
    box.setAttribute('data-cvz-run-status', '');
    box.innerHTML =
      '<h3 class="cvz-section-title">Die erste Messung läuft</h3>' +
      '<p class="cvz-rs-text"><span class="cvz-spinner"></span><strong>' + step[0] + ':</strong> ' + step[1] + '</p>' +
      '<p class="cvz-rs-text">Du kannst die Seite schließen. Sobald die Messung durch ist, bekommst du eine E-Mail. ' +
        'Wenn du die Seite wieder öffnest, siehst du den Report.</p>';
    attachGame(box, topic);
    return box;
  }

  // Das Spiel (wait-game.js) ist ein Zusatz. Fehlt die Datei oder wirft sie einen Fehler, bleibt der Statusbereich ohne Spiel.
  function attachGame(box, topic) {
    try { if (window.CVZWaitGame && topic && topic.id) window.CVZWaitGame.attach(box, topic.id); } catch (e) { /* ohne Spiel weiter */ }
  }

  // Der erste Durchlauf ist fertig, aber jemand spielt noch: Der Report öffnet sich nicht von allein, im Spiel steht "Dein Report ist fertig."
  // und "Zum Report" öffnet ihn (SPEC-050, AK-27). Gibt null zurück, wenn der Report sofort erscheinen soll.
  function doneBox(topic, openReport) {
    try {
      var game = window.CVZWaitGame;
      if (!game || !topic || topic.status !== 'active' || !game.isActive(topic.id)) return null;
      addStyle();
      var box = document.createElement('div');
      box.className = 'cvz-card cvz-rs-box';
      box.setAttribute('role', 'status');
      box.setAttribute('data-cvz-run-status', '');
      box.innerHTML = '<h3 class="cvz-section-title">Die erste Messung ist fertig</h3>';
      if (!game.attach(box, topic.id)) return null;
      game.setReportReady(topic.id, openReport);
      return box;
    } catch (e) {
      return null;
    }
  }

  window.CVZRunStatus = {
    runBox: runBox,
    doneBox: doneBox,
    hidesRunInfo: hidesRunInfo,
    queuedLine: queuedLine,
    prepareBox: prepareBox,
    isSlow: isSlow,
    PREP_SLOW_MINUTES: PREP_SLOW_MINUTES,
  };
})();
