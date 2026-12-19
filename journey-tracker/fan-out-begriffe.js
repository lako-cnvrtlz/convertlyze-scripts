/**
 * Convertlyze - Begriffe der KI-Suchanfragen je Kernfrage im Fan-out-Tab (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/fan-out-begriffe.js
 *
 * Zweck: ChatGPT formuliert seine Suchanfragen in jedem Lauf neu, fast jede ist einmalig. Gleich bleiben die Begriffe
 * darin. Dieses Skript zeigt je Kernfrage die Begriffe, Wortpaare und Dreiergruppen, die ChatGPT über die Frage hinaus
 * sucht, mit der Zahl der Läufe. Die häufigsten 10 stehen sichtbar da, der Rest eingeklappt. Ein Klick auf einen Begriff zeigt die Suchanfragen dazu. Die rohen Suchanfragen
 * stehen eingeklappt darunter. Begriffe und Zahlen rechnet das Backend (frames.haupt der Fan-out-Route).
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/fan-out-begriffe.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript oder liefert das Backend noch keine Begriffe, zeigt der
 * Tracker die bisherige Liste der Suchanfragen.
 *
 * Schnittstelle (window.CvzFanOutTerms):
 *   render(prompt)              Element für den Bereich "Gesamt" einer Kernfrage (Eintrag aus by_prompt), oder null,
 *                               wenn das Backend keine Begriffe liefert
 *   switcher(prompt, onChange)  Umschalter "Hauptformulierung / Mit Kontext", null ohne Läufe mit Kontext. onChange
 *                               zeichnet den Tracker neu.
 *   summary(prompt)             Laufzahlen je Formulierung für die Kopfzeile der Kernfrage, null ohne Begriffe
 *   inFrame(prompt, run)        gehört ein Lauf (by_prompt[].runs) zur gewählten Formulierung, für "Nach Tag"
 *
 * Alle Texte kommen als Text in die Seite, nie als HTML. Farben und Abstände kommen aus den Klassen des Trackers.
 */
