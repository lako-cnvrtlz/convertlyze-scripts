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
 *   compare: true vergleicht mit dem gleich langen Zeitraum davor. Ohne Angabe oder false gibt es keinen Vergleich (Standard).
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
    tooLittleShort: 'zu wenig Daten',
    noCompare: 'Ohne Vergleich',
    needBoth: 'Bitte wähle Start und Ende des Zeitraums aus.',
    badDay: 'Bitte wähle gültige Tage aus.',
    endBeforeStart: 'Das Ende liegt vor dem Start des Zeitraums.',
    tooShort: 'Der Zeitraum muss mindestens ' + MIN_DAYS + ' Tage lang sein.',
    tooLong: 'Der Zeitraum darf höchstens ' + MAX_DAYS + ' Tage lang sein.',
    future: 'Der Zeitraum darf nicht in der Zukunft enden.',
    notAccepted: 'Der Server hat den gewählten Zeitraum nicht übernommen.',
    barPeriod: 'Zeitraum: ',
    barCompare: 'Vergleich: ',
    barLoading: ' (lädt)',
    compareOff: 'aus',
    compareNone: 'nicht möglich',
    needData: 'Frei wählbar, sobald die Daten geladen sind.',
  };

  // Blöcke, die dem gewählten Zeitraum nicht folgen, und das Zeitfenster, das sie heute rechnen (belegt im Code, SPEC-013 T6).
  // Wird ein Block auf den gewählten Zeitraum umgestellt, fliegt sein Schlüssel hier und der Aufruf im Tracker gemeinsam raus.
  var FIXED_BLOCKS = {
    gsc_daten: 'die letzten 90 Tage',
    quellen_uebersicht: 'die letzten 30 Tage',
    prompt_tabelle: 'die letzten 28 Tage',
    ai_overview: 'die letzte Google-Prüfung der Keywords',
  };

  // Blöcke ohne Zeitbezug: Sie zeigen den Stand des letzten Monatslaufs. Der Tooltip an der Überschrift sagt, wie und wann
  // die Daten entstehen (SPEC-013 AK-19). Der Tab Daten zeigt "zuletzt aktualisiert" und "Nächster Durchlauf" ohnehin.
  var STAND_TIPS = {
    keywords: 'So entstehen die Keywords: Der Monatslauf geht vom Seed-Keyword des Themas aus und holt verwandte Keywords mit Suchvolumen von DataForSEO, bei zu wenig Volumen kommen weitere Vorschläge dazu. Eine KI sortiert nicht passende Keywords aus. Die Google-Position kommt aus einer Prüfung der Suchergebnisse für die wichtigsten Keywords. Der Monatslauf startet automatisch etwa alle 30 Tage, oben stehen der letzte und der nächste Termin. Die Tabelle zeigt immer den Stand des letzten Laufs und folgt dem gewählten Zeitraum nicht.',
    fragen: 'So entstehen die Fragen: Der Monatslauf liest aus den Google-Suchergebnissen der wichtigsten Keywords den Bereich People Also Ask und klappt die ersten Fragen auf, um Folgefragen zu sehen. Für Phasen mit zu wenigen Treffern kommen KI-Vorschläge dazu. Der Monatslauf startet automatisch etwa alle 30 Tage, oben stehen der letzte und der nächste Termin. Die Liste zeigt immer den Stand des letzten Laufs und folgt dem gewählten Zeitraum nicht.',
  };

  var ui = { open: false, from: '', to: '', message: '' };
  var current = null;   // zuletzt gezeichnetes Menü (für Klick daneben und Escape)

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

  // Anfrage-Parameter für dashboard-data und prompt-stats. 28 Tage mit Vergleich schickt nichts: Das Backend liefert dann den
  // vorberechneten Stand samt Vergleich, ein altes Backend antwortet wie bisher. Ohne Vergleich (Standard) heißt compare=none.
  function queryParams(sel) {
    var parts = [];
    if (sel.mode === 'custom') {
      parts.push('date_from=' + encodeURIComponent(sel.from), 'date_to=' + encodeURIComponent(sel.to));
    } else if (!(sel.mode === 'preset' && sel.days === DEFAULT_DAYS && sel.compare === true)) {
      parts.push('window_days=' + (sel.mode === 'since_start' ? 0 : sel.days));
    }
    if (sel.compare !== true) parts.push('compare=none');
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
      cvz_compare: sel.compare === true ? 'previous' : null,
    };
  }

  // Auswahl aus der Adresse. Ohne gültigen Zeitraum und ohne Vergleich: null (Standard gilt).
  function fromQuery(search) {
    var q = new URLSearchParams(search || '');
    var compare = q.get('cvz_compare') === 'previous';
    var from = q.get('cvz_from'), to = q.get('cvz_to');
    if (parseDay(from) !== null && parseDay(to) !== null) return { mode: 'custom', from: from, to: to, compare: compare };
    var w = q.get('cvz_window');
    var n = w !== null && /^\d+$/.test(w) ? parseInt(w, 10) : null;
    if (n !== null && PRESETS.indexOf(n) !== -1) {
      return { mode: n === 0 ? 'since_start' : 'preset', days: n, compare: compare };
    }
    return compare ? { mode: 'preset', days: DEFAULT_DAYS, compare: true } : null;
  }

  // Schlüssel für Zwischenspeicher: gleicher Zeitraum und gleicher Vergleich ergeben denselben Schlüssel.
  function key(sel) {
    return [sel.mode, sel.days === undefined ? '' : sel.days, sel.from || '', sel.to || '', sel.compare === true ? 'v' : 'n'].join('|');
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

  // Aussehen: eingeklapptes Menü wie bei Analytics, die Auswahl öffnet sich als Fläche unter dem Knopf. Nur Variablen
  // des Trackers (#cvz-visibility-app), keine neuen Farben und keine runden Ecken.
  var STYLE_ID = 'cvz-period-filter-styles';
  var CSS = [
    // Die Leiste füllt die Breite und steht links, auch wenn der Container Kinder mittig setzt. Eigener Klassenname, weil die
    // Website schon eine Klasse "cvz-pf" hat (Spalte, mittig), die sonst auf die Leiste wirkt.
    '.cvz-channel-switch.cvz-period-bar { width: 100%; box-sizing: border-box; flex-direction: row; justify-content: flex-start; text-align: left; }',
    '.cvz-pf-head { display: flex; flex: 0 0 auto; flex-wrap: nowrap; align-items: center; gap: 0; max-width: 100%; }',
    '.cvz-pf-head .cvz-channel-switch-label { flex: 0 0 auto; width: auto; }',
    '.cvz-pf-anchor { position: relative; flex: 0 1 auto; min-width: 0; max-width: 100%; }',
    '.cvz-pf-trigger { display: flex; align-items: center; gap: 10px; max-width: 100%; box-sizing: border-box; text-align: left; font-family: "Geist", sans-serif; font-size: 13px; padding: 7px 12px; background: transparent; color: var(--cvz-text); border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-pf-value { display: flex; flex-direction: column; gap: 2px; min-width: 0; text-align: left; }',
    '.cvz-pf-vs { font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-pf-trigger:hover { border-color: var(--cvz-teal); }',
    '.cvz-pf-trigger:disabled { opacity: .5; cursor: default; }',
    '.cvz-pf-trigger::after { content: ""; flex: none; margin-left: auto; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 5px solid currentColor; }',
    '.cvz-pf-trigger[aria-expanded="true"]::after { transform: rotate(180deg); }',
    '.cvz-pf-panel { position: absolute; z-index: 60; top: 100%; left: 0; margin-top: 4px; box-sizing: border-box; width: 320px; max-width: calc(100vw - 32px); padding: 8px 0 12px; background: var(--cvz-navy-raised); border: 1px solid var(--cvz-border); }',
    '.cvz-pf-panel[hidden] { display: none; }',
    '.cvz-pf-item { display: flex; justify-content: space-between; gap: 8px; width: 100%; box-sizing: border-box; text-align: left; font-family: "Geist", sans-serif; font-size: 13px; padding: 8px 14px; background: transparent; color: var(--cvz-text-muted); border: none; cursor: pointer; }',
    '.cvz-pf-item:hover:not(:disabled) { color: var(--cvz-text); background: var(--cvz-navy); }',
    '.cvz-pf-item[aria-checked="true"] { color: var(--cvz-navy); background: var(--cvz-teal); font-weight: 600; }',
    '.cvz-pf-item:disabled { opacity: .5; cursor: default; }',
    '.cvz-pf-item:focus-visible, .cvz-pf-trigger:focus-visible, .cvz-pf-btn:focus-visible { outline: 1px solid var(--cvz-teal); outline-offset: -1px; }',
    '.cvz-pf-section { margin: 8px 0 0; padding: 10px 14px 0; border-top: 1px solid var(--cvz-border); }',
    '.cvz-pf-heading { margin: 0 0 8px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--cvz-text-muted); }',
    '.cvz-pf-dates { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }',
    '.cvz-pf-field { display: flex; flex-direction: column; gap: 4px; min-width: 0; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-pf-field input { width: 100%; min-width: 0; box-sizing: border-box; font-family: "Geist", sans-serif; font-size: 13px; padding: 6px 8px; color: var(--cvz-text); background: var(--cvz-navy); border: 1px solid var(--cvz-border); color-scheme: dark; }',
    '.cvz-pf-field input:focus-visible { outline: 1px solid var(--cvz-teal); outline-offset: 0; }',
    '.cvz-pf-row { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }',
    '.cvz-pf-btn { font-family: "Geist", sans-serif; font-size: 12px; padding: 6px 10px; background: transparent; color: var(--cvz-text-muted); border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-pf-btn:hover:not(:disabled) { color: var(--cvz-text); border-color: var(--cvz-teal); }',
    '.cvz-pf-btn:disabled { opacity: .5; cursor: default; }',
    '.cvz-pf-apply { color: var(--cvz-navy); background: var(--cvz-teal); border-color: var(--cvz-teal); font-weight: 600; }',
    '.cvz-pf-apply:hover:not(:disabled) { color: var(--cvz-navy); }',
    '.cvz-pf-compare { display: flex; align-items: center; gap: 8px; font-size: 13px; color: var(--cvz-text); cursor: pointer; }',
    '.cvz-pf-compare input { accent-color: var(--cvz-teal); }',
    '.cvz-pf-message { display: block; margin-top: 8px; font-size: 12px; color: var(--cvz-red); }',
    '.cvz-pf-btn { white-space: nowrap; }',
    '.cvz-pf-lines { display: flex; flex-direction: column; gap: 2px; flex: 1 1 auto; min-width: 0; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-pf-fixed-note { margin: 4px 0 8px; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-pf-no-compare { font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-pf-field input { min-height: 40px; text-align: left; }',
    // Smartphone: Zeile über die ganze Breite, linksbündig. Die Auswahl ist so breit wie der Knopf, die Datumsfelder stehen
    // untereinander (Schrift 16 px, damit iOS nicht hineinzoomt) und der Zeitraum ist sofort lesbar.
    '@media (max-width: 600px) {',
    '  .cvz-channel-switch.cvz-period-bar { width: 100%; box-sizing: border-box; flex-direction: row; justify-content: flex-start; align-items: flex-start; text-align: left; }',
    '  .cvz-pf-head { flex: 1 1 100%; }',
    '  .cvz-pf-anchor { flex: 1 1 100%; width: 100%; }',
    '  .cvz-pf-lines { flex: 1 1 100%; }',
    '  .cvz-pf-trigger { width: 100%; font-size: 15px; padding: 10px 12px; }',
    '  .cvz-pf-panel { width: 100%; max-width: none; }',
    '  .cvz-pf-item { font-size: 15px; padding: 11px 14px; }',
    '  .cvz-pf-dates { grid-template-columns: 1fr; gap: 10px; }',
    '  .cvz-pf-field { font-size: 12px; }',
    '  .cvz-pf-field input { font-size: 16px; padding: 8px 10px; }',
    '  .cvz-pf-row .cvz-pf-btn { flex: 1 1 auto; font-size: 13px; padding: 9px 10px; }',
    '  .cvz-pf-apply { flex-basis: 100%; }',
    '}',
  ].join('\n');

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = CSS;
    document.head.appendChild(st);
  }

  function el(tag, className, text) {
    var e = document.createElement(tag);
    if (className) e.className = className;
    if (text !== undefined) e.textContent = text;
    return e;
  }

  // Hinweis für einen Block mit festem Zeitraum. windowText ersetzt das Standardfenster (der Block weiß es manchmal erst
  // aus den Daten). Unbekannter Schlüssel: null, damit kein falscher Hinweis entsteht.
  function fixedNote(key, windowText) {
    if (!FIXED_BLOCKS[key]) return null;
    injectStyles();
    var p = el('p', 'cvz-pf-fixed-note', 'Gilt für ' + (windowText || FIXED_BLOCKS[key]) + ', unabhängig vom Zeitraum oben.');
    p.setAttribute('data-cvz-fixed-note', key);
    return p;
  }

  // Welcher Block im Tab Übersicht, Journey, Wettbewerb und Maßnahmen wie mit dem Vergleich umgeht (SPEC-013 AK-10, Tabelle in
  // Abschnitt 4 der Spec). changes: Veränderungswerte (changeHtml), none: Kennzeichnung "Ohne Vergleich", hint: der Hinweis aus
  // SPEC-006 genügt, weil der Block dem Zeitraum nicht folgt.
  var COMPARE_BLOCKS = [
    { key: 'overview_kpis', mode: 'changes', label: 'Übersicht: Kennzahlen und Bewegungen' },
    { key: 'journey_trend', mode: 'changes', label: 'Journey: Trend-Abzeichen, Sichtbarkeitsfeld' },
    { key: 'rolling', mode: 'changes', label: 'Gleitende Auswertung (Verlauf)' },
    { key: 'weg_in_die_antwort', mode: 'changes', label: 'Euer Weg in die Antwort' },
    { key: 'markentabelle', mode: 'changes', label: 'Markentabelle (Marken je Phase und Kanal)' },
    { key: 'quellen_matrix', mode: 'changes', label: 'Quellen-Matrix' },
    { key: 'wettbewerb', mode: 'changes', label: 'Wettbewerb' },
    { key: 'massnahmenplan', mode: 'hint', label: 'Maßnahmenplan' },
    { key: 'ki_wissens_check', mode: 'hint', label: 'KI-Wissens-Check' },
  ];

  function pct(v) { return typeof v === 'number' && isFinite(v) ? String(Math.round(v * 10) / 10).replace('.', ',') + ' %' : null; }

  // Veränderung zum Vergleichszeitraum für eine Zeile (SPEC-013 AK-11): Pfeil und Prozentpunkte, bei zu wenigen Antworten
  // "zu wenig Daten" ohne Pfeil. entry kommt aus period_changes (Backend, period_compare.py). Ohne Eintrag: leer.
  function changeHtml(entry) {
    if (!entry || typeof entry !== 'object') return '';
    var base = 'cvz-journey-channel-delta ';
    var now = pct(entry.rate) || 'unbekannt', before = pct(entry.previous_rate) || 'unbekannt';
    var delta = entry.delta_pp;
    var known = (entry.trend === 'up' || entry.trend === 'down' || entry.trend === 'stable') && typeof delta === 'number' && isFinite(delta);
    var n = Number(entry.n) || 0, pn = Number(entry.previous_n) || 0;
    if (!known) {
      return '<span class="' + base + 'cvz-delta-flat" title="Im Vergleichszeitraum liegen noch zu wenige Antworten vor (jetzt ' + n + ', davor ' + pn + ').">' +
        TEXT.tooLittleShort + '</span>';
    }
    var d = Math.round(delta);
    var arrow = entry.trend === 'up' ? '▲' : entry.trend === 'down' ? '▼' : '→';
    var cls = entry.trend === 'up' ? 'cvz-delta-up' : entry.trend === 'down' ? 'cvz-delta-down' : 'cvz-delta-flat';
    var tip = 'Vorher: ' + before + ' bei ' + pn + ' Antworten, jetzt: ' + now + ' bei ' + n + ' Antworten.' +
      (entry.trend === 'stable' ? ' Die Veränderung liegt im Rahmen der normalen Schwankung.' : '');
    return '<span class="' + base + cls + '" title="' + tip + '">' + arrow + ' ' + (d > 0 ? '+' : '') + d + ' Pp</span>';
  }

  // Kennzeichnung für einen Block, der bei eingeschaltetem Vergleich keine Veränderungswerte hat (AK-10).
  function noCompareHtml() {
    injectStyles();
    return '<span class="cvz-pf-no-compare">' + TEXT.noCompare + '</span>';
  }

  // Text für den Tooltip eines Blocks ohne Zeitbezug. Unbekannter Schlüssel: null.
  function standText(key) { return STAND_TIPS[key] || null; }

  function isActivePreset(sel, days) {
    return days === 0 ? sel.mode === 'since_start' : (sel.mode === 'preset' && sel.days === days);
  }

  function selectionLabel(sel) {
    if (sel.mode === 'custom') return rangeLabel(sel.from, sel.to);
    return sel.mode === 'since_start' ? TEXT.since : sel.days + TEXT.daysSuffix;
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

  // Beschriftung für einen frei gewählten Zeitraum, passend zu den Formen im Tracker (SPAN_FORMS in journeyagentapp.js):
  // Statt "letzte 28 Tage" steht der Datumsbereich. Bei Presets null, dann gelten die Tage.
  function span(period, form) {
    if (!period || period.mode !== 'custom' || !period.from || !period.to) return null;
    var range = rangeLabel(period.from, period.to);
    var forms = {
      last: range, Last: range, plain: range, inLast: 'im Zeitraum ' + range, InLast: 'Im Zeitraum ' + range,
      ofLast: 'des Zeitraums ' + range, prev: 'dem Zeitraum davor',
    };
    return forms[form] || null;
  }

  // Klick daneben und Escape schließen die Auswahl. Ein Handler für alle Zeichnungen, er gilt dem zuletzt gebauten Menü.
  document.addEventListener('click', function (e) {
    if (current && ui.open && !current.root.contains(e.target)) { ui.open = false; current.sync(); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && current && ui.open) { ui.open = false; current.sync(); current.trigger.focus(); }
  });

  // opts: selection, firstDay, today, loading, loaded ({ period, compare_period, compare_notice } aus der Antwort),
  //       tip (fertiges Element mit Erklärtext, optional), note (Hinweis der Seite als Text, optional), onApply(selection)
  function build(opts) {
    injectStyles();
    var sel = Object.assign({ mode: 'preset', days: DEFAULT_DAYS, compare: false }, opts.selection || {});
    var today = opts.today || berlinToday();
    var firstDay = opts.firstDay || (opts.loaded && opts.loaded.first_day) || null;
    var loading = !!opts.loading;
    var loaded = opts.loaded;
    var period = loaded && loaded.period && loaded.period.from && loaded.period.to ? loaded.period : null;
    function apply(next) { if (typeof opts.onApply === 'function') opts.onApply(next); }

    var root = el('div', 'cvz-channel-switch cvz-period-bar');
    root.setAttribute('data-cvz-period-filter', '');
    // Beschriftung und Fragezeichen bilden einen Block. So kann der Umbruch der Leiste sie nicht trennen: Auf dem Smartphone
    // füllt der Block die Zeile und der Knopf steht darunter über die ganze Breite.
    var head = el('span', 'cvz-pf-head');
    head.appendChild(el('span', 'cvz-channel-switch-label', TEXT.label));
    if (opts.tip) head.appendChild(opts.tip);
    root.appendChild(head);

    var anchor = el('div', 'cvz-pf-anchor');
    var trigger = el('button', 'cvz-pf-trigger');
    trigger.type = 'button';
    trigger.setAttribute('data-cvz-period-trigger', '');
    trigger.setAttribute('aria-haspopup', 'dialog');
    trigger.disabled = loading;
    // Zeile 1: Zeitraum mit Tagen. Zeile 2: Vergleichszeitraum. Zusammen ergeben sie den Text von describe().
    var value = el('span', 'cvz-pf-value');
    if (period) {
      value.setAttribute('data-cvz-period-line', '');
      value.appendChild(el('span', '', describe(period, null)));
      var cp = loaded.compare_period;
      if (cp && cp.from) value.appendChild(el('span', 'cvz-pf-vs', ' vs. ' + rangeLabel(cp.from, cp.to)));
    } else {
      value.textContent = selectionLabel(sel);
    }
    trigger.appendChild(value);
    anchor.appendChild(trigger);

    var panel = el('div', 'cvz-pf-panel');
    panel.setAttribute('role', 'dialog');
    panel.setAttribute('aria-label', TEXT.groupLabel);
    panel.id = 'cvz-pf-panel';
    trigger.setAttribute('aria-controls', panel.id);

    var group = el('div');
    group.setAttribute('role', 'radiogroup');
    group.setAttribute('aria-label', TEXT.groupLabel);
    PRESETS.forEach(function (days) {
      var active = isActivePreset(sel, days);
      var ok = presetAvailable(days, firstDay, today);
      var b = el('button', 'cvz-pf-item');
      b.type = 'button';
      b.appendChild(el('span', '', days === 0 ? TEXT.since : days + TEXT.daysSuffix));
      if (!ok) { b.appendChild(el('span', '', TEXT.tooLittleShort)); b.title = TEXT.tooLittleData; b.setAttribute('aria-disabled', 'true'); }
      b.setAttribute('data-cvz-period-preset', String(days));
      b.setAttribute('role', 'radio');
      b.setAttribute('aria-checked', active ? 'true' : 'false');
      b.disabled = loading || !ok;
      b.addEventListener('click', function () {
        // Die Auswahl bleibt offen, damit Zeitraum und Vergleich nacheinander gewählt werden können. Zu geht sie mit
        // "Übernehmen", Klick daneben oder Escape.
        if (active) return;
        ui.message = '';
        sync();
        apply({ mode: days === 0 ? 'since_start' : 'preset', days: days, compare: sel.compare === true });
      });
      group.appendChild(b);
    });
    panel.appendChild(group);

    // Der Haken steht vor dem freien Zeitraum: Er wirkt sofort, die Auswahl bleibt offen.
    var cmpSection = el('div', 'cvz-pf-section');
    var cmpLabel = el('label', 'cvz-pf-compare');
    var cmp = document.createElement('input');
    cmp.type = 'checkbox';
    cmp.checked = sel.compare === true;
    cmp.disabled = loading;
    cmp.setAttribute('data-cvz-period-compare', '');
    cmp.addEventListener('change', function () {
      ui.message = '';
      apply(Object.assign({}, sel, { compare: cmp.checked }));
    });
    cmpLabel.appendChild(cmp);
    cmpLabel.appendChild(document.createTextNode(TEXT.compare));
    cmpSection.appendChild(cmpLabel);
    panel.appendChild(cmpSection);


    var custom = el('div', 'cvz-pf-section');
    custom.appendChild(el('p', 'cvz-pf-heading', TEXT.custom));
    var dates = el('div', 'cvz-pf-dates');
    function field(text, attr, val) {
      var label = el('label', 'cvz-pf-field', text);
      var input = document.createElement('input');
      input.type = 'date';
      input.value = val || '';
      input.max = today;
      if (firstDay) input.min = firstDay;
      input.disabled = loading || !firstDay;
      input.setAttribute(attr, '');
      label.appendChild(input);
      dates.appendChild(label);
      return input;
    }
    var fromIn = field(TEXT.from, 'data-cvz-period-from', ui.from || (sel.mode === 'custom' ? sel.from : ''));
    var toIn = field(TEXT.to, 'data-cvz-period-to', ui.to || (sel.mode === 'custom' ? sel.to : ''));
    custom.appendChild(dates);
    if (!firstDay) custom.appendChild(el('p', 'cvz-pf-heading', TEXT.needData));
    var row = el('div', 'cvz-pf-row');
    [['last-month', TEXT.quickLastMonth], ['last-14', TEXT.quickLast14]].forEach(function (q) {
      var b = el('button', 'cvz-pf-btn', q[1]);
      b.type = 'button';
      b.setAttribute('data-cvz-period-quick', q[0]);
      b.disabled = loading || !firstDay;
      b.addEventListener('click', function () {
        var r = quickRange(q[0], today);
        fromIn.value = ui.from = r.from;
        toIn.value = ui.to = r.to;
      });
      row.appendChild(b);
    });
    var ok = el('button', 'cvz-pf-btn cvz-pf-apply', TEXT.apply);
    ok.type = 'button';
    ok.setAttribute('data-cvz-period-apply', '');
    ok.disabled = loading || !firstDay;
    ok.addEventListener('click', function () {
      ui.from = fromIn.value;
      ui.to = toIn.value;
      // Ohne Datum gibt es nichts zu übernehmen (Preset und Haken wirken schon beim Klick): Auswahl nur schließen.
      if (!ui.from && !ui.to) { ui.message = ''; ui.open = false; sync(); return; }
      var next = { mode: 'custom', from: ui.from, to: ui.to, compare: sel.compare === true };
      var check = validate(next, firstDay, today);
      if (!check.ok) { showMessage(check.message); return; }
      ui.open = false;
      sync();
      apply(next);
    });
    row.appendChild(ok);
    custom.appendChild(row);
    panel.appendChild(custom);

    anchor.appendChild(panel);
    root.appendChild(anchor);

    // Zwei feste Zeilen neben dem Knopf: gerechneter Zeitraum und Vergleich, beides aus der Antwort des Servers.
    // Während des Ladens steht keine Zeile des alten Zeitraums da. Ohne Antwort (alter Server) zeigt nur der Knopf die Wahl.
    if (loading || period) {
      var lines = el('div', 'cvz-pf-lines');
      var periodLine = el('span', '', loading ? TEXT.barPeriod + selectionLabel(sel) + TEXT.barLoading : TEXT.barPeriod + describe(period, null));
      periodLine.setAttribute('data-cvz-bar-period', '');
      lines.appendChild(periodLine);
      if (!loading) {
        var cp2 = loaded.compare_period;
        var cmpText = sel.compare !== true ? TEXT.compareOff
          : (cp2 && cp2.from ? rangeLabel(cp2.from, cp2.to) + ' (' + (cp2.days || period.days) + TEXT.daysSuffix + ')'
            : TEXT.compareNone + (loaded.compare_notice ? '. ' + loaded.compare_notice : ''));
        var cmpLine = el('span', '', TEXT.barCompare + cmpText);
        cmpLine.setAttribute('data-cvz-bar-compare', '');
        lines.appendChild(cmpLine);
      }
      root.appendChild(lines);
    }

    // Hinweis unter dem Knopf: hat der Server den Zeitraum übernommen?
    if (period) {
      var mismatch = sel.mode === 'custom' ? (period.from !== sel.from || period.to !== sel.to)
        : (sel.mode === 'preset' && period.days !== sel.days);
      if (!loading && mismatch) root.appendChild(el('span', 'cvz-window-note', TEXT.notAccepted));
    }
    // Hinweis der Seite, zum Beispiel: Das Thema begann später als der gewählte Zeitraum.
    if (opts.note) root.appendChild(el('span', 'cvz-window-note', opts.note));

    // Eine Meldung steht in der geöffneten Auswahl, sonst unter dem Knopf, damit die Fläche sie nicht verdeckt.
    function showMessage(text) {
      ui.message = text || '';
      var old = root.querySelector('[data-cvz-period-message]');
      if (old) old.remove();
      if (!ui.message) return;
      var m = el('span', 'cvz-pf-message', ui.message);
      m.setAttribute('data-cvz-period-message', '');
      m.setAttribute('role', 'alert');
      (ui.open ? panel : root).appendChild(m);
    }

    function sync() {
      panel.hidden = !ui.open;
      trigger.setAttribute('aria-expanded', ui.open ? 'true' : 'false');
      showMessage(ui.message);
    }

    trigger.addEventListener('click', function () { ui.open = !ui.open; sync(); });
    current = { root: root, trigger: trigger, sync: sync };
    sync();
    return root;
  }

  // Horizont der gleitenden Verläufe (SPEC-006, AK-35): höchstens 26 Wochenpunkte, bei jüngeren Themen alle Wochen seit
  // Start. Backend: period_runs.HORIZON_WEEKS. Der letzte Punkt endet am Enddatum und ist so lang wie der gewählte Zeitraum.
  var HORIZON_WEEKS = 26;
  function horizonNote(points) {
    var n = Math.max(1, points || 1);
    var span = n >= HORIZON_WEEKS ? 'die letzten ' + HORIZON_WEEKS + ' Wochen' : 'seit Start, ' + n + (n === 1 ? ' Woche' : ' Wochen');
    return 'Verlauf über ' + span + '. Der letzte Punkt ist der gewählte Zeitraum.';
  }
  function endMark(x, y1, y2) {
    return '<line x1="' + x + '" y1="' + y1 + '" x2="' + x + '" y2="' + y2 + '" stroke="var(--cvz-teal)" stroke-width="3" opacity="0.45"><title>Gewählter Zeitraum</title></line>';
  }

  window.CvzPeriodFilter = {
    PRESETS: PRESETS, build: build, validate: validate, presetAvailable: presetAvailable, dataDays: dataDays,
    queryParams: queryParams, urlParams: urlParams, fromQuery: fromQuery, key: key, describe: describe,
    setMessage: setMessage, today: berlinToday, span: span, FIXED_BLOCKS: FIXED_BLOCKS, fixedNote: fixedNote, standText: standText,
    COMPARE_BLOCKS: COMPARE_BLOCKS, changeHtml: changeHtml, noCompareHtml: noCompareHtml,
    HORIZON_WEEKS: HORIZON_WEEKS, horizonNote: horizonNote, endMark: endMark,
  };
})();
