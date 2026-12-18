/**
 * Convertlyze - Ausgeblendete Anfragen zurückholen (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/hidden-keywords.js
 *
 * Zweck: Im Tab Daten, Bereich Search Console, steht unter der Tabelle ein aufklappbarer Bereich
 * "Ausgeblendete Anfragen (N)". Er listet alle inaktiven Anfragen des Themas: vom Themenfilter ausgeblendet,
 * von der Search Console nicht mehr geliefert oder von Hand per "×" entfernt. Jede lässt sich zurückholen und bleibt
 * dann aktiv, bis sie wieder entfernt wird. Die Liste ist durchsuchbar und nach Impressionen sortiert.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/hidden-keywords.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker den Bereich nicht.
 *
 * API: window.CvzHiddenKeywords
 *   render(deps) -> Element mit dem aufklappbaren Bereich
 *       deps: { topicId, apiFetch, onRestored(), onError(error) }
 * Die Zahl lädt sofort, die Liste erst beim Aufklappen. Rechte prüft der Server.
 * Alle Texte aus der Datenbank gehen per textContent in die Seite.
 */
(function () {
  'use strict';
  if (window.CvzHiddenKeywords) return;

  // Konfiguration
  var LIST_ENDPOINT = '/topics/{id}/keywords/hidden';
  var COUNT_ENDPOINT = '/topics/{id}/keywords/hidden/count';
  var RESTORE_ENDPOINT = '/topics/{id}/keywords/{kw}/restore';
  var PAGE_SIZE = 50;
  var TEAL = 'var(--cvz-teal)';
  var MUTED = 'var(--cvz-text-muted,#8b98a5)';
  var BORDER = 'var(--cvz-border,#30363d)';
  var REASON_TEXT = {
    filter: 'vom Themenfilter ausgeblendet oder nicht mehr in der Search Console',
    entfernt: 'von dir entfernt',
  };
  var EMPTY_TEXT = 'Keine ausgeblendeten oder entfernten Anfragen.';

  // Zustand je Thema, damit Aufklappen, Suche und Seitenzahl das Neuzeichnen des Trackers überstehen.
  var memory = {};
  function stateFor(topicId) {
    if (!memory[topicId]) memory[topicId] = { open: false, query: '', shown: PAGE_SIZE, items: null, count: null };
    return memory[topicId];
  }

  function url(template, topicId, keywordId) {
    return template.replace('{id}', encodeURIComponent(topicId)).replace('{kw}', encodeURIComponent(keywordId || ''));
  }

  function num(v) {
    return v == null ? '-' : Number(v).toLocaleString('de-DE', { maximumFractionDigits: 1 });
  }

  function filtered(items, query) {
    var q = (query || '').trim().toLowerCase();
    if (!q) return items;
    return items.filter(function (it) { return String(it.keyword || '').toLowerCase().indexOf(q) !== -1; });
  }

  function el(tag, css, text) {
    var node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text != null) node.textContent = text;
    return node;
  }

  function summaryLabel(count) {
    return 'Ausgeblendete Anfragen' + (count == null ? '' : ' (' + count + ')');
  }

  function renderRow(item, st, deps, redraw) {
    var row = el('div', 'padding:10px 0;border-top:1px solid ' + BORDER + ';');
    row.className = 'cvz-hidden-kw-row';
    var top = el('div', 'display:flex;align-items:flex-start;justify-content:space-between;gap:12px;');
    var word = el('span', 'font-weight:600;overflow-wrap:anywhere;min-width:0;', item.keyword || '');
    top.appendChild(word);
    var btn = el('button', 'flex-shrink:0;', 'Zurückholen');
    btn.type = 'button';
    btn.className = 'cvz-retry-btn';
    btn.setAttribute('aria-label', '„' + (item.keyword || '') + '“ zurückholen');
    btn.addEventListener('click', function () {
      if (btn.disabled) return;
      btn.disabled = true;
      btn.textContent = 'Wird zurückgeholt …';
      Promise.resolve()
        .then(function () { return deps.apiFetch(url(RESTORE_ENDPOINT, deps.topicId, item.id), { method: 'PATCH' }); })
        .then(function () {
          st.items = (st.items || []).filter(function (it) { return it.id !== item.id; });
          if (st.count != null) st.count = Math.max(0, st.count - 1);
          redraw();
          if (deps.onRestored) deps.onRestored(item);
        })
        .catch(function (error) {
          btn.disabled = false;
          btn.textContent = 'Zurückholen';
          if (deps.onError) deps.onError(error);
        });
    });
    top.appendChild(btn);
    row.appendChild(top);
    var facts = [REASON_TEXT[item.reason] || REASON_TEXT.filter, 'Impressionen ' + num(item.impressions),
      'Klicks ' + num(item.clicks), 'Position ' + num(item.position)];
    row.appendChild(el('div', 'margin-top:4px;font-size:12px;color:' + MUTED + ';', facts.join(' · ')));
    return row;
  }

  function renderBody(body, st, deps, redraw) {
    body.textContent = '';
    if (st.items === null) {
      body.appendChild(el('p', 'margin:8px 0;color:' + MUTED + ';', 'Wird geladen …'));
      return;
    }
    if (!st.items.length) {
      body.appendChild(el('p', 'margin:8px 0;color:' + MUTED + ';', EMPTY_TEXT));
      return;
    }
    var label = el('label', 'display:block;margin:8px 0 4px;font-size:12px;color:' + MUTED + ';', 'Anfragen durchsuchen');
    var input = el('input', 'width:100%;box-sizing:border-box;margin-bottom:8px;');
    input.type = 'search';
    input.className = 'cvz-changelog-custom-input';
    input.id = 'cvz-hidden-kw-search-' + deps.topicId;
    label.htmlFor = input.id;
    input.value = st.query;
    body.appendChild(label);
    body.appendChild(input);

    var list = el('div');
    var more = el('button', 'margin-top:8px;', '');
    more.type = 'button';
    more.className = 'cvz-retry-btn';

    function drawList() {
      var hits = filtered(st.items, st.query);
      list.textContent = '';
      if (!hits.length) list.appendChild(el('p', 'margin:8px 0;color:' + MUTED + ';', 'Keine Anfrage enthält diesen Text.'));
      hits.slice(0, st.shown).forEach(function (it) { list.appendChild(renderRow(it, st, deps, redraw)); });
      var rest = hits.length - st.shown;
      more.style.display = rest > 0 ? '' : 'none';
      more.textContent = 'Weitere ' + Math.min(PAGE_SIZE, Math.max(rest, 0)) + ' anzeigen';
    }
    input.addEventListener('input', function () {
      st.query = input.value;
      st.shown = PAGE_SIZE;
      drawList();
    });
    more.addEventListener('click', function () {
      st.shown += PAGE_SIZE;
      drawList();
    });
    body.appendChild(list);
    body.appendChild(more);
    drawList();
  }

  function render(deps) {
    deps = deps || {};
    var st = stateFor(deps.topicId);
    var box = document.createElement('details');
    box.className = 'cvz-hidden-keywords';
    box.style.cssText = 'margin:16px 0 0;padding:10px 12px;border:1px solid ' + BORDER + ';font-size:13px;line-height:1.5;';
    box.open = st.open;
    var summary = el('summary', 'cursor:pointer;color:' + TEAL + ';font-weight:600;', summaryLabel(st.count));
    box.appendChild(summary);
    var hint = el('p', 'margin:6px 0 0;font-size:12px;color:' + MUTED + ';',
      'Zurückgeholte Anfragen bleiben aktiv, auch wenn der Themenfilter sie ablehnt, bis du sie wieder entfernst.');
    box.appendChild(hint);
    var body = el('div');
    box.appendChild(body);

    function redraw() {
      summary.textContent = summaryLabel(st.count);
      if (box.open) renderBody(body, st, deps, redraw);
    }

    function loadList() {
      return Promise.resolve()
        .then(function () { return deps.apiFetch(url(LIST_ENDPOINT, deps.topicId)); })
        .then(function (res) {
          st.items = (res && res.keywords) || [];
          st.count = st.items.length;
          redraw();
        })
        .catch(function (error) {
          st.items = [];
          redraw();
          if (deps.onError) deps.onError(error);
        });
    }

    box.addEventListener('toggle', function () {
      st.open = box.open;
      if (box.open && st.items === null) loadList();
      redraw();
    });

    if (st.count == null) {
      Promise.resolve()
        .then(function () { return deps.apiFetch(url(COUNT_ENDPOINT, deps.topicId)); })
        .then(function (res) { st.count = (res && res.count) || 0; redraw(); })
        .catch(function () { /* ohne Zahl bleibt die Überschrift ohne Klammer */ });
    }
    if (st.open) {
      if (st.items === null) loadList();
      redraw();
    }
    return box;
  }

  // Nach dem Zurückholen lädt der Tracker das Thema neu. Die Liste soll dann frisch vom Server kommen.
  function forget(topicId) {
    var st = memory[topicId];
    if (st) { st.items = null; st.count = null; }
  }

  window.CvzHiddenKeywords = { render: render, forget: forget, PAGE_SIZE: PAGE_SIZE };
})();
