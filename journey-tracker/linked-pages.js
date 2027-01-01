/**
 * Convertlyze - "Wer wird hier verlinkt?" und "Wer steht in der KI-Übersicht?" in der Journey (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/linked-pages.js
 *
 * Zweck: Zeigt je Frage die meistverlinkten fremden Seiten für den gewählten Zeitraum und das gewählte KI-System.
 * Geladen wird erst beim Aufklappen (GET /topics/{id}/prompts/{promptId}/linked-pages), der Server zählt.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/linked-pages.js"></script>
 *
 * Fehlt dieses Skript, sieht die Journey aus wie ohne die Funktion.
 *
 * Schnittstelle (window.CvzLinkedPages):
 *   box(topicId, promptId, ctx)  Element mit Knopf und Liste. ctx: { apiFetch(url), query (Zeitraum), channel }
 *   phaseBox(topicId, phase, ctx)  Seiten der Google-KI-Übersicht je Keyword (GET /topics/{id}/aio-pages), unabhängig vom KI-System
 *   reset(topicId)               verwirft die geladenen Listen des Themas
 */
(function () {
  'use strict';
  if (window.CvzLinkedPages) return;

  var TEXT = {
    toggle: 'Wer wird hier verlinkt?',
    loading: 'Wird geladen',
    failed: 'Die Seiten sind gerade nicht verfügbar. Bitte versuche es gleich noch einmal.',
    empty: 'In diesem Zeitraum wurde keine fremde Seite verlinkt.',
    more: 'Weitere Seiten von Wettbewerbern',
    competitor: 'Wettbewerber',
    note: 'Nur verlinkte Seiten. Marken, die nur genannt werden, haben keine Seite.',
  };

  var AIO = {
    toggle: 'Wer steht in der KI-Übersicht?',
    none: 'Keine KI-Übersicht im Zeitraum.',
    unresolvedOne: ' Quelle ohne auflösbare Adresse',
    unresolved: ' Quellen ohne auflösbare Adresse',
    note: 'Gemessen werden höchstens 10 Keywords je Thema, einmal am Tag. Wenige Messtage sagen wenig aus.',
  };

  var cache = {};  // Adresse -> { data } | { error } | { pending: Promise }
  var open = {};   // Thema|Frage -> true

  function el(tag, css, text) {
    var node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  var MUTED = 'color:var(--cvz-text-muted,#B7CAC6);';

  function answersText(n, total) { return 'in ' + n + ' von ' + total + (total === 1 ? ' Antwort' : ' Antworten'); }
  function daysText(n, total) { return 'an ' + n + ' von ' + total + (total === 1 ? ' Messtag' : ' Messtagen'); }

  function row(page, total, amount) {
    var li = el('li', 'padding:4px 0;overflow-wrap:anywhere;');
    var safe = /^https?:\/\//i.test(page.url);
    var link = el(safe ? 'a' : 'span', 'color:inherit;', page.domain + (page.path === '/' ? '' : page.path));
    if (safe) {
      link.href = page.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    li.appendChild(link);
    li.appendChild(el('span', MUTED + 'margin-left:8px;', amount(page.answers, total)));
    if (page.competitor) {
      li.appendChild(el('span', 'margin-left:8px;font-weight:700;color:var(--cvz-amber,#c98e2a);', TEXT.competitor));
    }
    return li;
  }

  function list(pages, total, amount) {
    var ul = el('ul', 'list-style:none;margin:0;padding:0;');
    pages.forEach(function (p) { ul.appendChild(row(p, total, amount)); });
    return ul;
  }

  function message(panel, text, css) { panel.appendChild(el('p', MUTED + (css || 'margin:4px 0;'), text)); }

  function pages(panel, sel, total, amount) {
    panel.appendChild(list(sel.pages, total, amount));
    if (sel.more_competitors.length) {
      message(panel, TEXT.more, 'margin:8px 0 2px;');
      panel.appendChild(list(sel.more_competitors, total, amount));
    }
  }

  function fillPrompt(panel, data, channel) {
    var sel = data[channel] || data.all;
    if (!sel.pages.length) message(panel, TEXT.empty);
    else pages(panel, sel, sel.answers, answersText);
    message(panel, TEXT.note, 'margin:6px 0 0;font-size:11px;');
  }

  function fillPhase(panel, data) {
    data.keywords.forEach(function (k) {
      panel.appendChild(el('p', 'margin:8px 0 2px;font-weight:700;overflow-wrap:anywhere;', k.keyword));
      if (!k.days) { message(panel, AIO.none); return; }
      if (!k.pages.length) message(panel, TEXT.empty);
      else pages(panel, k, k.days, daysText);
      if (k.unresolved) message(panel, k.unresolved + (k.unresolved === 1 ? AIO.unresolvedOne : AIO.unresolved), 'margin:2px 0;font-size:11px;');
    });
    message(panel, AIO.note, 'margin:8px 0 0;font-size:11px;');
  }

  function fill(panel, entry, render) {
    panel.textContent = '';
    if (!entry || entry.pending) message(panel, TEXT.loading);
    else if (entry.error) message(panel, TEXT.failed);
    else render(panel, entry.data);
  }

  function load(url, apiFetch, field) {
    var entry = cache[url];
    if (entry && !entry.error) return entry;
    entry = cache[url] = { url: url };
    entry.pending = Promise.resolve()
      .then(function () { return apiFetch(url); })
      .then(function (data) {
        if (!data || !data[field]) throw new Error('Antwort ohne Daten');
        entry.data = data;
      })
      .catch(function (e) {
        console.error('[CVZ Visibility] Verlinkte Seiten konnten nicht geladen werden:', e);
        entry.error = true;
      })
      .then(function () { entry.pending = null; });
    return entry;
  }

  // Knopf mit aufklappbarer Liste. field: Pflichtfeld der Antwort, render(panel, data) zeichnet sie.
  function toggle(key, url, label, field, apiFetch, render) {
    var wrap = el('div', 'font-size:12px;margin-top:4px;');
    var button = el('button', 'background:none;border:0;padding:4px 0;cursor:pointer;font:inherit;text-decoration:underline;' + MUTED, label);
    button.type = 'button';
    var panel = el('div');
    wrap.appendChild(button);
    wrap.appendChild(panel);

    function show() {
      button.setAttribute('aria-expanded', open[key] ? 'true' : 'false');
      panel.style.display = open[key] ? '' : 'none';
      if (!open[key]) return;
      var entry = load(url, apiFetch, field);
      fill(panel, entry, render);
      if (entry.pending) entry.pending.then(function () { fill(panel, entry, render); });
    }

    button.addEventListener('click', function () {
      open[key] = !open[key];
      show();
    });
    // Ein gescheiterter Abruf wird beim bloßen Neuzeichnen nicht wiederholt, erst beim erneuten Aufklappen.
    if (open[key] && cache[url] && cache[url].error) {
      button.setAttribute('aria-expanded', 'true');
      fill(panel, cache[url], render);
    } else {
      show();
    }
    return wrap;
  }

  function box(topicId, promptId, ctx) {
    var url = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/linked-pages' +
      (ctx.query ? '?' + ctx.query : '');
    return toggle(topicId + '|' + promptId, url, TEXT.toggle, 'all', ctx.apiFetch,
      function (panel, data) { fillPrompt(panel, data, ctx.channel); });
  }

  function phaseBox(topicId, phase, ctx) {
    var url = '/topics/' + encodeURIComponent(topicId) + '/aio-pages?phase=' + encodeURIComponent(phase) + (ctx.query ? '&' + ctx.query : '');
    return toggle(topicId + '|aio|' + phase, url, AIO.toggle, 'keywords', ctx.apiFetch, fillPhase);
  }

  function reset(topicId) {
    var prefix = '/topics/' + encodeURIComponent(topicId) + '/';
    Object.keys(cache).forEach(function (url) { if (url.indexOf(prefix) === 0) delete cache[url]; });
  }

  window.CvzLinkedPages = { box: box, phaseBox: phaseBox, reset: reset };
})();
