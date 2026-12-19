/**
 * Convertlyze - Welche eurer Seiten die KI verlinkt (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/own-pages-view.js
 *
 * Zweck: Zeigt in der Übersicht, welche eigenen Seiten ChatGPT und Gemini in ihren Antworten verlinken, für den gewählten
 * Zeitraum und, wenn der Vergleich an ist, gegen den Zeitraum davor. Die Zahlen und Status kommen vom Server
 * (GET /topics/{id}/own-pages), das Skript zeichnet nur.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/own-pages-view.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker die bisherige Liste.
 *
 * Schnittstelle (window.CvzOwnPagesView):
 *   render(topicId, ctx)   Element mit der Liste. Lädt beim ersten Zeichnen je Thema und Zeitraum und ruft danach ctx.render auf.
 *   reset(topicId)         verwirft die geladenen Antworten des Themas (der Tracker ruft das beim Aktualisieren des Themas auf)
 *   urlFor(topicId, query) Adresse der Anfrage. Ein Zeitraum wird immer mitgeschickt.
 *   data(topicId, ctx)     Antwort des Servers für die Journey (Seiten je Frage, Phasen, Marken-Präsenz). null, solange geladen wird.
 *                          Gleiche Anfrage und gleicher Zwischenspeicher wie render, deshalb stimmen die Zahlen überein.
 *   pending(topicId, ctx)  true, solange ältere Antworten nachgerechnet werden. Plant dann ein Neuladen.
 *   promptPages(topicId, promptId, ctx)  Kasten mit den Seiten einer Frage (leer ohne Seiten), null solange geladen wird.
 *   summary(topicId, ctx)  Zahlen für die Übersicht: { loading } | { error } | { compare, linked, fresh[], lost[], hint, pending }.
 *     linked = Seiten mit Antworten im Zeitraum. fresh und lost (Status der Seite wie in der Liste) nur mit Vergleich, sonst nennt hint den Grund.
 *   ctx: { apiFetch(url), query (Zeitraum wie periodQuery des Trackers), render(), makeTip(text), promptLinkHtml(id, text), mock, now }
 *
 * Alle Texte aus Server und Datenbank kommen als Text in die Seite. Nur promptLinkHtml des Trackers liefert fertiges,
 * dort bereits escaptes HTML. Farben und Abstände kommen aus den Klassen und Variablen des Trackers.
 */
