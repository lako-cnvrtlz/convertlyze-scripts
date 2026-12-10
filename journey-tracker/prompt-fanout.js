/**
 * Convertlyze - Suchanfragen der KI und Keywords je Kernfrage (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/prompt-fanout.js
 *
 * Zweck: Beim Aufklappen einer Kernfrage in der Prompt-Ansicht zeigt der Tracker, in welche Suchanfragen ChatGPT die
 * Frage im Web zerlegt (Fan-out) und welche getrackten Keywords darin vorkommen. Im Fan-out-Tab steht die Kennzahl
 * "Keywords, nach denen die KI sucht: X von Y" mit der Liste der Keywords, die in keiner Suchanfrage vorkommen.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/prompt-fanout.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker alles wie bisher, nur ohne diese Blöcke.
 *
 * Schnittstelle (window.CvzPromptFanOut):
 *   load(apiFetch, topicId, promptId, query, onDone)  lädt die Details einmal je Thema, Kernfrage und Zeitraum
 *                                                     (query wie periodQuery des Trackers) und ruft danach onDone auf
 *   block(topicId, promptId, query)                   Element für die aufgeklappte Kernfrage oder null
 *   coverage(keywordCoverage)                         Element für den Fan-out-Tab oder null
 * Alle Texte kommen als Text in die Seite, nie als HTML. Farben und Abstände kommen aus den Klassen des Trackers.
 */
(function () {
  'use strict';
  if (window._cvzPromptFanOutInit) return;
  window._cvzPromptFanOutInit = true;

  var MAX_QUERIES = 10;
  var TEXT = {
    heading: 'Suchanfragen von ChatGPT zu dieser Frage',
    coverage: function (withFo, total) {
      return 'Bei ' + withFo + ' von ' + total + ' ChatGPT-Läufen hat ChatGPT im Web gesucht. Die Suchanfragen wechseln von Lauf zu Lauf, ' +
        'achte auf das, was sich wiederholt.';
    },
    noWeb: 'ChatGPT hat zu dieser Frage nicht im Web gesucht.',
    keywordsHeading: 'Deine Keywords in diesen Suchanfragen',
    noKeywords: 'Keins deiner Keywords kommt in diesen Suchanfragen vor.',
    inQueries: function (n) { return 'in ' + n + (n === 1 ? ' Suchanfrage' : ' Suchanfragen'); },
    moreQueries: function (n) { return 'und ' + n + ' weitere'; },
    covHeading: function (x, y) { return 'Keywords, nach denen die KI sucht: ' + x + ' von ' + y; },
    covFew: function (runs, min) {
      return 'Keywords, nach denen die KI sucht: Noch zu wenige Daten für eine Aussage (' + runs + ' von mindestens ' + min +
        ' ChatGPT-Läufen mit Websuche).';
    },
    covNone: 'Für dieses Thema sind keine Keywords aktiv, deshalb gibt es keinen Abgleich mit den Suchanfragen.',
    covHint: 'Ein Keyword zählt, wenn alle seine Wörter in mindestens einer Suchanfrage von ChatGPT vorkommen.',
    notSearched: 'Sucht die KI nicht: ',
  };

  var cache = {};     // Schlüssel -> Antwort der Route oder null (Fehler)
  var loading = {};   // Schlüssel -> Promise

  function key(topicId, promptId, query) { return topicId + '|' + promptId + '|' + (query || ''); }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function load(apiFetch, topicId, promptId, query, onDone) {
    if (!topicId || !promptId || typeof apiFetch !== 'function') return Promise.resolve();
    var k = key(topicId, promptId, query);
    if (k in cache) return Promise.resolve();
    if (loading[k]) return loading[k];
    var url = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/details' +
      (query ? '?' + query : '');
    loading[k] = Promise.resolve()
      .then(function () { return apiFetch(url); })
      .then(function (data) { cache[k] = data || null; })
      .catch(function (e) {
        cache[k] = null;
        if (window.console) console.warn('[CVZ Visibility] Suchanfragen der Kernfrage nicht ladbar:', e);
      })
      .then(function () {
        delete loading[k];
        if (typeof onDone === 'function') onDone();
      });
    return loading[k];
  }

  function block(topicId, promptId, query) {
    var data = cache[key(topicId, promptId, query)];
    var fo = data && data.fan_out;
    if (!fo || !fo.runs_total) return null;
    var wrap = el('div', 'cvz-prompt-fanout');
    wrap.style.marginTop = '12px';
    wrap.appendChild(el('p', 'cvz-changelog-guided-label', TEXT.heading));
    if (!fo.web_search) {
      wrap.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.noWeb));
      return wrap;
    }
    wrap.appendChild(el('p', 'cvz-fanout-coverage', TEXT.coverage(fo.runs_with_fan_out || 0, fo.runs_total || 0)));

    var queries = fo.queries || [];
    var list = el('ul', 'cvz-prompt-fanout-list');
    list.style.margin = '4px 0 8px';
    list.style.paddingLeft = '18px';
    queries.slice(0, MAX_QUERIES).forEach(function (q) {
      var li = el('li', null);
      li.appendChild(el('span', null, q.query));
      li.appendChild(el('span', 'cvz-card-placeholder-text', ' ' + (q.run_count || 0) + ' ×'));
      list.appendChild(li);
    });
    wrap.appendChild(list);
    if (queries.length > MAX_QUERIES) wrap.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.moreQueries(queries.length - MAX_QUERIES)));

    wrap.appendChild(el('p', 'cvz-changelog-guided-label', TEXT.keywordsHeading));
    var keywords = fo.keywords || [];
    if (!keywords.length) {
      wrap.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.noKeywords));
      return wrap;
    }
    var kwList = el('ul', 'cvz-prompt-fanout-keywords');
    kwList.style.margin = '4px 0 0';
    kwList.style.paddingLeft = '18px';
    keywords.forEach(function (k) {
      var li = el('li', null);
      li.appendChild(el('span', null, k.keyword));
      li.appendChild(el('span', 'cvz-card-placeholder-text', ' ' + TEXT.inQueries(k.query_count || 0)));
      kwList.appendChild(li);
    });
    wrap.appendChild(kwList);
    return wrap;
  }

  function coverage(cov) {
    if (!cov) return null;
    var wrap = el('div', 'cvz-fanout-keyword-coverage');
    wrap.style.margin = '8px 0';
    if (!cov.enough_data) {
      wrap.appendChild(el('p', 'cvz-fanout-coverage', TEXT.covFew(cov.runs_with_fan_out || 0, cov.min_runs || 5)));
      return wrap;
    }
    if (!cov.keyword_count) {
      wrap.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.covNone));
      return wrap;
    }
    wrap.appendChild(el('p', 'cvz-changelog-guided-label', TEXT.covHeading(cov.searched_count || 0, cov.keyword_count)));
    wrap.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.covHint));
    var missing = cov.not_searched || [];
    if (missing.length) wrap.appendChild(el('p', 'cvz-fanout-coverage', TEXT.notSearched + missing.join(', ')));
    return wrap;
  }

  window.CvzPromptFanOut = { load: load, block: block, coverage: coverage };
})();
