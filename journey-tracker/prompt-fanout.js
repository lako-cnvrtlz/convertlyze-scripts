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
 *   frameLabel(run)                                   "Mit Kontext" für Antworten der Formulierung, sonst null
 *   Bearbeiten, Löschen und Ergänzen der Formulierung "mit Kontext" direkt im Block (SPEC-035, Story 5). Löschen
 *   braucht einen zweiten Klick, damit kein Browser-Dialog nötig ist. Prüfen und Versionieren macht der Server.
 *   askedText(run, data)                              gestellter Text dieser Antwort aus data.frame_texts, sonst null
 *   popupFilter(runs, frame)                          Läufe der Antwortliste nach Formulierung filtern (alle, haupt, kontext), AK-35
 *   popupSwitch(runs, current, onPick)                Umschalter für die Antwortliste oder null ohne Läufe "mit Kontext"
 *
 * Formulierungen (SPEC-035, Story 2): Hat die Kernfrage eine Formulierung "mit Kontext", zeigt der Block oben den
 * Umschalter "Beide / Hauptformulierung / Mit Kontext" (Standard Beide), die Zahlen der Auswahl, den Hinweis, wenn die
 * Formulierung einen Unterschied macht, und jede Formulierung mit Text, Antworten und Quoten. Ein Klick lädt die
 * Details mit frame=... und zeichnet neu, Fan-out und Zahlen gelten dann nur für die gewählte Formulierung.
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
    framesHeading: 'Formulierungen dieser Frage',
    switchLabel: 'Formulierung wählen',
    newTag: 'neu',
    stats: function (s) {
      return s.answers + (s.answers === 1 ? ' Antwort' : ' Antworten') + ', Nennungsquote ' + pct(s.mention_rate) +
        ', Verlinkungsquote ' + pct(s.link_rate);
    },
    hint: function (h) {
      return h.text + ': Hauptformulierung ' + pct(h.haupt_rate) + ', mit Kontext ' + pct(h.kontext_rate) + ' Nennungsquote.';
    },
  };
  TEXT.edit = 'Bearbeiten';
  TEXT.del = 'Löschen';
  TEXT.delSure = 'Wirklich löschen?';
  TEXT.add = 'Formulierung mit Kontext ergänzen';
  TEXT.save = 'Speichern';
  TEXT.cancel = 'Abbrechen';
  TEXT.frameHint = '15 bis 40 Wörter: zuerst Rolle oder Situation, dann die Frage.';
  var editing = {};   // Thema|Kernfrage -> {frameId, text} während Bearbeiten oder Ergänzen
  var sureDel = {};   // Thema|Kernfrage -> true nach dem ersten Klick auf Löschen
  var errors = {};    // Thema|Kernfrage -> Fehlertext der letzten Aktion
  var SWITCH = [['beide', 'Beide'], ['haupt', 'Hauptformulierung'], ['kontext', 'Mit Kontext']];

  function pct(v) { return (v === null || v === undefined) ? 'keine Daten' : String(v).replace('.', ',') + ' %'; }

  var cache = {};     // Schlüssel -> Antwort der Route oder null (Fehler)
  var loading = {};   // Schlüssel -> Promise
  var selected = {};  // Thema|Kernfrage -> gewählte Formulierung im Umschalter
  var last = {};      // Thema|Kernfrage -> {apiFetch, onDone} aus dem letzten load, damit der Umschalter neu laden kann

  function frameOf(topicId, promptId) { return selected[topicId + '|' + promptId] || 'beide'; }
  function withFrame(query, frame) {
    if (frame === 'beide') return query || '';
    return (query ? query + '&' : '') + 'frame=' + encodeURIComponent(frame);
  }
  function key(topicId, promptId, query) {
    return topicId + '|' + promptId + '|' + withFrame(query, frameOf(topicId, promptId));
  }

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function load(apiFetch, topicId, promptId, query, onDone) {
    if (!topicId || !promptId || typeof apiFetch !== 'function') return Promise.resolve();
    last[topicId + '|' + promptId] = { apiFetch: apiFetch, onDone: onDone };
    var k = key(topicId, promptId, query);
    var fullQuery = withFrame(query, frameOf(topicId, promptId));
    if (k in cache) return Promise.resolve();
    if (loading[k]) return loading[k];
    var url = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/details' +
      (fullQuery ? '?' + fullQuery : '');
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

  function switchRow(topicId, promptId, query) {
    var row = el('div', 'cvz-persona-filter');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', TEXT.switchLabel);
    row.style.margin = '4px 0 8px';
    var current = frameOf(topicId, promptId);
    SWITCH.forEach(function (pair) {
      var b = el('button', 'cvz-persona-chip' + (current === pair[0] ? ' cvz-persona-chip-active' : ''), pair[1]);
      b.type = 'button';
      b.setAttribute('data-cvz-frame-switch', pair[0]);
      b.setAttribute('aria-pressed', current === pair[0] ? 'true' : 'false');
      b.addEventListener('click', function () {
        selected[topicId + '|' + promptId] = pair[0];
        var l = last[topicId + '|' + promptId] || {};
        if (key(topicId, promptId, query) in cache) { if (typeof l.onDone === 'function') l.onDone(); return; }
        load(l.apiFetch, topicId, promptId, query, l.onDone);
      });
      row.appendChild(b);
    });
    return row;
  }

  function redrawFor(k2) { var l = last[k2] || {}; if (typeof l.onDone === 'function') l.onDone(); }

  function button(cls, text, attr, onClick) {
    var b = el('button', cls, text);
    b.type = 'button';
    b.setAttribute(attr, '');
    b.addEventListener('click', onClick);
    return b;
  }

  function mutate(topicId, promptId, query, method, url, body) {
    var k2 = topicId + '|' + promptId, l = last[k2] || {};
    if (typeof l.apiFetch !== 'function') return Promise.resolve();
    delete errors[k2];
    return Promise.resolve()
      .then(function () { return l.apiFetch(url, body ? { method: method, body: body } : { method: method }); })
      .then(function () {
        delete editing[k2];
        delete sureDel[k2];
        Object.keys(cache).forEach(function (k) { if (k.indexOf(k2 + '|') === 0) delete cache[k]; });
        return load(l.apiFetch, topicId, promptId, query, l.onDone);
      })
      .catch(function (e) {
        errors[k2] = (e && e.message) || 'Die Formulierung konnte nicht gespeichert werden.';
        redrawFor(k2);
      });
  }

  function frameEditor(topicId, promptId, query) {
    var k2 = topicId + '|' + promptId, ed = editing[k2];
    var box = el('div', 'cvz-prompt-frame-edit');
    var ta = el('textarea', 'cvz-create-input');
    ta.rows = 3;
    ta.style.width = '100%';
    ta.value = ed.text || '';
    ta.setAttribute('data-cvz-frame-text', '');
    ta.setAttribute('aria-label', 'Formulierung mit Kontext');
    ta.addEventListener('input', function () { ed.text = ta.value; });
    box.appendChild(ta);
    box.appendChild(el('p', 'cvz-card-placeholder-text', TEXT.frameHint));
    var base = '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/frames';
    box.appendChild(button('cvz-retry-btn', TEXT.save, 'data-cvz-frame-save', function () {
      if (!(ed.text || '').trim()) return;
      if (ed.frameId) mutate(topicId, promptId, query, 'PATCH', base + '/' + encodeURIComponent(ed.frameId), { frame_text: ed.text.trim() });
      else mutate(topicId, promptId, query, 'POST', base, { frame_text: ed.text.trim() });
    }));
    box.appendChild(document.createTextNode(' '));
    box.appendChild(button('cvz-archive-btn', TEXT.cancel, 'data-cvz-frame-cancel', function () {
      delete editing[k2]; delete errors[k2]; redrawFor(k2);
    }));
    return box;
  }

  function frameActions(topicId, promptId, query, f) {
    var k2 = topicId + '|' + promptId;
    var row = el('div', null);
    row.appendChild(button('cvz-archive-btn', TEXT.edit, 'data-cvz-frame-edit', function () {
      editing[k2] = { frameId: f.id, text: f.text }; delete sureDel[k2]; redrawFor(k2);
    }));
    row.appendChild(document.createTextNode(' '));
    row.appendChild(button('cvz-archive-btn', sureDel[k2] ? TEXT.delSure : TEXT.del, 'data-cvz-frame-delete', function () {
      if (!sureDel[k2]) { sureDel[k2] = true; redrawFor(k2); return; }
      mutate(topicId, promptId, query, 'DELETE',
        '/topics/' + encodeURIComponent(topicId) + '/prompts/' + encodeURIComponent(promptId) + '/frames/' + encodeURIComponent(f.id));
    }));
    return row;
  }

  function addPart(wrap, topicId, promptId, query) {
    var k2 = topicId + '|' + promptId;
    if (editing[k2]) wrap.appendChild(frameEditor(topicId, promptId, query));
    else wrap.appendChild(button('cvz-archive-btn', TEXT.add, 'data-cvz-frame-add', function () {
      editing[k2] = { frameId: null, text: '' }; redrawFor(k2);
    }));
    if (errors[k2]) wrap.appendChild(el('p', 'cvz-create-error', errors[k2]));
  }

  function framesPart(wrap, data, topicId, promptId, query) {
    wrap.appendChild(el('p', 'cvz-changelog-guided-label', TEXT.framesHeading));
    wrap.appendChild(switchRow(topicId, promptId, query));
    if (data.summary) wrap.appendChild(el('p', 'cvz-fanout-coverage', TEXT.stats(data.summary)));
    if (data.hint) wrap.appendChild(el('p', 'cvz-changelog-guided-label', TEXT.hint(data.hint)));
    var list = el('ul', 'cvz-prompt-frames-list');
    list.style.margin = '4px 0 12px';
    list.style.paddingLeft = '18px';
    data.frames.forEach(function (f) {
      var li = el('li', null);
      li.setAttribute('data-cvz-frame-row', f.frame);
      var head = el('span', 'cvz-changelog-guided-label', f.label);
      li.appendChild(head);
      if (f.is_new) li.appendChild(el('span', 'cvz-persona-chip', TEXT.newTag));
      var k2 = topicId + '|' + promptId;
      if (f.frame === 'kontext' && editing[k2] && editing[k2].frameId === f.id) li.appendChild(frameEditor(topicId, promptId, query));
      else li.appendChild(el('div', null, f.text));
      li.appendChild(el('div', 'cvz-card-placeholder-text', TEXT.stats(f)));
      if (f.frame === 'kontext' && f.id && !(editing[k2] && editing[k2].frameId === f.id)) li.appendChild(frameActions(topicId, promptId, query, f));
      if (f.frame === 'kontext' && errors[k2]) li.appendChild(el('p', 'cvz-create-error', errors[k2]));
      list.appendChild(li);
    });
    wrap.appendChild(list);
  }

  function frameLabel(run) {
    return run && run.frame === 'kontext' ? 'Mit Kontext' : null;
  }

  // Gestellter Text einer Antwort der Formulierung "mit Kontext" (frame_texts aus der Antwortliste), sonst null
  function askedText(run, data) {
    if (!run || run.frame !== 'kontext' || !data || !data.frame_texts) return null;
    return data.frame_texts[run.frame_id] || null;
  }

  function block(topicId, promptId, query) {
    var data = cache[key(topicId, promptId, query)];
    if (!data) return null;
    var fo = data.fan_out;
    var hasFrames = (data.frames || []).length >= 2;
    var canAdd = (data.frames || []).length === 1;   // nur Hauptformulierung: Ergänzen anbieten
    if (!hasFrames && !canAdd && (!fo || !fo.runs_total)) return null;
    var wrap = el('div', 'cvz-prompt-fanout');
    wrap.style.marginTop = '12px';
    if (hasFrames) framesPart(wrap, data, topicId, promptId, query);
    else if (canAdd) addPart(wrap, topicId, promptId, query);
    if (!fo || !fo.runs_total) return wrap;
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

  // Antwortliste (SPEC-035, AK-35): Läufe nach Formulierung filtern. Läufe ohne frame gelten als Hauptformulierung.
  // Ohne gültige Wahl gilt die Hauptformulierung, einen Knopf "Alle" gibt es nicht.
  var POPUP_SWITCH = [['haupt', 'Hauptformulierung'], ['kontext', 'Mit Kontext']];

  function popupFilter(runs, frame) {
    var list = runs || [];
    var wantContext = frame === 'kontext';
    return list.filter(function (r) { return (r && r.frame === 'kontext') === wantContext; });
  }

  // Umschalter für das Antwort-Fenster. Nur sichtbar, wenn die Kernfrage Läufe der Formulierung "mit Kontext" hat.
  function popupSwitch(runs, current, onPick) {
    var hasContext = (runs || []).some(function (r) { return r && r.frame === 'kontext'; });
    if (!hasContext) return null;
    var row = el('div', 'cvz-persona-filter');
    row.setAttribute('role', 'group');
    row.setAttribute('aria-label', 'Formulierung der Antworten');
    row.style.margin = '8px 0';
    var active = current === 'kontext' ? 'kontext' : 'haupt';
    POPUP_SWITCH.forEach(function (pair) {
      var b = el('button', 'cvz-persona-chip' + (active === pair[0] ? ' cvz-persona-chip-active' : ''), pair[1]);
      b.type = 'button';
      b.setAttribute('data-cvz-popup-frame-switch', pair[0]);
      b.setAttribute('aria-pressed', active === pair[0] ? 'true' : 'false');
      b.addEventListener('click', function () { if (typeof onPick === 'function') onPick(pair[0]); });
      row.appendChild(b);
    });
    return row;
  }

  window.CvzPromptFanOut = { load: load, block: block, coverage: coverage, frameLabel: frameLabel, askedText: askedText,
    popupFilter: popupFilter, popupSwitch: popupSwitch };
})();
