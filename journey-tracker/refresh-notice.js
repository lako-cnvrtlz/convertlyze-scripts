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
 *
 * Außerdem die Texte für den Fall, dass ein KI-System zurzeit nicht antwortet oder eine automatische Wiederholung
 * ansteht (holdText, blockedText, transientText, engineNote, label) für die Prompt-Ansicht (tabText, emptyText) und für Zahlen (missingNote, coverageMissing). Der Server entscheidet, wann das gilt
 * (Felder blocked_by und next_retry_at im Schritt-Status, provider_status im Thema). Hier wird nur formuliert.
 * Die Texte nennen keine Uhrzeit und kein Datum der Wiederholung.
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

  // Namen der KI-Systeme für Nutzertexte. Der KI-Wissens-Check schreibt "chatgpt", der Server "chat_gpt".
  var LABELS = { chatgpt: 'ChatGPT', chat_gpt: 'ChatGPT', gemini: 'Gemini', google_ai_overview: 'Google' };
  var WHEN_BACK = 'sobald der Dienst wieder verfügbar ist';
  // Der Knopf ist während der Pause ausgeblendet. Ohne diesen Satz wirkt er verschwunden.
  var RESTART_HINT = 'Der Knopf zum Neustart erscheint wieder, sobald der Dienst verfügbar ist. Lade die Seite dafür in ein paar Minuten neu.';

  // Anzeigename oder null, wenn die Kennung unbekannt ist. Unbekanntes kommt nie in einen Text.
  function label(id) {
    return Object.prototype.hasOwnProperty.call(LABELS, id) ? LABELS[id] : null;
  }

  function names(ids) {
    var out = [];
    (Array.isArray(ids) ? ids : []).forEach(function (id) {
      var l = label(id);
      if (l && out.indexOf(l) === -1) out.push(l);
    });
    return out;
  }

  // "Gemini antwortet zurzeit nicht." oder "ChatGPT und Gemini antworten zurzeit nicht."
  function joinNames(list) {
    return list.length > 1 ? list.slice(0, -1).join(', ') + ' und ' + list[list.length - 1] : list[0];
  }

  function silentSentence(list) {
    return joinNames(list) + (list.length > 1 ? ' antworten' : ' antwortet') + ' zurzeit nicht.';
  }

  // Schritt ohne Knopf, weil ein KI-System pausiert. Null, wenn nichts Bekanntes blockiert. Die Zusage steht nur,
  // wenn der Server eine Wiederholung plant (next_retry_at), sonst "Wir wurden informiert."
  function blockedText(entry, standIso, failedIds) {
    var list = names(entry && entry.blocked_by);
    if (!list.length) return null;
    var text = entry.label + ': ' + silentSentence(list);
    var stand = formatDate(standIso);
    var tried = formatDate(entry.last_attempt_at);
    // Sonst hält man das ältere Ergebnis für das des letzten Versuchs.
    if (stand && tried && tried !== stand) text += ' Der Versuch vom ' + tried + ' hat kein neues Ergebnis gebracht.';
    // Fehlen dem angezeigten KI-Wissens-Check Systeme (engines_failed), gilt die Auswertung nur für die übrigen.
    var shown = Array.isArray(failedIds) && failedIds.length ? names(['chatgpt', 'gemini'].filter(function (id) { return failedIds.indexOf(id) === -1; })) : [];
    if (stand) text += ' Angezeigt wird die Auswertung' + (shown.length ? ' für ' + joinNames(shown) : '') + ' vom ' + stand + '.';
    return text + (entry.next_retry_at ? ' Wir holen es automatisch nach, ' + WHEN_BACK + '.' : ' ' + RESTART_HINT + ' Wir wurden informiert.');
  }

  // Vorübergehender Fehler, die automatische Wiederholung steht an: kein Knopf, keine Zeitangabe.
  function transientText(entry) {
    return entry.label + ': Das hat diesmal nicht geklappt. Wir versuchen es automatisch erneut.';
  }

  // Text für einen fehlgeschlagenen Schritt mit Knopf, wenn ein Neustart von Hand nichts bringt. Null heißt: Knopf wie bisher.
  function holdText(entry, standIso, failedIds) {
    if (!entry || entry.state !== 'failed' || entry.retryable === false) return null;
    return blockedText(entry, standIso, failedIds) || (entry.next_retry_at ? transientText(entry) : null);
  }

  // Zusatz für die Zeile "Nicht alle Modelle konnten vollständig abgefragt werden". providerStatus: Feld des Servers,
  // failedIds: engines_failed des KI-Wissens-Checks, promise: ob eine Wiederholung ansteht. Null, wenn nichts zu sagen ist.
  function engineNote(providerStatus, failedIds, promise) {
    if (!providerStatus || typeof providerStatus !== 'object') return null;
    var down = downNames(providerStatus, failedIds);
    if (!down.length) return null;
    var text = silentSentence(down);
    return promise ? text + ' Wir holen es automatisch nach, ' + WHEN_BACK + '.' : text;
  }

  function entryOf(providerStatus, id) {
    var key = id === 'chatgpt' ? 'chat_gpt' : id;
    var s = providerStatus && typeof providerStatus === 'object' && Object.prototype.hasOwnProperty.call(providerStatus, key) ? providerStatus[key] : null;
    return !!s && s.state === 'unavailable' && label(id) !== null ? s : null;
  }

  // Ausfall des ganzen Systems (scope "all"). Fehlt scope (älteres Backend), gilt "all".
  function isDown(providerStatus, id) {
    var s = entryOf(providerStatus, id);
    return !!s && s.scope !== 'single';
  }

  // Nur einzelne Abfragen warten (scope "single"). Das betrifft allein die Zahlen (SPEC-027 AK-25).
  function isSingle(providerStatus, id) {
    var s = entryOf(providerStatus, id);
    return !!s && s.scope === 'single';
  }

  // Namen der pausierten Systeme unter den angegebenen Kennungen (ChatGPT, Gemini, Google), ohne Doppelte.
  function downNames(providerStatus, ids) {
    return names((Array.isArray(ids) ? ids : []).filter(function (id) { return isDown(providerStatus, id); }));
  }

  function verb(list, one, many) { return list.length > 1 ? many : one; }

  // Hinweis beim Abschnitt, wenn Werte eines KI-Systems aus der Auswahl fehlen, weil es pausiert. Sonst null.
  function missingNote(providerStatus, ids) {
    var list = downNames(providerStatus, ids);
    if (!list.length) {
      var some = names((Array.isArray(ids) ? ids : []).filter(function (id) { return isSingle(providerStatus, id); }));
      return some.length ? 'Einzelne ' + some.join('- und ') + '-Abfragen fehlen vorübergehend in diesen Werten. Sie werden automatisch nachgeholt, ' + WHEN_BACK + '.' : null;
    }
    return joinNames(list) + verb(list, ' fehlt', ' fehlen') + ' vorübergehend in diesen Werten. Die Abfragen werden automatisch nachgeholt, ' + WHEN_BACK + '.';
  }

  // Zusatz der Abdeckungszeile des KI-Wissens-Checks für Systeme ohne Abdeckung. Sonst null.
  function coverageMissing(providerStatus, ids) {
    var list = downNames(providerStatus, ids);
    return list.length ? joinNames(list) + verb(list, ' fehlt', ' fehlen') + ' vorübergehend' : null;
  }

  // Untertext des Reiters in der Prompt-Ansicht. base: der bisherige Text. Ohne Antwort im Zeitraum ersetzt der Hinweis ihn,
  // mit Antworten bleibt er und der Hinweis kommt dazu (die Antworten bleiben bedienbar).
  function tabText(providerStatus, id, windowRuns, base) {
    if (!isDown(providerStatus, id)) return base;
    return windowRuns > 0 ? base + ', zurzeit nicht erreichbar' : 'zurzeit nicht erreichbar, wird nachgeholt';
  }

  // Text im leeren Antwortbereich, oder null, wenn das System nicht pausiert.
  function emptyText(providerStatus, id) {
    if (!isDown(providerStatus, id)) return null;
    return label(id) + ' antwortet zurzeit nicht. Wir fragen automatisch erneut ab, ' + WHEN_BACK + '.';
  }

  window.CVZRefreshNotice = {
    version: 7,
    missingNote: missingNote,
    coverageMissing: coverageMissing,
    tabText: tabText,
    emptyText: emptyText,
    label: label,
    holdText: holdText,
    blockedText: blockedText,
    transientText: transientText,
    engineNote: engineNote,
    silentText: silentText,
    formatDate: formatDate,
    renderLine: renderLine,
    failureText: failureText,
    retryLabel: RETRY_LABEL,
    runningLabel: RUNNING_LABEL,
  };
})();
