/**
 * Convertlyze - Search-Console-Tabelle nach Zeitraum (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/gsc-period-table.js
 *
 * Zweck: Die Tabelle "Google-Search-Console-Performance" im Tab Daten folgt dem gewählten Zeitraum. Die Zeilen der Tabelle
 * kommen weiter aus den Suchanfragen des Themas (Name, URL, Änderungen). Klicks, Impressionen und Position ersetzt dieses
 * Skript durch die Werte des Zeitraums aus der Antwort von /topics/{id}/gsc-history (Feld rolling.keywords). Bei aktivem
 * Vergleich kommt die Spalte "Veränderung" dazu. Anfragen ohne Impressionen im Zeitraum stehen nicht in der Tabelle.
 * Rechnen tut das Backend, das Skript ordnet zu und zeichnet.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/gsc-period-table.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker die Tabelle wie bisher mit 90 Tagen und sagt das.
 *
 * Schnittstelle (window.CvzGscPeriod):
 *   prepare({rows, cache, key, loading, minImpressions})
 *       Ergebnis {state, rows, compare, hidden, needLoad}. state ist 'loading' (Antwort fehlt), 'ok', 'empty' (keine
 *       Impressionen im Zeitraum), 'fallback' (keine Zeitraum-Daten, bisherige Zeilen bleiben) oder 'none' (keine Zeilen).
 *   hintEl(prepared)   Hinweiszeile unter der Überschrift oder null
 *   headHtml()         Spaltenkopf "Veränderung" als <th>
 *   cellHtml(row)      Zelle "Veränderung" als <td>
 *   TEXT               alle Texte
 *
 * Zeilen und Zellen bestehen aus Zahlen und festen Texten, es kommt kein Text aus Nutzereingaben in die Zelle.
 */
(function () {
  'use strict';
  if (window._cvlyGscPeriodInit) return;
  window._cvlyGscPeriodInit = true;

  var DEFAULT_MIN_IMPRESSIONS = 10;
  var minImp = DEFAULT_MIN_IMPRESSIONS;

  var TEXT = {
    nearMiss: 'Knapp an Seite 1 gilt für 90 Tage.',
    fallback: 'Der Zeitraum ist nicht verfügbar. Gezeigt werden die letzten 90 Tage.',
    hidden: function (n) { return 'Weitere ' + n.toLocaleString('de-DE') + ' Anfragen mit wenig Impressionen sind hier nicht aufgeführt.'; },
    loading: 'Search-Console-Daten werden geladen …',
    empty: 'Im gewählten Zeitraum gibt es keine Impressionen.',
    change: 'Veränderung',
    fresh: 'Neu im Zeitraum',
    noCompare: 'Position: kein Vergleich',
  };

  function norm(s) { return String(s || '').trim().toLowerCase(); }
  function num(v) { return v == null || isNaN(Number(v)) ? null : Number(v); }

  function prepare(o) {
    var rows = o.rows || [];
    minImp = o.minImpressions || DEFAULT_MIN_IMPRESSIONS;
    var out = { state: 'none', rows: rows, compare: false, hidden: 0, needLoad: false };
    if (!rows.length) return out;
    var key = o.key;
    var cache = o.cache || {};
    if (!(key in cache)) {
      out.state = 'loading';
      out.rows = [];
      out.needLoad = !(o.loading || {})[key];
      return out;
    }
    var rolling = cache[key];
    var kw = rolling && rolling.keywords;
    if (!kw || !Array.isArray(kw.rows)) {
      out.state = 'fallback';
      return out;
    }
    var byKey = {};
    kw.rows.forEach(function (r) { byKey[norm(r.keyword_normalized || r.keyword)] = r; });
    var merged = [];
    rows.forEach(function (row) {
      var p = byKey[norm(row.query)];
      if (!p || !(Number(p.impressions) > 0)) return;
      var clicks = Number(p.clicks) || 0;
      var impressions = Number(p.impressions) || 0;
      var hasPrev = p.impressions_prev != null || p.clicks_prev != null;
      if (hasPrev) out.compare = true;
      var copy = {};
      Object.keys(row).forEach(function (k) { copy[k] = row[k]; });
      copy.clicks = clicks;
      copy.impressions = impressions;
      copy.ctr = impressions > 0 ? clicks / impressions : 0;
      copy.position = num(p.position) || 0;
      copy.prev = hasPrev ? { clicks: Number(p.clicks_prev) || 0, impressions: Number(p.impressions_prev) || 0, position: num(p.position_prev) } : null;
      merged.push(copy);
    });
    out.rows = merged;
    out.hidden = Number(kw.rows_hidden) || 0;
    out.state = merged.length ? 'ok' : 'empty';
    return out;
  }

  function note(text) {
    var p = document.createElement('p');
    p.className = 'cvz-pf-fixed-note';
    p.textContent = text;
    return p;
  }

  function hintEl(g) {
    if (!g) return null;
    if (g.state === 'fallback') return note(TEXT.fallback);
    if (g.state !== 'ok') return null;
    var wrap = document.createElement('div');
    wrap.appendChild(note(TEXT.nearMiss));
    if (g.hidden > 0) wrap.appendChild(note(TEXT.hidden(g.hidden)));
    return wrap;
  }

  function headHtml() { return '<th style="width:200px;">' + TEXT.change + '</th>'; }

  function signed(d) { return (d > 0 ? '+' : d < 0 ? '-' : '') + Math.abs(d).toLocaleString('de-DE'); }
  function one(v) { return Math.abs(v).toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function line(cls, text) { return '<div><span class="cvz-journey-channel-delta ' + cls + '">' + text + '</span></div>'; }
  function count(label, d) {
    if (d === 0) return line('cvz-delta-flat', label + ' gleich');
    return line(d > 0 ? 'cvz-delta-up' : 'cvz-delta-down', label + ' ' + signed(d));
  }

  function cellHtml(row) {
    var p = row && row.prev;
    if (!p) return '<td>-</td>';
    if (!(p.impressions > 0)) return '<td>' + line('cvz-delta-flat', TEXT.fresh) + '</td>';
    var html = count('Klicks', row.clicks - p.clicks) + count('Impressionen', row.impressions - p.impressions);
    if (p.position == null || row.impressions < minImp || p.impressions < minImp) {
      html += line('cvz-delta-flat', TEXT.noCompare);
    } else {
      var d = p.position - row.position;   // kleiner ist besser
      if (Math.abs(d) < 0.05) html += line('cvz-delta-flat', 'Position gleich');
      else html += line(d > 0 ? 'cvz-delta-up' : 'cvz-delta-down', 'Position ' + one(d) + (d > 0 ? ' besser' : ' schlechter'));
    }
    return '<td>' + html + '</td>';
  }

  window.CvzGscPeriod = { prepare: prepare, hintEl: hintEl, headHtml: headHtml, cellHtml: cellHtml, TEXT: TEXT };
})();
