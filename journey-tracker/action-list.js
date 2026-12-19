/**
 * Convertlyze - Maßnahmen als eingeklappte Liste (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/action-list.js
 *
 * Zweck: Der Tab Maßnahmen zeigt je Maßnahme eine Zeile mit Rang, Titel, Wirkung, Status und Kategorie. Ein Klick auf die
 * Zeile klappt den Inhalt auf. Maßnahmen stehen in Gruppen (Phasen der Customer Journey).
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/action-list.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft CvzActionList.render beim Zeichnen des Tabs auf.
 * Fehlt dieses Skript, zeigt der Tracker die bisherigen Karten.
 *
 * Das Skript kennt nur, was die Zeile braucht. Die Statusauswahl und den aufgeklappten Inhalt liefert der Tracker als
 * Funktionen, damit nichts kopiert werden muss. Alle Texte kommen als Text in die Seite, nie als HTML.
 *
 * render(opts) gibt ein Element zurück.
 *   opts.groups: [{ label: 'Erforschung (2)', color: '<CSS-Farbe>', items: [...] }], in der Reihenfolge der Anzeige
 *   item: { key, rank ('#1'), title, impact: { label: 'Hoch', color }, category, note, noteTitle, faded, focus, reason }
 *         focus: Maßnahme steht oben in der Gruppe "Fokus diesen Monat" (die Auswahl trifft der Server), reason: kurzer Grund dazu
 *   opts.open: Objekt { key: true }. Das Skript trägt Auf- und Zuklappen dort ein. Der Tracker hält es zwischen zwei
 *              Zeichnungen, damit aufgeklappte Zeilen offen bleiben. Der Knopf "Alle aufklappen" oder "Alle einklappen"
 *              über der Liste arbeitet auf demselben Objekt.
 *   opts.renderStatus(item): Element mit der Statusauswahl
 *   opts.renderBody(item): Element mit dem Inhalt (wird erst beim ersten Aufklappen gebaut)
 */
