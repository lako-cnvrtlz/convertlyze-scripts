/**
 * Convertlyze - Zeitraum-Menü mit Kalender (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/period-filter.js
 *
 * Zweck: Presets (28, 90, 180 Tage, Seit Start), ein frei gewählter Zeitraum mit zwei Datumsfeldern,
 * der Schalter "Mit Zeitraum davor vergleichen" und eine Zeile, die beide Zeiträume ausschreibt.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/period-filter.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft CvzPeriodFilter.build beim Zeichnen auf.
 * Fehlt dieses Skript, zeigt der Tracker die bisherige Umschaltung (28, 90, 180 Tage, Seit Start).
 *
 * Auswahl (selection): { mode: 'preset' | 'since_start' | 'custom', days, from, to, compare }
 *   preset: days = 28, 90 oder 180. since_start: days = 0. custom: from und to als JJJJ-MM-TT.
 *   compare: true (Standard) vergleicht mit dem gleich langen Zeitraum davor.
 * Die Rechnung macht das Backend. Dieses Skript prüft die Eingabe vorab, damit niemand auf eine
 * Antwort warten muss, und zeigt an, was das Backend zurückgibt (period, compare_period, first_day).
 */
(function () {
  'use strict';
  if (window._cvzPeriodFilterInit) return;
  window._cvzPeriodFilterInit = true;

  // Konfiguration
  var TIME_ZONE = 'Europe/Berlin';
  var PRESETS = [28, 90, 180, 0];      // 0 = Seit Start
  var DEFAULT_DAYS = 28;
  var MIN_DAYS = 14;                   // wie im Backend (period_request.py)
  var MAX_DAYS = 365;
  // Ein Preset ist wählbar, wenn mindestens zwei Drittel seiner Tage Daten da sind (3 * Daten >= 2 * Tage).
  // Damit ist 90 Tage ab 60 Tagen Verlauf wählbar und 180 Tage ab 120 Tagen.
  var DATA_SHARE_NUM = 2;
  var DATA_SHARE_DEN = 3;
  var MONTHS = ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'];
  var TEXT = {
    label: 'Zeitraum',
    groupLabel: 'Zeitraum wählen',
    since: 'Seit Start',
    daysSuffix: ' Tage',
    custom: 'Benutzerdefiniert',
    from: 'Von',
    to: 'Bis',
    apply: 'Übernehmen',
    compare: 'Mit Zeitraum davor vergleichen',
    quickLastMonth: 'Letzter Kalendermonat',
    quickLast14: 'Letzte 14 Tage',
    tooLittleData: 'Zu wenig Daten für diesen Zeitraum.',
    needBoth: 'Bitte wähle Start und Ende des Zeitraums aus.',
    badDay: 'Bitte wähle gültige Tage aus.',
    endBeforeStart: 'Das Ende liegt vor dem Start des Zeitraums.',
    tooShort: 'Der Zeitraum muss mindestens ' + MIN_DAYS + ' Tage lang sein.',
    tooLong: 'Der Zeitraum darf höchstens ' + MAX_DAYS + ' Tage lang sein.',
    future: 'Der Zeitraum darf nicht in der Zukunft enden.',
    notAccepted: 'Der Server hat den gewählten Zeitraum nicht übernommen.',
  };

  var ui = { open: false, from: '', to: '', message: '' };

  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function isoOf(ms) { var d = new Date(ms); return d.getUTCFullYear() + '-' + pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); }

  // JJJJ-MM-TT in Millisekunden (UTC, 0 Uhr). Tage, die es nicht gibt (30. Februar), ergeben null.
  function parseDay(s) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(typeof s === 'string' ? s : '');
    if (!m) return null;
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3]);
    return isoOf(ms) === s ? ms : null;
  }

  function berlinToday() {
    return new Intl.DateTimeFormat('sv-SE', { timeZone: TIME_ZONE }).format(new Date());
  }

  // Tage mit Daten vom ersten Messtag bis heute, beide mitgezählt.
  function dataDays(firstDay, today) {
    var a = parseDay(firstDay), b = parseDay(today);
    return a === null || b === null ? 0 : Math.round((b - a) / 86400000) + 1;
  }

  function presetAvailable(days, firstDay, today) {
    if (days === 0 || !firstDay) return true;
    return dataDays(firstDay, today) * DATA_SHARE_DEN >= days * DATA_SHARE_NUM;
  }

  function validate(sel, firstDay, today) {
    function no(message) { return { ok: false, message: message }; }
    if (!sel || !sel.from || !sel.to) return no(TEXT.needBoth);
    var a = parseDay(sel.from), b = parseDay(sel.to);
    if (a === null || b === null) return no(TEXT.badDay);
    if (b < a) return no(TEXT.endBeforeStart);
    var days = Math.round((b - a) / 86400000) + 1;
    if (days < MIN_DAYS) return no(TEXT.tooShort);
    if (days > MAX_DAYS) return no(TEXT.tooLong);
    if (b > parseDay(today)) return no(TEXT.future);
    if (firstDay && a < parseDay(firstDay)) {
      var f = firstDay.split('-');
      return no('Der Zeitraum beginnt vor dem ersten Lauf des Themas (' + f[2] + '.' + f[1] + '.' + f[0] + ').');
    }
    return { ok: true, message: '' };
  }

  // Anfrage-Parameter für dashboard-data und prompt-stats. Der Standard (28 Tage mit Vergleich) schickt nichts,
  // damit ein Backend ohne die neuen Parameter genauso antwortet wie bisher. Vergleich aus heißt compare=none.
  function queryParams(sel) {
    var parts = [];
    if (sel.mode === 'custom') {
      parts.push('date_from=' + encodeURIComponent(sel.from), 'date_to=' + encodeURIComponent(sel.to));
    } else if (!(sel.mode === 'preset' && sel.days === DEFAULT_DAYS && sel.compare !== false)) {
      parts.push('window_days=' + (sel.mode === 'since_start' ? 0 : sel.days));
    }
    if (sel.compare === false) parts.push('compare=none');
    return parts.join('&');
  }

  // Werte für die Adresszeile (null entfernt den Parameter). Alte Links mit cvz_window bleiben gültig.
  function urlParams(sel) {
    var custom = sel.mode === 'custom';
    var win = null;
    if (sel.mode === 'since_start') win = 0;
    else if (sel.mode === 'preset' && sel.days !== DEFAULT_DAYS) win = sel.days;
    return {
      cvz_window: win,
      cvz_from: custom ? sel.from : null,
      cvz_to: custom ? sel.to : null,
      cvz_compare: sel.compare === false ? 'none' : null,
    };
  }

  // Auswahl aus der Adresse. Ohne gültigen Zeitraum und ohne Vergleichswahl: null (Standard gilt).
  function fromQuery(search) {
    var q = new URLSearchParams(search || '');
    var compare = q.get('cvz_compare') !== 'none';
    var from = q.get('cvz_from'), to = q.get('cvz_to');
    if (parseDay(from) !== null && parseDay(to) !== null) return { mode: 'custom', from: from, to: to, compare: compare };
    var w = q.get('cvz_window');
    var n = w !== null && /^\d+$/.test(w) ? parseInt(w, 10) : null;
    if (n !== null && PRESETS.indexOf(n) !== -1) {
      return { mode: n === 0 ? 'since_start' : 'preset', days: n, compare: compare };
    }
    return compare ? null : { mode: 'preset', days: DEFAULT_DAYS, compare: false };
  }

  // Schlüssel für Zwischenspeicher: gleicher Zeitraum und gleicher Vergleich ergeben denselben Schlüssel.
  function key(sel) {
    return [sel.mode, sel.days === undefined ? '' : sel.days, sel.from || '', sel.to || '', sel.compare === false ? 'n' : 'v'].join('|');
  }

  function dayLabel(iso, withMonth, withYear) {
    var p = iso.split('-');
    return parseInt(p[2], 10) + '.' + (withMonth ? ' ' + MONTHS[parseInt(p[1], 10) - 1] : '') + (withYear ? ' ' + p[0] : '');
  }

  function rangeLabel(from, to) {
    var f = from.split('-'), t = to.split('-');
    if (f[0] !== t[0]) return dayLabel(from, true, true) + ' bis ' + dayLabel(to, true, true);
    if (f[1] !== t[1]) return dayLabel(from, true, false) + ' bis ' + dayLabel(to, true, true);
    return dayLabel(from, false, false) + ' bis ' + dayLabel(to, true, true);
  }

  // "1. bis 14. Nov 2026 (14 Tage) vs. 18. bis 31. Okt 2026"
  function describe(period, comparePeriod) {
    var days = period.days;
    var text = rangeLabel(period.from, period.to) + ' (' + days + (days === 1 ? ' Tag' : TEXT.daysSuffix) + ')';
    return comparePeriod && comparePeriod.from ? text + ' vs. ' + rangeLabel(comparePeriod.from, comparePeriod.to) : text;
  }

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  function isActivePreset(sel, days) {
    return days === 0 ? sel.mode === 'since_start' : (sel.mode === 'preset' && sel.days === days);
  }

  function quickRange(kind, today) {
    var t = parseDay(today);
    if (kind === 'last-14') return { from: isoOf(t - 13 * 86400000), to: today };
    var d = new Date(t);
    var first = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1);
    var last = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 0);
    return { from: isoOf(first), to: isoOf(last) };
  }

  function setMessage(text) { ui.message = text || ''; }

  // opts: selection, firstDay, today, loading, loaded ({ period, compare_period, compare_notice } aus der Antwort),
  //       tip (fertiges Element mit Erklärtext, optional), onApply(selection)
  function build(opts) {
    var sel = Object.assign({ mode: 'preset', days: DEFAULT_DAYS, compare: true }, opts.selection || {});
    var today = opts.today || berlinToday();
    var firstDay = opts.firstDay || (opts.loaded && opts.loaded.first_day) || null;
    var loading = !!opts.loading;
    var root = el('div', 'cvz-channel-switch');
    root.setAttribute('data-cvz-period-filter', '');

    function apply(next) { if (typeof opts.onApply === 'function') opts.onApply(next); }

    function showMessage(text) {
      ui.message = text || '';
      var old = root.querySelector('[data-cvz-period-message]');
      if (!ui.message) { if (old) old.remove(); return; }
      if (!old) {
        old = el('span', 'cvz-window-note');
        old.setAttribute('data-cvz-period-message', '');
        old.setAttribute('role', 'alert');
        root.appendChild(old);
      }
      old.textContent = ui.message;
    }

    function paint() {
      while (root.firstChild) root.removeChild(root.firstChild);
      root.appendChild(el('span', 'cvz-channel-switch-label', TEXT.label));

      var group = el('div', 'cvz-channel-switch-group');
      group.setAttribute('role', 'radiogroup');
      group.setAttribute('aria-label', TEXT.groupLabel);
      PRESETS.forEach(function (days) {
        var active = isActivePreset(sel, days);
        var ok = presetAvailable(days, firstDay, today);
        var b = el('button', 'cvz-channel-btn' + (active ? ' cvz-channel-btn-active' : ''),
          days === 0 ? TEXT.since : days + TEXT.daysSuffix);
        b.type = 'button';
        b.setAttribute('data-cvz-period-preset', String(days));
        b.setAttribute('role', 'radio');
        b.setAttribute('aria-checked', active ? 'true' : 'false');
        if (!ok) { b.setAttribute('aria-disabled', 'true'); b.title = TEXT.tooLittleData; }
        b.disabled = loading || !ok;
        b.addEventListener('click', function () {
          if (active) return;
          ui.message = '';
          apply({ mode: days === 0 ? 'since_start' : 'preset', days: days, compare: sel.compare !== false });
        });
        group.appendChild(b);
      });
      var toggle = el('button', 'cvz-channel-btn' + (sel.mode === 'custom' ? ' cvz-channel-btn-active' : ''), TEXT.custom);
      toggle.type = 'button';
      toggle.setAttribute('data-cvz-period-custom-toggle', '');
      toggle.setAttribute('aria-expanded', ui.open ? 'true' : 'false');
      toggle.disabled = loading;
      toggle.addEventListener('click', function () { ui.open = !ui.open; paint(); });
      group.appendChild(toggle);
      root.appendChild(group);
      if (opts.tip) root.appendChild(opts.tip);

      var cmpLabel = el('label', 'cvz-window-note');
      var cmp = document.createElement('input');
      cmp.type = 'checkbox';
      cmp.checked = sel.compare !== false;
      cmp.disabled = loading;
      cmp.setAttribute('data-cvz-period-compare', '');
      cmp.addEventListener('change', function () {
        ui.message = '';
        apply(Object.assign({}, sel, { compare: cmp.checked }));
      });
      cmpLabel.appendChild(cmp);
      cmpLabel.appendChild(document.createTextNode(' ' + TEXT.compare));
      root.appendChild(cmpLabel);

      if (ui.open) paintCalendar();

      var loaded = opts.loaded;
      var period = loaded && loaded.period;
      if (period && period.from && period.to) {
        var line = el('span', 'cvz-window-note', describe(period, loaded.compare_period));
        line.setAttribute('data-cvz-period-line', '');
        root.appendChild(line);
        if (loaded.compare_notice) root.appendChild(el('span', 'cvz-window-note', loaded.compare_notice));
        var mismatch = sel.mode === 'custom' ? (period.from !== sel.from || period.to !== sel.to)
          : (sel.mode === 'preset' && period.days !== sel.days);
        if (!loading && mismatch) root.appendChild(el('span', 'cvz-window-note', TEXT.notAccepted));
      }
      showMessage(ui.message);
    }

    function paintCalendar() {
      var panel = el('div', 'cvz-channel-switch-group');
      panel.setAttribute('data-cvz-period-calendar', '');
      function field(text, attr, value) {
        var label = el('label', 'cvz-window-note', text + ' ');
        var input = document.createElement('input');
        input.type = 'date';
        input.value = value || '';
        input.max = today;
        if (firstDay) input.min = firstDay;
        input.disabled = loading;
        input.setAttribute(attr, '');
        label.appendChild(input);
        panel.appendChild(label);
        return input;
      }
      var fromIn = field(TEXT.from, 'data-cvz-period-from', ui.from || (sel.mode === 'custom' ? sel.from : ''));
      var toIn = field(TEXT.to, 'data-cvz-period-to', ui.to || (sel.mode === 'custom' ? sel.to : ''));
      [['last-month', TEXT.quickLastMonth], ['last-14', TEXT.quickLast14]].forEach(function (q) {
        var b = el('button', 'cvz-channel-btn', q[1]);
        b.type = 'button';
        b.setAttribute('data-cvz-period-quick', q[0]);
        b.disabled = loading;
        b.addEventListener('click', function () {
          var r = quickRange(q[0], today);
          fromIn.value = ui.from = r.from;
          toIn.value = ui.to = r.to;
        });
        panel.appendChild(b);
      });
      var ok = el('button', 'cvz-channel-btn', TEXT.apply);
      ok.type = 'button';
      ok.setAttribute('data-cvz-period-apply', '');
      ok.disabled = loading;
      ok.addEventListener('click', function () {
        ui.from = fromIn.value;
        ui.to = toIn.value;
        var next = { mode: 'custom', from: ui.from, to: ui.to, compare: sel.compare !== false };
        var check = validate(next, firstDay, today);
        if (!check.ok) { showMessage(check.message); return; }
        showMessage('');
        ui.open = false;
        apply(next);
      });
      panel.appendChild(ok);
      root.appendChild(panel);
    }

    paint();
    return root;
  }

  window.CvzPeriodFilter = {
    PRESETS: PRESETS, build: build, validate: validate, presetAvailable: presetAvailable, dataDays: dataDays,
    queryParams: queryParams, urlParams: urlParams, fromQuery: fromQuery, key: key, describe: describe,
    setMessage: setMessage, today: berlinToday,
  };
})();
