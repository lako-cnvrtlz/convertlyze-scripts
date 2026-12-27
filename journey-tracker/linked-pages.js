/**
 * Convertlyze - "Wer wird hier verlinkt?" unter den Fragen der Journey (KI-Sichtbarkeits-Tracker)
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

  var cache = {};  // Adresse -> { data } | { error } | { pending: Promise }
  var open = {};   // Thema|Frage -> true

  function el(tag, css, text) {
    var node = document.createElement(tag);
    if (css) node.style.cssText = css;
    if (text !== undefined) node.textContent = String(text);
    return node;
  }

  var MUTED = 'color:var(--cvz-text-muted,#8b98a5);';

  function row(page, total) {
    var li = el('li', 'padding:4px 0;overflow-wrap:anywhere;');
    var safe = /^https?:\/\//i.test(page.url);
    var link = el(safe ? 'a' : 'span', 'color:inherit;', page.domain + (page.path === '/' ? '' : page.path));
    if (safe) {
      link.href = page.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
    }
    li.appendChild(link);
    li.appendChild(el('span', MUTED + 'margin-left:8px;', 'in ' + page.answers + ' von ' + total + (total === 1 ? ' Antwort' : ' Antworten')));
    if (page.competitor) {
      li.appendChild(el('span', 'margin-left:8px;font-weight:700;color:var(--cvz-amber,#c98e2a);', TEXT.competitor));
    }
    return li;
  }

  function list(pages, total) {
    var ul = el('ul', 'list-style:none;margin:0;padding:0;');
    pages.forEach(function (p) { ul.appendChild(row(p, total)); });
    return ul;
  }

  function fill(panel, entry, channel) {
    panel.textContent = '';
    if (!entry || entry.pending) { panel.appendChild(el('p', MUTED + 'margin:4px 0;', TEXT.loading)); return; }
    if (entry.error) { panel.appendChild(el('p', MUTED + 'margin:4px 0;', TEXT.failed)); return; }
    var sel = entry.data[channel] || entry.data.all;
    if (!sel.pages.length) {
      panel.appendChild(el('p', MUTED + 'margin:4px 0;', TEXT.empty));
    } else {
      panel.appendChild(list(sel.pages, sel.answers));
      if (sel.more_competitors.length) {
        panel.appendChild(el('p', MUTED + 'margin:8px 0 2px;', TEXT.more));
        panel.appendChild(list(sel.more_competitors, sel.answers));
      }
    }
    panel.appendChild(el('p', MUTED + 'margin:6px 0 0;font-size:11px;', TEXT.note));
  }

  function load(url, apiFetch) {
    var entry = cache[url];
    if (entry && !entry.error) return entry;
    entry = cache[url] = { url: url };
    entry.pending = Promise.resolve()
      .then(function () { return apiFetch(url); })
      .then(function (data) {
        if (!data || !data.all) throw new Error('Antwort ohne Daten');
        entry.data = data;
      })
      .catch(function (e) {
        console.error('[CVZ Visibility] Verlinkte Seiten konnten nicht geladen werden:', e);
        entry.error = true;
      })
      .then(function () { entry.pending = null; });
    return entry;
  }

  function box(topicId, promptId, ctx) {
    var url = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/linked-pages' +
      (ctx.query ? '?' + ctx.query : '');
    var key = topicId + '|' + promptId;
    var wrap = el('div', 'font-size:12px;margin-top:4px;');
    var button = el('button', 'background:none;border:0;padding:4px 0;cursor:pointer;font:inherit;text-decoration:underline;' + MUTED, TEXT.toggle);
    button.type = 'button';
    var panel = el('div');
    wrap.appendChild(button);
    wrap.appendChild(panel);

    function show() {
      button.setAttribute('aria-expanded', open[key] ? 'true' : 'false');
      panel.style.display = open[key] ? '' : 'none';
      if (!open[key]) return;
      var entry = load(url, ctx.apiFetch);
      fill(panel, entry, ctx.channel);
      if (entry.pending) entry.pending.then(function () { fill(panel, entry, ctx.channel); });
    }

    button.addEventListener('click', function () {
      open[key] = !open[key];
      show();
    });
    // Ein gescheiterter Abruf wird beim bloßen Neuzeichnen nicht wiederholt, erst beim erneuten Aufklappen.
    if (open[key] && cache[url] && cache[url].error) {
      button.setAttribute('aria-expanded', 'true');
      fill(panel, cache[url], ctx.channel);
    } else {
      show();
    }
    return wrap;
  }

  function reset(topicId) {
    var prefix = '/topics/' + encodeURIComponent(topicId) + '/';
    Object.keys(cache).forEach(function (url) { if (url.indexOf(prefix) === 0) delete cache[url]; });
  }

  window.CvzLinkedPages = { box: box, reset: reset };
})();