(function () {
  'use strict';
  if (window._cvzOwnPagesViewInit) return;
  window._cvzOwnPagesViewInit = true;

  var DEFAULT_DAYS = 28;
  var COMPACT_ROWS = 5;
  var REFRESH_MS = 30000;
  var GAP_DAYS = 8;
  var STYLE_ID = 'cvz-own-pages-view-styles';
  var CHANNELS = [['chat_gpt', 'ChatGPT'], ['gemini', 'Gemini']];
  var FILTERS = [['alle', 'Alle'], ['neu', 'Neu'], ['aktiv', 'Aktiv'], ['nicht_mehr', 'Nicht mehr verlinkt'], ['einmalig', 'Einmalig']];
  var STATUS = {
    neu: { label: 'neu', color: 'var(--cvz-teal)' },
    aktiv: { label: 'aktiv', color: 'var(--cvz-text)' },
    einmalig: { label: 'einmalig', color: 'var(--cvz-text-muted)' },
    nicht_mehr: { label: 'nicht mehr', color: 'var(--cvz-red)' },
  };
  var TEXT = {
    heading: 'Welche eurer Seiten die KI verlinkt',
    tip: 'Gezählt wird im gewählten Zeitraum. Mit dem Vergleich zeigt die Liste, welche Seiten gegenüber dem Zeitraum davor neu dazukommen und welche nicht mehr verlinkt werden. ' +
      '„Erstmals verlinkt“ nennt den ersten Tag mit Link innerhalb des gewählten Zeitraums (mit Vergleich auch des Zeitraums davor). Früher kann die Seite schon verlinkt gewesen sein. Genauer als der Messrhythmus lässt sich nicht sagen, wann ein Modell angefangen hat, die Seite zu nennen.',
    intro: 'ChatGPT und Gemini nennen in ihren Antworten Quellen mit Link. Hier steht, welche eurer Seiten dabei vorkommen und wie oft. ' +
      'Ein Klick auf eine Seite zeigt die Fragen dazu und die Textstelle, die die KI übernommen hat.',
    loading: 'Verlinkte Seiten werden geladen. Beim ersten Aufruf werden ältere Antworten nachgerechnet, das dauert etwas.',
    failed: 'Verlinkte Seiten konnten nicht geladen werden: ',
    empty: 'Im gewählten Zeitraum hat weder ChatGPT noch Gemini eine eurer Seiten verlinkt.',
    hintOff: 'Neu und nicht mehr zeigt die Liste im Vergleich. Schalte oben „Mit Zeitraum davor vergleichen“ ein.',
    noPrevious: 'Kein Vergleich möglich: ',
    legendWith: [['aktiv', 'in beiden Zeiträumen verlinkt'], ['neu', 'im Zeitraum davor nicht verlinkt, jetzt an mindestens 2 Tagen'],
      ['einmalig', 'nur an einem Tag, oft Zufall'], ['nicht_mehr', 'im Zeitraum davor verlinkt, jetzt nicht']],
    legendOff: [['aktiv', 'an mindestens 2 Tagen verlinkt'], ['einmalig', 'nur an einem Tag, oft Zufall']],
    pending: function (n) { return 'Noch ' + n + ' ältere Antworten werden im Hintergrund nachgerechnet. Die Liste aktualisiert sich gleich von selbst.'; },
    showAll: function (n) { return 'Alle ' + n + ' Seiten anzeigen'; },
    showLess: 'Weniger anzeigen',
  };

  var cache = {};      // Thema|Adresse -> Antwort oder { error }
  var loading = {};    // Thema|Adresse -> true
  var refreshing = {}; // Thema|Adresse -> true solange ein Neuladen geplant ist
  var filter = {};     // Thema -> Filter
  var open = {};       // Thema|Seite -> true
  var showAll = {};    // Thema -> true

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = el('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.cvz-opv-sub { display: block; font-size: 12px; color: var(--cvz-text-muted); }',
      '.cvz-opv-main { display: block; font-size: 13px; font-weight: 600; }',
      '.cvz-opv-toggle { display: block; margin: 2px 0 0; padding: 0; font: inherit; font-size: 11px; color: var(--cvz-text-muted); background: transparent; border: none; cursor: pointer; text-align: left; text-decoration: underline dotted; }',
      '.cvz-opv-toggle:hover, .cvz-opv-toggle:focus-visible { color: var(--cvz-teal); outline: none; }',
      '.cvz-opv-change { white-space: nowrap; font-weight: 600; }',
      '.cvz-opv-note { margin: 0 0 6px; }',
    ].join('\n');
    document.head.appendChild(style);
  }

  // Die Anfrage nennt immer einen Zeitraum, sonst rechnet der Server mit dem alten festen Zeitraum.
  function urlFor(topicId, query) {
    var params = new URLSearchParams(query || '');
    if (!params.has('window_days') && !params.has('date_from') && !params.has('date_to')) params.set('window_days', String(DEFAULT_DAYS));
    return '/topics/' + encodeURIComponent(topicId) + '/own-pages?' + params.toString();
  }

  function ddmm(iso) {
    if (!iso) return '';
    var p = String(iso).slice(0, 10).split('-');
    return p.length === 3 ? p[2] + '.' + p[1] + '.' : String(iso);
  }

  function daysSince(iso, now) {
    if (!iso) return null;
    var d = new Date(String(iso).slice(0, 10) + 'T12:00:00Z');
    if (isNaN(d.getTime())) return null;
    return Math.floor(((now || new Date()).getTime() - d.getTime()) / 86400000);
  }

  function answersText(n) { return n + (n === 1 ? ' Antwort' : ' Antworten'); }

  function load(topicId, ctx) {
    var url = urlFor(topicId, ctx.query);
    var key = topicId + '|' + url;
    if (ctx.mock || key in cache || loading[key]) return key;
    loading[key] = true;
    Promise.resolve()
      .then(function () { return ctx.apiFetch(url); })
      .then(function (data) { cache[key] = data || { pages: [] }; })
      .catch(function (e) { cache[key] = { error: (e && e.message) || 'Unbekannter Fehler' }; })
      .then(function () { delete loading[key]; ctx.render(); });
    return key;
  }

  function reset(topicId) {
    [cache, loading, refreshing].forEach(function (map) {
      Object.keys(map).forEach(function (k) { if (k.indexOf(topicId + '|') === 0) delete map[k]; });
    });
  }

  function scheduleRefresh(key, ctx) {
    if (refreshing[key]) return;
    refreshing[key] = true;
    setTimeout(function () {
      delete refreshing[key];
      delete cache[key];
      ctx.render();
    }, REFRESH_MS);
  }

  function periodLine(data) {
    var p = data.period;
    var text = '';
    if (p && p.from && p.to) {
      text = window.CvzPeriodFilter && window.CvzPeriodFilter.describe
        ? window.CvzPeriodFilter.describe(p, data.compare_period)
        : ddmm(p.from) + ' bis ' + ddmm(p.to) + (data.compare_period ? ' vs. ' + ddmm(data.compare_period.from) + ' bis ' + ddmm(data.compare_period.to) : '');
    }
    var line = el('p', 'cvz-fanout-coverage cvz-opv-note', text ? 'Zeitraum: ' + text : '');
    line.setAttribute('data-cvz-own-period', '');
    return line;
  }

  function legend(compare) {
    var p = el('p', 'cvz-own-pages-legend');
    (compare ? TEXT.legendWith : TEXT.legendOff).forEach(function (item, i) {
      if (i) p.appendChild(document.createTextNode(' · '));
      var strong = el('strong', null, STATUS[item[0]].label);
      strong.style.color = STATUS[item[0]].color;
      p.appendChild(strong);
      p.appendChild(document.createTextNode(' ' + item[1]));
    });
    return p;
  }

  function channelCell(ch, compare) {
    var td = el('td', 'cvz-own-page-ch');
    if (!ch) { td.style.color = 'var(--cvz-text-muted)'; td.textContent = 'keine'; return td; }
    var st = STATUS[ch.status] || STATUS.aktiv;
    var top = el('span', 'cvz-opv-main');
    var label = el('span', 'cvz-own-page-status', st.label);
    label.style.color = st.color;
    top.appendChild(label);
    top.appendChild(document.createTextNode(' · ' + answersText(ch.answers)));
    td.appendChild(top);
    var sub = ch.days === 0 ? 'zuletzt ' + ddmm(ch.last_seen)
      : (ch.first_seen === ch.last_seen ? ddmm(ch.first_seen) : ddmm(ch.first_seen) + ' bis ' + ddmm(ch.last_seen));
    if (compare && ch.answers_previous !== null && ch.answers_previous !== undefined) sub += ' · davor ' + ch.answers_previous;
    td.appendChild(el('span', 'cvz-opv-sub', sub));
    td.title = st.label + ': ' + answersText(ch.answers) + ', ' + ch.days + (ch.days === 1 ? ' Messtag' : ' Messtage') + ' mit Link im Zeitraum.';
    return td;
  }

  function changeCell(page) {
    var td = el('td', null);
    td.style.textAlign = 'right';
    var c = page.change;
    if (typeof c !== 'number') return td;
    var cls = c > 0 ? 'cvz-delta-up' : (c < 0 ? 'cvz-delta-down' : 'cvz-delta-flat');
    var span = el('span', 'cvz-journey-channel-delta cvz-opv-change ' + cls, (c > 0 ? '▲ +' : (c < 0 ? '▼ ' : '→ ')) + c);
    span.setAttribute('data-cvz-own-change', '');
    span.title = 'Im Zeitraum davor ' + answersText(page.answers_previous || 0) + ', jetzt ' + answersText(page.answers) + '.';
    td.appendChild(span);
    return td;
  }

  function safeHref(url) { return /^https?:\/\//i.test(String(url || '')) ? String(url) : null; }

  function pageCell(topicId, page, isOpen, ctx, compare) {
    var td = el('td', null);
    var href = safeHref(page.page);
    var link = href ? el('a', 'cvz-own-page-link', page.path) : el('span', 'cvz-own-page-link', page.path);
    if (href) { link.setAttribute('href', href); link.setAttribute('target', '_blank'); link.setAttribute('rel', 'noopener'); }
    td.appendChild(link);
    var first = (compare ? 'Im Zeitraum und davor erstmals verlinkt: ' : 'Im Zeitraum erstmals verlinkt: ') + ddmm(page.first_seen_loaded) + (page.first_seen_is_boundary ? ' oder früher' : '');
    td.appendChild(el('span', 'cvz-opv-sub', first));
    var extra = [];
    if (page.prompts_total) extra.push(page.prompts_total + (page.prompts_total === 1 ? ' Frage' : ' Fragen'));
    if (page.passages && page.passages.length) extra.push(page.passages.length + (page.passages.length === 1 ? ' Textstelle' : ' Textstellen'));
    if (!page.answers) extra.push('im Zeitraum nicht verlinkt');
    if (extra.length) {
      var btn = el('button', 'cvz-opv-toggle', (isOpen ? '▾ ' : '▸ ') + extra.join(' · '));
      btn.type = 'button';
      btn.setAttribute('data-cvz-own-toggle', '');
      btn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      btn.addEventListener('click', function () { open[topicId + '|' + page.page] = !isOpen; ctx.render(); });
      td.appendChild(btn);
    }
    return td;
  }

  function detailRow(page, compare, ctx, colspan) {
    var tr = el('tr', 'cvz-own-page-detail');
    var td = el('td', null);
    td.colSpan = colspan;
    td.style.background = 'var(--cvz-surface-2)';
    if (!page.answers) {
      td.appendChild(el('p', null, 'Im gewählten Zeitraum nicht verlinkt.' + (compare && page.answers_previous
        ? ' Im Zeitraum davor in ' + answersText(page.answers_previous) + ' verlinkt, zuletzt am ' + ddmm(page.last_seen) + '.' : '')));
    }
    if (page.passages && page.passages.length) {
      td.appendChild(el('p', null, 'Verlinkte Textstellen')).style.fontWeight = '600';
      var ul = el('ul');
      page.passages.forEach(function (ps) {
        ul.appendChild(el('li', 'cvz-own-page-passage', '„' + ps.text + '“ (' + ps.count + '×, zuletzt ' + ddmm(ps.last_seen) + ')'));
      });
      td.appendChild(ul);
    }
    if (page.prompts && page.prompts.length) {
      td.appendChild(el('p', null, 'Bei diesen Fragen verlinkt')).style.fontWeight = '600';
      var ul2 = el('ul');
      page.prompts.forEach(function (pr) {
        var li = el('li', 'cvz-own-page-prompt');
        var holder = el('span');
        if (pr.prompt_text && typeof ctx.promptLinkHtml === 'function') holder.innerHTML = ctx.promptLinkHtml(pr.prompt_id, pr.prompt_text);
        else holder.textContent = pr.prompt_text || '(Frage ohne Text)';
        li.appendChild(holder);
        var chs = (pr.channels || []).map(function (c) { return c === 'chat_gpt' ? 'ChatGPT' : (c === 'gemini' ? 'Gemini' : c); }).join(', ');
        li.appendChild(el('span', 'cvz-opv-sub', ' ' + answersText(pr.answers) + ', ' + chs));
        ul2.appendChild(li);
      });
      if (page.prompts_total > page.prompts.length) ul2.appendChild(el('li', null, 'und ' + (page.prompts_total - page.prompts.length) + ' weitere'));
      td.appendChild(ul2);
    }
    tr.appendChild(td);
    return tr;
  }

  function render(topicId, ctx) {
    injectStyles();
    var section = el('div', 'cvz-section cvz-own-pages');
    section.id = 'cvz-ov-pages';
    var head = el('div');
    head.style.cssText = 'display:flex;align-items:center;gap:6px;margin-bottom:6px;';
    var heading = el('p', 'cvz-section-label', TEXT.heading);
    heading.style.margin = '0';
    head.appendChild(heading);
    if (typeof ctx.makeTip === 'function') head.appendChild(ctx.makeTip(TEXT.tip));
    section.appendChild(head);
    var intro = el('p', 'cvz-card-placeholder-text', TEXT.intro);
    intro.style.marginBottom = '6px';
    section.appendChild(intro);

    var key = load(topicId, ctx);
    var data = ctx.mock ? { pages: [] } : cache[key];
    if (!data) { section.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.loading)); return section; }
    if (data.error) { section.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.failed + data.error)); return section; }

    var compare = data.compare === true;
    section.appendChild(periodLine(data));
    if (compare) { /* Vergleichszeitraum steht in der Zeitraumzeile */ }
    else if (data.compare_notice) section.appendChild(el('p', 'cvz-fanout-coverage cvz-opv-note', TEXT.noPrevious + data.compare_notice + '.'));
    else section.appendChild(el('p', 'cvz-fanout-coverage cvz-opv-note', TEXT.hintOff));
    section.appendChild(legend(compare));

    var latest = data.latest_by_channel || {};
    var parts = [], gaps = [];
    CHANNELS.forEach(function (c) {
      if (!latest[c[0]]) return;
      parts.push(c[1] + ' ' + ddmm(latest[c[0]]));
      var gap = daysSince(latest[c[0]], ctx.now);
      if (gap !== null && gap >= GAP_DAYS) gaps.push(c[1] + ' seit ' + gap + ' Tagen');
    });
    if (parts.length) section.appendChild(el('p', 'cvz-fanout-coverage', 'Letzte Messung: ' + parts.join(', ')));
    if (gaps.length) section.appendChild(el('p', 'cvz-fanout-warn', 'Keine neue Messung: ' + gaps.join(', ') + '. Die Angaben „zuletzt“ sind deshalb womöglich veraltet.'));
    if (data.backfill_pending > 0) {
      section.appendChild(el('p', 'cvz-fanout-warn', TEXT.pending(data.backfill_pending)));
      scheduleRefresh(key, ctx);
    }

    var pages = data.pages || [];
    if (!pages.length) { section.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.empty)); return section; }

    var current = filter[topicId] || 'alle';
    var chips = el('div', 'cvz-weeks-preset-picker cvz-own-pages-filter');
    FILTERS.forEach(function (f) {
      var n = f[0] === 'alle' ? pages.length : pages.filter(function (p) { return p.status === f[0]; }).length;
      if (n === 0 && f[0] !== current) return;
      var btn = el('button', 'cvz-weeks-preset-btn' + (current === f[0] ? ' cvz-weeks-preset-btn-active' : ''), f[1] + ' (' + n + ')');
      btn.type = 'button';
      btn.setAttribute('data-cvz-own-filter', f[0]);
      btn.addEventListener('click', function () { filter[topicId] = f[0]; ctx.render(); });
      chips.appendChild(btn);
    });
    section.appendChild(chips);

    var filtered = pages.filter(function (p) { return current === 'alle' || p.status === current; });
    var all = !!showAll[topicId];
    var shown = all ? filtered : filtered.slice(0, COMPACT_ROWS);
    var cols = compare ? 5 : 4;
    var table = el('table', 'cvz-table cvz-own-pages-table');
    var headRow = el('tr');
    ['Seite', 'ChatGPT', 'Gemini', 'Antworten'].concat(compare ? ['Veränderung'] : []).forEach(function (t, i) {
      var th = el('th', null, t);
      if (i >= 3) th.style.textAlign = 'right';
      headRow.appendChild(th);
    });
    table.appendChild(el('thead')).appendChild(headRow);
    var body = el('tbody');
    shown.forEach(function (p) {
      var isOpen = !!open[topicId + '|' + p.page];
      var tr = el('tr', 'cvz-own-page-row');
      tr.setAttribute('data-cvz-own-page', p.page);
      tr.appendChild(pageCell(topicId, p, isOpen, ctx, compare));
      CHANNELS.forEach(function (c) { tr.appendChild(channelCell((p.channels || {})[c[0]], compare)); });
      var count = el('td', null, p.answers);
      count.style.cssText = 'text-align:right;font-weight:600;';
      tr.appendChild(count);
      if (compare) tr.appendChild(changeCell(p));
      body.appendChild(tr);
      if (isOpen) body.appendChild(detailRow(p, compare, ctx, cols));
    });
    table.appendChild(body);
    var wrap = el('div');
    wrap.style.cssText = 'overflow-x:auto;';
    wrap.appendChild(table);
    section.appendChild(wrap);
    if (filtered.length > COMPACT_ROWS) {
      var more = el('button', 'cvz-ov-kpi-link', all ? TEXT.showLess : TEXT.showAll(filtered.length));
      more.type = 'button';
      more.style.marginTop = '8px';
      more.addEventListener('click', function () { showAll[topicId] = !all; ctx.render(); });
      section.appendChild(more);
    }
    return section;
  }

  // Für die Journey. Im Mock-Modus gibt es keine Daten.
  function data(topicId, ctx) {
    if (ctx.mock) return null;
    return cache[load(topicId, ctx)] || null;
  }

  function pending(topicId, ctx) {
    var key = topicId + '|' + urlFor(topicId, ctx.query);
    var d = cache[key];
    if (!d || !(d.backfill_pending > 0)) return false;
    scheduleRefresh(key, ctx);
    return true;
  }

  // Unter einer Frage: welche eurer Seiten verlinkt wurden, je Kanal, mit Vergleich auch die Antworten im Zeitraum davor.
  function promptPages(topicId, promptId, ctx) {
    var d = data(topicId, ctx);
    if (!d) return null;
    var box = el('div', 'cvz-jq-pages');
    ((d.by_prompt || {})[promptId] || []).forEach(function (pg) {
      var meta = [];
      CHANNELS.forEach(function (c) { if (pg.channels && pg.channels[c[0]]) meta.push(c[1] + ' ' + pg.channels[c[0]]); });
      if (d.compare === true && pg.answers_previous !== null && pg.answers_previous !== undefined) meta.push('davor ' + pg.answers_previous);
      var href = safeHref(pg.page);
      var link = el(href ? 'a' : 'span', 'cvz-own-page-link', pg.path);
      if (href) { link.setAttribute('href', href); link.setAttribute('target', '_blank'); link.setAttribute('rel', 'noopener'); }
      var row = el('div', 'cvz-jq-page');
      var arrow = el('span', 'cvz-jq-page-arrow', '\u2192');
      arrow.setAttribute('aria-hidden', 'true');
      row.appendChild(arrow);
      row.appendChild(link);
      row.appendChild(el('span', 'cvz-jq-page-meta', meta.join(' · ')));
      box.appendChild(row);
    });
    return box;
  }

  function summary(topicId, ctx) {
    if (ctx.mock) return null;
    var key = load(topicId, ctx);
    var d = cache[key];
    if (!d) return { loading: true };
    if (d.error) return { error: d.error };
    var compare = d.compare === true;
    var out = { compare: compare, linked: 0, fresh: [], lost: [], hint: '', pending: pending(topicId, ctx) };
    (d.pages || []).forEach(function (pg) {
      if (pg.answers > 0) out.linked++;
      if (!compare) return;
      if (pg.status === 'neu') out.fresh.push(pg);
      else if (pg.status === 'nicht_mehr') out.lost.push(pg);
    });
    if (!compare) out.hint = d.compare_notice ? TEXT.noPrevious + d.compare_notice + '.' : TEXT.hintOff;
    return out;
  }

  window.CvzOwnPagesView = { render: render, reset: reset, urlFor: urlFor, data: data, pending: pending, promptPages: promptPages, summary: summary };
})();