(function () {
  'use strict';
  if (window._cvzActionListInit) return;
  window._cvzActionListInit = true;

  var STYLE_ID = 'cvz-action-list-styles';
  var TEXT = { focus: 'Fokus diesen Monat', title: 'Maßnahme', impact: 'Wirkung', status: 'Status', category: 'Kategorie', openAll: 'Alle aufklappen', closeAll: 'Alle einklappen' };

  // Nur Variablen des Trackers (#cvz-visibility-app), keine neuen Farben und keine runden Ecken.
  var CSS = [
    '.cvz-al { display: flex; flex-direction: column; gap: 24px; min-width: 0; max-width: 100%; }',
    '.cvz-al-group { min-width: 0; }',
    '.cvz-al-group-head { display: flex; align-items: center; gap: 8px; margin: 0 0 12px; padding-bottom: 8px; border-bottom: 2px solid var(--cvz-border); font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: .07em; }',
    '.cvz-al-dot { flex: none; width: 10px; height: 10px; background: currentColor; }',
    '.cvz-al-bar { display: flex; justify-content: flex-end; margin-bottom: -12px; }',
    '.cvz-al-all { padding: 6px 12px; font: inherit; font-size: 12px; font-weight: 600; color: var(--cvz-teal); background: transparent; border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-al-all:hover, .cvz-al-all:focus-visible { border-color: var(--cvz-teal); outline: none; }',
    '.cvz-al-head, .cvz-al-row { display: grid; grid-template-columns: minmax(0, 1fr) 84px 176px 150px 20px; grid-template-areas: "main impact status cat chev"; align-items: center; column-gap: 12px; padding: 0 14px; }',
    '.cvz-al-head { margin-bottom: -12px; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: .06em; color: var(--cvz-text-muted); }',
    '.cvz-al-item { margin-bottom: 6px; }',
    '.cvz-al-row { min-height: 46px; box-sizing: border-box; background: var(--cvz-navy-raised); border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-al-row:hover { border-color: var(--cvz-teal); }',
    '.cvz-al-item[data-cvz-faded] .cvz-al-row { opacity: .7; }',
    '.cvz-al-toggle { grid-area: main; display: flex; align-items: baseline; gap: 10px; min-width: 0; padding: 10px 0; text-align: left; font: inherit; color: var(--cvz-text); background: transparent; border: none; cursor: pointer; }',
    '.cvz-al-toggle:focus-visible { outline: 1px solid var(--cvz-teal); outline-offset: 4px; }',
    '.cvz-al-rank { flex: none; min-width: 28px; font-size: 11px; font-weight: 700; color: var(--cvz-text-muted); }',
    '.cvz-al-main { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; min-width: 0; }',
    '.cvz-al-title { font-size: 14px; font-weight: 600; line-height: 1.4; overflow-wrap: anywhere; }',
    '.cvz-al-reason { font-size: 12px; color: var(--cvz-text-muted); overflow-wrap: anywhere; }',
    '.cvz-al-note { padding: 1px 6px; font-size: 11px; color: var(--cvz-text-muted); border: 1px solid var(--cvz-border); }',
    '.cvz-al-impact { grid-area: impact; justify-self: start; padding: 2px 8px; font-size: 11px; font-weight: 600; color: var(--cvz-text); }',
    '.cvz-al-status { grid-area: status; min-width: 0; }',
    '.cvz-al-status select { max-width: 100%; }',
    '.cvz-al-cat { grid-area: cat; font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: .05em; color: var(--cvz-text-muted); overflow-wrap: anywhere; }',
    '.cvz-al-chev { grid-area: chev; justify-self: end; width: 0; height: 0; border-left: 4px solid transparent; border-right: 4px solid transparent; border-top: 5px solid var(--cvz-text-muted); }',
    '.cvz-al-item[data-open] .cvz-al-chev { transform: rotate(180deg); }',
    '.cvz-al-body { box-sizing: border-box; min-width: 0; padding: 14px 16px; border: 1px solid var(--cvz-border); border-top: none; }',
    '.cvz-al-body[hidden] { display: none; }',
    // Smartphone: zwei Reihen je Maßnahme. Oben Rang, Titel und Pfeil, darunter Wirkung, Status und Kategorie.
    '@media (max-width: 600px) {',
    '  .cvz-al-head { display: none; }',
    '  .cvz-al-row { position: relative; grid-template-columns: auto minmax(0, 1fr) auto; grid-template-areas: "main main main" "impact status cat"; row-gap: 4px; padding: 4px 12px 10px; }',
    '  .cvz-al-toggle { padding: 8px 22px 4px 0; }',
    '  .cvz-al-chev { position: absolute; top: 20px; right: 12px; }',
    '  .cvz-al-title { font-size: 15px; }',
    '  .cvz-al-status select { width: 100%; font-size: 16px; }',
    '  .cvz-al-cat { justify-self: end; text-align: right; }',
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
    if (text !== undefined && text !== null) e.textContent = text;
    return e;
  }

  var uid = 0;

  // Eine Maßnahme: Zeile (Klick klappt auf) und Inhalt darunter.
  function buildItem(opts, item, ctx) {
    var open = opts.open;
    var id = ++uid;
    var wrap = el('div', 'cvz-al-item');
    if (item.faded) wrap.setAttribute('data-cvz-faded', '');

    var row = el('div', 'cvz-al-row');
    var toggle = el('button', 'cvz-al-toggle');
    toggle.type = 'button';
    toggle.id = 'cvz-al-toggle-' + id;
    toggle.setAttribute('aria-controls', 'cvz-al-body-' + id);
    var main = el('span', 'cvz-al-main');
    main.appendChild(el('span', 'cvz-al-title', item.title));
    if (item.focus && item.reason) main.appendChild(el('span', 'cvz-al-reason', item.reason));
    if (item.note) {
      var note = el('span', 'cvz-al-note', item.note);
      if (item.noteTitle) note.title = item.noteTitle;
      main.appendChild(note);
    }
    toggle.appendChild(el('span', 'cvz-al-rank', item.rank));
    toggle.appendChild(main);
    row.appendChild(toggle);

    var impact = el('span', 'cvz-al-impact', item.impact && item.impact.label);
    if (item.impact && item.impact.color) impact.style.background = item.impact.color;
    row.appendChild(impact);
    var status = el('span', 'cvz-al-status');
    status.appendChild(opts.renderStatus(item));
    row.appendChild(status);
    row.appendChild(el('span', 'cvz-al-cat', item.category));
    var chev = el('span', 'cvz-al-chev');
    chev.setAttribute('aria-hidden', 'true');
    row.appendChild(chev);

    var body = el('div', 'cvz-al-body');
    body.id = 'cvz-al-body-' + id;
    body.setAttribute('role', 'region');
    body.setAttribute('aria-labelledby', toggle.id);

    function show(isOpen) {
      body.hidden = !isOpen;
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
      if (isOpen) wrap.setAttribute('data-open', ''); else wrap.removeAttribute('data-open');
      if (isOpen && !body.firstChild) body.appendChild(opts.renderBody(item));
    }
    // Ein Handler für die ganze Zeile. Der Knopf löst bei Enter und Leertaste einen Klick aus und läuft hier mit durch.
    // Die Statusauswahl gehört nicht zum Aufklappen.
    row.addEventListener('click', function (e) {
      if (e.target && e.target.closest && e.target.closest('.cvz-al-status')) return;
      if (open[item.key]) delete open[item.key]; else open[item.key] = true;
      show(!!open[item.key]);
      ctx.sync();
    });
    show(!!open[item.key]);
    ctx.shows.push({ key: item.key, show: show });

    wrap.appendChild(row);
    wrap.appendChild(body);
    return wrap;
  }

  // Fokus-Maßnahmen wandern aus ihren Gruppen in eine erste Gruppe. Ohne Markierung bleibt alles, wie es ist.
  // Die Beschriftung "Name (n)" der übrigen Gruppen bekommt die neue Anzahl, leere Gruppen entfallen.
  function withFocusGroup(groups) {
    var focus = [];
    var rest = groups.map(function (g) {
      var keep = (g.items || []).filter(function (i) { if (i.focus) { focus.push(i); return false; } return true; });
      if (keep.length === (g.items || []).length) return g;
      return Object.assign({}, g, { items: keep, label: String(g.label).replace(/\s*\(\d+\)\s*$/, '') + ' (' + keep.length + ')' });
    }).filter(function (g) { return (g.items || []).length; });
    if (!focus.length) return groups;
    focus.sort(function (a, b) { return (parseInt(String(a.rank).replace(/\D/g, ''), 10) || 0) - (parseInt(String(b.rank).replace(/\D/g, ''), 10) || 0); });
    return [{ label: TEXT.focus + ' (' + focus.length + ')', color: 'var(--cvz-teal)', items: focus }].concat(rest);
  }

  function render(opts) {
    injectStyles();
    opts.open = opts.open || {};
    var root = el('div', 'cvz-al');
    var ctx = { shows: [], sync: function () {} };
    var head = el('div', 'cvz-al-head');
    head.setAttribute('aria-hidden', 'true');
    [TEXT.title, TEXT.impact, TEXT.status, TEXT.category, ''].forEach(function (t) { head.appendChild(el('span', '', t)); });
    root.appendChild(head);
    withFocusGroup(opts.groups || []).forEach(function (g) {
      var group = el('div', 'cvz-al-group');
      var gh = el('div', 'cvz-al-group-head');
      gh.setAttribute('role', 'heading');
      gh.setAttribute('aria-level', '3');
      if (g.color) gh.style.color = g.color;
      var dot = el('span', 'cvz-al-dot');
      dot.setAttribute('aria-hidden', 'true');
      gh.appendChild(dot);
      gh.appendChild(el('span', '', g.label));
      group.appendChild(gh);
      (g.items || []).forEach(function (item) { group.appendChild(buildItem(opts, item, ctx)); });
      root.appendChild(group);
    });
    if (ctx.shows.length) root.insertBefore(buildAllButton(opts, ctx), head);
    return root;
  }

  // Ein Knopf für alle Zeilen. Er nennt immer die Aktion, die als Nächstes möglich ist.
  function buildAllButton(opts, ctx) {
    var open = opts.open;
    var bar = el('div', 'cvz-al-bar');
    var btn = el('button', 'cvz-al-all');
    btn.type = 'button';
    function allOpen() { return ctx.shows.every(function (s) { return open[s.key]; }); }
    ctx.sync = function () { btn.textContent = allOpen() ? TEXT.closeAll : TEXT.openAll; };
    btn.addEventListener('click', function () {
      var target = !allOpen();
      ctx.shows.forEach(function (s) {
        if (target) open[s.key] = true; else delete open[s.key];
        s.show(target);
      });
      ctx.sync();
    });
    ctx.sync();
    bar.appendChild(btn);
    return bar;
  }

  window.CvzActionList = { render: render };
})();
