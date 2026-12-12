/**
 * Convertlyze - Lücken bei der Google-Prüfung nachholen (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/serp-gap.js
 *
 * Zweck: Fehlen nach einem Lauf Google-Ergebnisse zu einzelnen Keywords, steht im Tab Daten, Bereich Keywords, über der
 * Tabelle ein Hinweis mit der Zahl der fehlenden Keywords und einem Knopf "Fehlende nachholen". Der Knopf prüft nur die
 * fehlenden Keywords, nicht alle. Außerdem kennzeichnet cell() in der Spalte der eigenen Position, wie aktuell das Ergebnis
 * eines Keywords mit Lücke ist.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/serp-gap.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript oder liefert das Backend keinen Block serp_gap, zeigt der Tracker
 * weder Hinweis noch Knopf und die Spalte bleibt unverändert.
 *
 * API: window.CvzSerpGap
 *   render(gap, deps) -> Element mit Hinweis und Knopf, null ohne Lücke
 *       gap:  Block serp_gap aus GET /topics/{id} (missing, paused, catchable, total, run_at, running, can_catch_up, next_possible_at)
 *       deps: { topicId, apiFetch, onStarted(), onError(error), now() (nur für Tests) }
 *   cell(keywordRow, text, tip) -> { text, tip } für die Spalte der eigenen Position
 * Die Rechte und das Limit prüft der Server, der Knopf spiegelt nur seinen Stand.
 */
(function () {
  'use strict';
  if (window.CvzSerpGap) return;

  // Konfiguration
  var ENDPOINT = '/topics/{id}/serp-catchup';
  var TIME_ZONE = 'Europe/Berlin';
  var TEAL = 'var(--cvz-teal)';
  var PAUSE_TEXT = 'Google liefert für diese Suchanfrage seit mehreren Prüfungen kein Ergebnis. Nächster Versuch im Monatslauf.';

  function berlinParts(date) {
    var parts = new Intl.DateTimeFormat('de-DE', {
      timeZone: TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
    }).formatToParts(date);
    var out = {};
    parts.forEach(function (p) { out[p.type] = p.value; });
    return out;
  }

  function dateText(iso) {
    var date = new Date(iso);
    if (isNaN(date.getTime())) return '';
    var p = berlinParts(date);
    return p.day + '.' + p.month + '.' + p.year;
  }

  function limitText(iso, now) {
    var release = new Date(iso);
    if (isNaN(release.getTime())) return 'Gerade nicht möglich';
    var p = berlinParts(release), today = berlinParts(now);
    var clock = p.hour + ':' + p.minute;
    if (p.day === today.day && p.month === today.month && p.year === today.year) return 'Wieder möglich ab ' + clock + ' Uhr';
    return 'Wieder möglich am ' + p.day + '.' + p.month + '. ab ' + clock + ' Uhr';
  }

  function summaryText(gap) {
    var count = gap.total ? gap.missing + ' von ' + gap.total + ' Keywords' : gap.missing + ' Keywords';
    var when = gap.run_at ? dateText(gap.run_at) : '';
    return 'Bei ' + count + ' fehlt das Ergebnis der Google-Prüfung' + (when ? ' vom ' + when : '') + '.';
  }

  function buttonLabel(gap, now) {
    if (gap.running) return 'Aktualisierung läuft';
    if (gap.next_possible_at) return limitText(gap.next_possible_at, now);
    return 'Fehlende nachholen';
  }

  function render(gap, deps) {
    if (!gap || !gap.missing) return null;
    deps = deps || {};
    var now = (deps.now ? deps.now() : new Date());

    var box = document.createElement('div');
    box.className = 'cvz-serp-gap';
    box.style.cssText = 'margin:0 0 12px;padding:10px 12px;border:1px solid ' + TEAL + ';font-size:13px;line-height:1.5;';

    var text = document.createElement('p');
    text.style.cssText = 'margin:0;color:var(--cvz-text,inherit);';
    var sentence = summaryText(gap);
    if (gap.paused) sentence += ' ' + gap.paused + ' davon: ' + PAUSE_TEXT;
    text.textContent = sentence;
    box.appendChild(text);

    if (gap.catchable > 0) {
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'cvz-retry-btn';
      btn.style.cssText = 'margin-top:8px;';
      var locked = !gap.can_catch_up;
      btn.disabled = locked;
      btn.textContent = buttonLabel(gap, now);
      btn.addEventListener('click', function () {
        if (btn.disabled) return;
        btn.disabled = true;
        Promise.resolve()
          .then(function () { return deps.apiFetch(ENDPOINT.replace('{id}', encodeURIComponent(deps.topicId)), { method: 'POST' }); })
          .then(function () { if (deps.onStarted) deps.onStarted(); })
          .catch(function (error) {
            btn.disabled = false;
            if (deps.onError) deps.onError(error);
          });
      });
      box.appendChild(btn);
    }
    return box;
  }

  function cell(row, text, tip) {
    if (!row || !row.serp_failed_at) return { text: text, tip: tip };
    var stand = row.serp_checked_at ? dateText(row.serp_checked_at) : '';
    var out = stand ? text + ', Stand ' + stand : 'Noch nicht geprüft';
    if (row.serp_paused) return { text: out + ', pausiert', tip: (tip ? tip + ' ' : '') + PAUSE_TEXT };
    return { text: out, tip: tip };
  }

  window.CvzSerpGap = { render: render, cell: cell };
})();
