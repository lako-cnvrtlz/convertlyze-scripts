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
 * Fällt ein KI-System (ChatGPT, Gemini, Google) aus, liefert das Backend "provider_status" (je System: state,
 * next_attempt_at) und je Schritt "blocked_by". outageText und outageTimeWord machen daraus den Hinweis ohne Knopf.
 * Fehlt "provider_status" (altes Backend), bleiben die bisherigen Texte.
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

  var PROVIDER_LABELS = { chat_gpt: 'ChatGPT', gemini: 'Gemini', google_ai_overview: 'Google' };
  var NEAR_HOURS = 3;

  // Zeitangabe für die nächste Wiederholung, ohne Uhrzeit: "in den nächsten Stunden" (innerhalb von 3 Stunden),
  // "heute", "morgen" oder TT.MM.JJJJ. Ohne lesbaren Zeitpunkt null, dann steht keine Zusage im Text.
  function outageTimeWord(iso) {
    if (!iso) return null;
    var d = new Date(iso);
    if (isNaN(d.getTime())) return null;
    if (d.getTime() - Date.now() <= NEAR_HOURS * 3600000) return 'in den nächsten Stunden';
    return dayWord(iso);
  }

  function joinNames(names) {
    if (names.length <= 1) return names.join('');
    return names.slice(0, -1).join(', ') + ' und ' + names[names.length - 1];
  }

  // Namen der ausfallenden Systeme eines Schritts (entry.blocked_by), unbekannte Typen fallen weg.
  function outageNames(entry) {
    var list = (entry && Array.isArray(entry.blocked_by)) ? entry.blocked_by : [];
    return list.map(function (t) { return PROVIDER_LABELS[t]; }).filter(Boolean);
  }

  // Früheste Wiederholung über alle ausfallenden Systeme des Schritts (ISO-Zeit oder null).
  function outageNextAttempt(entry, providerStatus) {
    var earliest = null;
    ((entry && entry.blocked_by) || []).forEach(function (t) {
      var info = providerStatus && providerStatus[t];
      var d = info && info.next_attempt_at ? new Date(info.next_attempt_at) : null;
      if (d && !isNaN(d.getTime()) && (earliest === null || d < earliest)) earliest = d;
    });
    return earliest ? earliest.toISOString() : null;
  }

  // Hinweistext bei Ausfall eines KI-Systems, ohne Knopf. Null, wenn der Schritt nicht betroffen ist.
  // standIso: Stand des weiterhin angezeigten Ergebnisses, shownNames: Systeme, für die er noch gilt (beide optional).
  function outageText(entry, providerStatus, standIso, shownNames) {
    var names = outageNames(entry);
    if (!names.length) return null;
    var plural = names.length > 1;
    var text = entry.label + ': ' + joinNames(names) + (plural ? ' antworten' : ' antwortet') + ' zurzeit nicht.';
    var stand = formatDate(standIso);
    if (stand) {
      text += ' Angezeigt wird die Auswertung ' + (shownNames && shownNames.length ? 'für ' + joinNames(shownNames) + ' ' : '') +
        'vom ' + stand + '.';
    }
    return text + ' ' + catchUpText(entry, providerStatus);
  }

  // "Sobald Gemini wieder verfügbar ist, holen wir die Abfrage automatisch nach, voraussichtlich heute." Leer, wenn
  // der Schritt von keinem Ausfall betroffen ist.
  function catchUpText(entry, providerStatus) {
    var names = outageNames(entry);
    if (!names.length) return '';
    var plural = names.length > 1;
    var text = 'Sobald ' + joinNames(names) + (plural ? ' wieder verfügbar sind' : ' wieder verfügbar ist') +
      ', holen wir die Abfrage automatisch nach';
    var when = outageTimeWord(outageNextAttempt(entry, providerStatus));
    return text + (when ? ', voraussichtlich ' + when : '') + '.';
  }

  // Texte der Prompt-Ansicht für ein KI-System (id wie im Backend: chat_gpt, gemini): tab (Zeile im Reiter), hint
  // (Tooltip am Reiter, auch wenn schon Antworten vorliegen) und empty (leerer Antwortbereich). Null ohne Ausfall.
  function engineOutage(providerStatus, id, label, hasRuns) {
    var info = providerStatus && providerStatus[id];
    if (!info || info.state !== 'unavailable') return null;
    var when = outageTimeWord(info.next_attempt_at);
    return {
      tab: 'zurzeit nicht erreichbar',
      hint: label + ': zurzeit nicht erreichbar, wird nachgeholt, sobald wieder verfügbar.',
      empty: label + ' antwortet zurzeit nicht. Sobald ' + label + ' wieder verfügbar ist, fragen wir automatisch erneut ab' +
        (when ? ', voraussichtlich ' + when : '') + '.' + (hasRuns ? ' Deine bisherigen Antworten bleiben erhalten.' : ''),
    };
  }

  var VALUE_ENGINES = ['chat_gpt', 'gemini'];

  // Hinweis bei Zahlen, die nur aus einem Teil der KI-Systeme stammen (provider_status aus dem Backend). channel: 'all',
  // 'chat_gpt' oder 'gemini', wie der Kanalfilter des Trackers. Nur die gewählten Systeme zählen. Leerer Text ohne Ausfall
  // oder ohne provider_status (altes Backend). Warten nur einzelne Abfragen (scope "single"), steht "Einzelne ... Abfragen".
  function valuesNote(providerStatus, channel) {
    if (!providerStatus) return '';
    var engines = channel === 'all' ? VALUE_ENGINES : [channel];
    var down = engines.filter(function (id) { return providerStatus[id] && providerStatus[id].state === 'unavailable'; });
    if (!down.length) return '';
    var names = down.map(function (id) { return PROVIDER_LABELS[id]; });
    var onlySingle = down.every(function (id) { return providerStatus[id].scope === 'single'; });
    var next = null;
    down.forEach(function (id) {
      var d = providerStatus[id].next_attempt_at ? new Date(providerStatus[id].next_attempt_at) : null;
      if (d && !isNaN(d.getTime()) && (next === null || d < next)) next = d;
    });
    var when = outageTimeWord(next ? next.toISOString() : null);
    var plural = names.length > 1;
    var head = onlySingle
      ? 'Einzelne ' + joinNames(names) + '-Abfragen fehlen vorübergehend in diesen Werten.'
      : joinNames(names) + (plural ? ' fehlen' : ' fehlt') + ' vorübergehend in diesen Werten.';
    return head + ' Sobald ' + joinNames(names) + (plural ? ' wieder verfügbar sind' : ' wieder verfügbar ist') +
      ', holen wir ' + (onlySingle ? 'sie' : 'die Abfragen') + ' automatisch nach' + (when ? ', voraussichtlich ' + when : '') + '.';
  }

  // Hängt den Hinweis als Zeile an parent, wenn es einen gibt. Ohne Ausfall passiert nichts.
  function appendValuesNote(parent, providerStatus, channel) {
    var text = valuesNote(providerStatus, channel);
    if (!text || !parent) return;
    var p = document.createElement('p');
    p.className = 'cvz-thin-data-note';
    p.textContent = text;
    parent.appendChild(p);
  }

  var ENGINE_NAMES = { chatgpt: 'ChatGPT', gemini: 'Gemini' };

  function stepEntry(detail, step) {
    return ((detail && detail.step_status) || []).filter(function (e) { return e.step === step; })[0] || null;
  }

  // Hinweis für einen Schritt aus den Daten der Themenseite (detail). Null ohne provider_status (altes Backend),
  // ohne Ausfall oder für einen Schritt, der nicht betroffen ist. Läuft der Schritt gerade, gibt es keinen Hinweis.
  // Bei ai_knowledge nennt er auch die Systeme, für die das angezeigte Ergebnis noch gilt (alle außer engines_failed).
  function outageFor(detail, entry) {
    if (!detail || !entry || !detail.provider_status || entry.state === 'running') return null;
    var failed = (detail.ai_knowledge && detail.ai_knowledge.engines_failed) || [];
    var shown = entry.step !== 'ai_knowledge' || !failed.length ? [] :
      Object.keys(ENGINE_NAMES).filter(function (k) { return failed.indexOf(k) === -1; }).map(function (k) { return ENGINE_NAMES[k]; });
    var info = detail.refresh && detail.refresh[entry.step];
    return outageText(entry, detail.provider_status, info && info.stand, shown);
  }

  // Satz für die Zeile "Nicht alle Modelle ...": " Sobald ..." bei laufendem Ausfall, sonst leerer Text.
  function catchUpFor(detail, step) {
    var entry = stepEntry(detail, step);
    var text = entry && detail.provider_status ? catchUpText(entry, detail.provider_status) : '';
    return text ? ' ' + text : '';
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
    version: 6,
    silentText: silentText,
    outageText: outageText,
    outageFor: outageFor,
    engineOutage: engineOutage,
    valuesNote: valuesNote,
    appendValuesNote: appendValuesNote,
    catchUpFor: catchUpFor,
    catchUpText: catchUpText,
    outageNames: outageNames,
    outageTimeWord: outageTimeWord,
    outageNextAttempt: outageNextAttempt,
    formatDate: formatDate,
    renderLine: renderLine,
    failureText: failureText,
    retryLabel: RETRY_LABEL,
    runningLabel: RUNNING_LABEL,
  };
})();