(function () {
  'use strict';
  if (window._cvzFanOutTermsInit) return;
  window._cvzFanOutTermsInit = true;

  var FRAMES = [['haupt', 'Hauptformulierung'], ['kontext', 'Mit Kontext']];
  var MAX_VISIBLE_TERMS = 10;   // mehr zusätzliche Begriffe stehen eingeklappt darunter, sonst wird die Liste zu lang
  var MIN_PROMPT_RUNS = 3;   // muss zu fan_out_terms.MIN_PROMPT_RUNS im Backend passen, nur für den Hinweistext
  var TEXT = {
    runs: function (withFo, total) { return 'ChatGPT hat in ' + withFo + ' von ' + total + ' Läufen im Web gesucht.'; },
    few: function (withFo) {
      return 'Noch zu wenige Läufe mit Websuche für eine Aussage (' + withFo + ' von mindestens ' + MIN_PROMPT_RUNS + ').';
    },
    english: function (pct) {
      return pct + ' Prozent der Suchanfragen sind auf Englisch. ChatGPT sucht hier auch in englischen Quellen.';
    },
    heading: 'Was ChatGPT zusätzlich sucht',
    hint: 'Begriffe, die ChatGPT in seinen Suchanfragen verwendet und die nicht in deiner Frage stehen. ' +
      'Prüfe, ob deine Landingpage sie behandelt.',
    noExtra: 'ChatGPT sucht hier nur mit Begriffen aus deiner Frage.',
    asked: function (n) { return 'Begriffe aus deiner Frage (' + n + ')'; },
    more: function (n) { return 'Weitere Begriffe anzeigen (' + n + ')'; },
    raw: function (n) { return 'Alle Suchanfragen anzeigen (' + n + ')'; },
    inRuns: function (x, y) { return 'in ' + x + ' von ' + y + (y === 1 ? ' Lauf' : ' Läufen'); },
    rawCount: function (n) { return n + '×'; },
    termQueries: function (term) { return 'Suchanfragen mit „' + term + '“'; },
    onlyHere: 'nur mit Kontext',
    switchLabel: 'Formulierung wählen',
    summary: function (h, k) {
      var text = h.runs_with_fan_out + ' von ' + h.runs_total + ' Läufen mit Fan-out';
      return k ? text + ', mit Kontext ' + k.runs_with_fan_out + ' von ' + k.runs_total : text;
    },
  };
  var panelSeq = 0;
  var selected = {};   // Kernfrage -> gewählte Formulierung, gilt bis zum Neuladen der Seite

  function hasKontext(prompt) {
    var k = prompt && prompt.frames && prompt.frames.kontext;
    return !!(k && k.runs_total > 0);
  }

  function frameOf(prompt) {
    return selected[prompt.prompt_id] === 'kontext' && hasKontext(prompt) ? 'kontext' : 'haupt';
  }

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function placeholder(text) {
    var p = el('p', 'cvz-card-placeholder-text', text);
    p.style.margin = '0 0 6px';
    return p;
  }

  // Liste der rohen Suchanfragen, eingeklappt (AK-16)
  function rawList(frame) {
    var queries = frame.queries || [];
    var box = el('details', 'cvz-fanout-prompt');
    box.appendChild(el('summary', null, TEXT.raw(frame.query_count || queries.length)));
    var chips = el('div', 'cvz-fanout-chips');
    queries.forEach(function (q) {
      var chip = el('span', 'cvz-fanout-chip', q.query);
      chip.appendChild(el('span', 'cvz-fanout-chip-count', TEXT.rawCount(q.run_count)));
      chips.appendChild(chip);
    });
    box.appendChild(chips);
    return box;
  }

  // Ein Knopf je Begriff. Klick oder Enter öffnet darunter die Suchanfragen mit diesem Begriff (AK-7).
  function termChips(terms, frame, state) {
    var wrap = el('div');
    var chips = el('div', 'cvz-fanout-chips');
    var panel = el('div', 'cvz-fanout-term-queries');
    panel.id = 'cvz-fanout-term-panel-' + (++panelSeq);
    panel.hidden = true;
    terms.forEach(function (t) {
      var btn = el('button', 'cvz-fanout-chip', t.term);
      btn.type = 'button';
      btn.setAttribute('data-cvz-term', t.term);
      btn.setAttribute('aria-expanded', 'false');
      btn.setAttribute('aria-controls', panel.id);
      btn.style.font = 'inherit';
      btn.style.fontSize = '12px';
      btn.style.cursor = 'pointer';
      btn.appendChild(el('span', 'cvz-fanout-chip-count', TEXT.inRuns(t.run_count, frame.runs_with_fan_out)));
      if (t.only_here) {
        var tag = el('span', 'cvz-fanout-chip-count', TEXT.onlyHere);
        tag.style.color = 'var(--cvz-teal)';
        btn.appendChild(tag);
      }
      btn.addEventListener('click', function () { toggle(state, btn, panel, t, frame); });
      chips.appendChild(btn);
    });
    wrap.appendChild(chips);
    wrap.appendChild(panel);
    return wrap;
  }

  // Höchstens ein Begriff ist offen, über alle Gruppen einer Kernfrage hinweg.
  function toggle(state, btn, panel, term, frame) {
    var wasOpen = state.open === btn;
    if (state.open) {
      state.open.setAttribute('aria-expanded', 'false');
      state.open.style.borderColor = '';
      state.openPanel.hidden = true;
      state.openPanel.textContent = '';
    }
    state.open = null;
    state.openPanel = null;
    if (wasOpen) return;
    var queries = frame.queries || [];
    panel.appendChild(el('p', 'cvz-fanout-group-label', TEXT.termQueries(term.term)));
    var list = el('ul');
    list.style.margin = '0 0 12px';
    list.style.paddingLeft = '18px';
    (term.query_refs || []).forEach(function (i) {
      if (queries[i]) list.appendChild(el('li', 'cvz-card-placeholder-text', queries[i].query));
    });
    panel.appendChild(list);
    panel.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    btn.style.borderColor = 'var(--cvz-teal)';
    state.open = btn;
    state.openPanel = panel;
  }

  function render(prompt) {
    var frame = prompt && prompt.frames && prompt.frames[frameOf(prompt)];
    if (!frame) return null;
    var root = el('div', 'cvz-fanout-terms');
    var withFo = frame.runs_with_fan_out || 0;
    root.appendChild(placeholder(TEXT.runs(withFo, frame.runs_total || 0)));
    if (withFo === 0) return root;

    if (!frame.enough_data) {
      root.appendChild(el('p', 'cvz-fanout-warn', TEXT.few(withFo)));
      root.appendChild(rawList(frame));
      return root;
    }
    if (frame.english_hint && typeof frame.english_share === 'number') {
      root.appendChild(placeholder(TEXT.english(Math.round(frame.english_share * 100))));
    }

    var terms = frame.terms || [];
    var extra = terms.filter(function (t) { return !t.in_question; });
    var asked = terms.filter(function (t) { return t.in_question; });
    var state = { open: null, openPanel: null };

    root.appendChild(el('p', 'cvz-fanout-group-label', TEXT.heading));
    root.appendChild(placeholder(TEXT.hint));
    if (extra.length) root.appendChild(termChips(extra.slice(0, MAX_VISIBLE_TERMS), frame, state));
    else root.appendChild(placeholder(TEXT.noExtra));
    if (extra.length > MAX_VISIBLE_TERMS) {
      var moreBox = el('details', 'cvz-fanout-prompt');
      moreBox.appendChild(el('summary', null, TEXT.more(extra.length - MAX_VISIBLE_TERMS)));
      moreBox.appendChild(termChips(extra.slice(MAX_VISIBLE_TERMS), frame, state));
      root.appendChild(moreBox);
    }

    if (asked.length) {
      var askedBox = el('details', 'cvz-fanout-prompt');
      askedBox.appendChild(el('summary', null, TEXT.asked(asked.length)));
      askedBox.appendChild(termChips(asked, frame, state));
      root.appendChild(askedBox);
    }
    root.appendChild(rawList(frame));
    return root;
  }

  function switcher(prompt, onChange) {
    if (!hasKontext(prompt)) return null;
    var current = frameOf(prompt);
    var wrap = el('div', 'cvz-fanout-frame-switch');
    wrap.setAttribute('role', 'group');
    wrap.setAttribute('aria-label', TEXT.switchLabel);
    wrap.style.display = 'inline-flex';
    wrap.style.gap = '6px';
    FRAMES.forEach(function (pair) {
      var b = el('button', 'cvz-weeks-preset-btn' + (pair[0] === current ? ' cvz-weeks-preset-btn-active' : ''), pair[1]);
      b.type = 'button';
      b.setAttribute('data-cvz-fanout-frame', pair[0]);
      b.setAttribute('aria-pressed', pair[0] === current ? 'true' : 'false');
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        if (frameOf(prompt) === pair[0]) return;
        selected[prompt.prompt_id] = pair[0];
        if (typeof onChange === 'function') onChange();
      });
      wrap.appendChild(b);
    });
    return wrap;
  }

  function summary(prompt) {
    var h = prompt && prompt.frames && prompt.frames.haupt;
    if (!h) return null;
    return TEXT.summary(h, hasKontext(prompt) ? prompt.frames.kontext : null);
  }

  function inFrame(prompt, run) {
    if (!prompt || !prompt.frames) return true;
    return ((run && run.frame) || 'haupt') === frameOf(prompt);
  }

  window.CvzFanOutTerms = { render: render, switcher: switcher, summary: summary, inFrame: inFrame };
})();
