/*
 * Seitenplaner, Scheibe 2: Oberfläche für Links, Zuordnung, Prüfliste und Rückgängig (SPEC-065 AK-22 bis AK-30c).
 * Zweck: Liefert die Bausteine, die planerUi.js in den Baum und in den Briefing-Bereich einsetzt:
 * topicTools (Rückgängig, Wiederholen, Link anlegen mit Formular), checks (Prüfliste mit Sprung zur Seite)
 * und pagePanel (Links der gewählten Seite, Link entfernen, Zuordnung unter eine Pillar Page).
 * Einbindung: nach planerLinks.js, planerChecks.js und planerHistory.js, vor planerUi.js. Ohne diese Skripte bleibt der Baum voll nutzbar.
 * Alle Texte aus Nutzereingaben werden als Text eingesetzt, nie als HTML.
 * Ergebnis: window.CVZ_PLANNER_LINKS_UI
 *
 * Der Aufrufer (planerUi.js) übergibt einen Kontext ctx mit: stand() (aktueller Stand), ui (Zustand der Oberfläche),
 * hist (Verlauf), el, button, field, plural, persist, render, ask.
 */
(function () {
  'use strict';
  if (window._cvlyPlannerLinksUiInit) return;
  var K = window.CVZ_PLANNER_LINKS;
  var X = window.CVZ_PLANNER_CHECKS;
  var H = window.CVZ_PLANNER_HISTORY;
  if (!K || !X || !H) return;
  window._cvlyPlannerLinksUiInit = true;

  var STYLE_ID = 'cvz-planner-links-style';

  var MESSAGES = {
    text: 'Bitte gib Ankertext und Grund an. Beides ist Pflicht.',
    selbst: 'Eine Seite kann nicht auf sich selbst verlinken.',
    doppelt: 'Zwischen diesen beiden Seiten gibt es in dieser Richtung schon einen Link.',
    limit_links: 'Ein Topic kann höchstens 150 Links haben. Das ist die Grenze.',
    seite: 'Wähle zwei Seiten aus.',
    gleich: 'Die Seite hängt schon dort.',
    schleife: 'Das geht nicht: Die Seite würde unter sich selbst oder unter ihrer eigenen Unterseite hängen.',
    eltern_typ: 'Nur Pillar Pages können Unterseiten haben.',
    sonst: 'Das hat nicht geklappt. Bitte versuche es noch einmal.'
  };

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-pl button:disabled{opacity:.45;cursor:not-allowed;}',
      '.cvz-pl-checks ul,.cvz-pl-links ul{padding-left:0;}',
      '.cvz-pl-checks li,.cvz-pl-links li{border-left:3px solid var(--cvz-pl-muted);padding:4px 8px;margin:6px 0;}',
      '.cvz-pl-checks li[data-check=keine_conversion]{border-left-color:var(--cvz-pl-accent);}'
    ].join('');
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = css;
    document.head.appendChild(s);
  }

  function findTopic(stand, id) {
    for (var i = 0; i < stand.topics.length; i++) if (stand.topics[i].id === id) return stand.topics[i];
    return null;
  }
  function findPage(topic, id) {
    for (var i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === id) return topic.seiten[i];
    return null;
  }
  function titleOf(topic, id) { var p = findPage(topic, id); return p ? p.titel : 'Unbekannte Seite'; }

  // Ist "kandidat" eine Unterseite (auf beliebiger Ebene) von "seite"?
  function istNachfahre(topic, seite, kandidat) {
    var n = 0, cur = findPage(topic, kandidat);
    while (cur && cur.eltern_id) {
      if (cur.eltern_id === seite) return true;
      if (++n > topic.seiten.length) return false;
      cur = findPage(topic, cur.eltern_id);
    }
    return false;
  }

  // Eine Änderung am Aufbau: nur wenn sie gelingt, wird sie ein Schritt für Rückgängig und gespeichert.
  function aendere(ctx, topic, fn) {
    var r = H.aendere(ctx.hist, ctx.stand(), topic.id, fn);
    if (r && r.ok) ctx.persist();
    return r;
  }

  function openLinkForm(ctx, topic, von, zu) {
    var ids = topic.seiten.map(function (p) { return p.id; });
    var v = von && ids.indexOf(von) !== -1 ? von : ids[0];
    var z = zu && ids.indexOf(zu) !== -1 ? zu : (ids.filter(function (id) { return id !== v; })[0] || v);
    ctx.ui.linkForm = { topicId: topic.id, von: v, zu: z, anker: '', grund: '', error: '' };
    ctx.render();
  }

  function linkForm(ctx, topic) {
    var d = ctx.ui.linkForm;
    var el = ctx.el;
    var pre = 'cvz-pl-' + topic.id + '-link-';
    function pages(selected) {
      return topic.seiten.map(function (p) { return el('option', { value: p.id, selected: p.id === selected ? 'selected' : null, text: p.titel }); });
    }
    var from = el('select', { id: pre + 'from', 'data-role': 'link-from' }, pages(d.von));
    var to = el('select', { id: pre + 'to', 'data-role': 'link-to' }, pages(d.zu));
    var anker = el('input', { type: 'text', id: pre + 'anchor', 'data-role': 'link-anchor' });
    var grund = el('input', { type: 'text', id: pre + 'reason', 'data-role': 'link-reason' });
    from.value = d.von; to.value = d.zu; anker.value = d.anker; grund.value = d.grund;
    from.addEventListener('change', function () { d.von = from.value; });
    to.addEventListener('change', function () { d.zu = to.value; });
    anker.addEventListener('input', function () { d.anker = anker.value; });
    grund.addEventListener('input', function () { d.grund = grund.value; });
    return el('div', { class: 'cvz-pl-box', 'data-role': 'link-form' }, [
      el('h4', { text: 'Neuer Link' }),
      ctx.field('Von welcher Seite', pre + 'from', from),
      ctx.field('Zu welcher Seite', pre + 'to', to),
      ctx.field('Ankertext (der anklickbare Text)', pre + 'anchor', anker),
      ctx.field('Grund: Welche Frage stellt sich danach?', pre + 'reason', grund),
      d.error ? el('p', { 'data-role': 'link-error', role: 'alert', class: 'cvz-pl-error', text: d.error }) : null,
      ctx.button('Link speichern', 'link-save', function () {
        var r = aendere(ctx, topic, function () {
          return K.addLink(ctx.stand(), topic.id, { von: d.von, zu: d.zu, ankertext: d.anker, grund: d.grund });
        });
        if (!r.ok) { d.error = MESSAGES[r.grund] || MESSAGES.sonst; ctx.render(); return; }
        ctx.ui.linkForm = null;
        ctx.render();
      }, { primary: true }),
      ctx.button('Abbrechen', 'link-cancel', function () { ctx.ui.linkForm = null; ctx.render(); })
    ]);
  }

  // opts.ohneUndo: In der Diagramm-Ansicht hat das Modul eigene Schaltflächen für Rückgängig und Wiederholen.
  function topicTools(ctx, topic, opts) {
    ensureStyle();
    var el = ctx.el;
    var undo = ctx.button('Rückgängig', 'undo', function () {
      var r = H.rueckgaengig(ctx.hist, ctx.stand(), topic.id);
      if (r.ok) ctx.persist();
      ctx.render();
    });
    var redo = ctx.button('Wiederholen', 'redo', function () {
      var r = H.wiederholen(ctx.hist, ctx.stand(), topic.id);
      if (r.ok) ctx.persist();
      ctx.render();
    });
    undo.disabled = !H.kannRueckgaengig(ctx.hist, topic.id);
    redo.disabled = !H.kannWiederholen(ctx.hist, topic.id);
    var add = ctx.button('Link anlegen', 'add-link', function () { openLinkForm(ctx, topic, null); });
    add.disabled = topic.seiten.length < 2;
    var open = ctx.ui.linkForm && ctx.ui.linkForm.topicId === topic.id;
    return el('div', { 'data-role': 'topic-tools' }, [
      opts && opts.ohneUndo ? null : undo, opts && opts.ohneUndo ? null : redo, add,
      topic.seiten.length < 2 ? el('p', { class: 'cvz-pl-muted', text: 'Für einen Link brauchst du mindestens zwei Seiten.' }) : null,
      open ? linkForm(ctx, topic) : null
    ]);
  }

  function checks(ctx, topic) {
    ensureStyle();
    var el = ctx.el;
    var list = X.pruefe(topic).eintraege;
    var body;
    if (!topic.seiten.length) body = el('p', { class: 'cvz-pl-muted', text: 'Lege Seiten an, dann prüft der Planer den Aufbau.' });
    else if (!list.length) body = el('p', { class: 'cvz-pl-muted', text: 'Keine Lücken gefunden.' });
    else {
      body = el('ul', {}, list.map(function (e) {
        var li = el('li', { 'data-check': e.regel, 'data-check-page': e.seite_id || null });
        if (e.seite_id) {
          var titel = titleOf(topic, e.seite_id);
          li.appendChild(el('strong', { text: titel }));
          li.appendChild(document.createTextNode(' ' + e.text + ' '));
          li.appendChild(ctx.button('Seite öffnen', 'open-check', function () {
            ctx.ui.selected = { topicId: topic.id, pageId: e.seite_id };
            ctx.render();
          }, { aria: 'Seite ' + titel + ' öffnen' }));
        } else li.appendChild(document.createTextNode(e.text));
        return li;
      }));
    }
    return el('div', { class: 'cvz-pl-box cvz-pl-checks', 'data-role': 'checks' }, [el('h4', { text: 'Prüfliste' }), body]);
  }

  function linkItem(ctx, topic, page, l) {
    var el = ctx.el;
    var aus = l.von === page.id;
    var anderes = titleOf(topic, aus ? l.zu : l.von);
    return el('li', { 'data-link': l.id }, [
      el('span', { 'data-role': 'link-text', text: (aus ? 'Link zu "' : 'Link von "') + anderes + '": ' + l.ankertext }),
      el('p', { class: 'cvz-pl-muted', text: 'Grund: ' + l.grund }),
      ctx.button('Link entfernen', 'remove-link', function () {
        ctx.ask('Den Link "' + l.ankertext + '" zwischen "' + titleOf(topic, l.von) + '" und "' + titleOf(topic, l.zu) + '" entfernen?', function () {
          aendere(ctx, topic, function () { return K.removeLink(ctx.stand(), topic.id, l.id); });
        });
      }, { aria: 'Link ' + l.ankertext + ' entfernen' })
    ]);
  }

  function pagePanel(ctx, topic, page) {
    ensureStyle();
    var el = ctx.el;
    var mine = topic.links.filter(function (l) { return l.von === page.id || l.zu === page.id; });
    var pre = 'cvz-pl-' + page.id + '-';
    var opts = [el('option', { value: '', text: 'Direkt unter dem Topic' })];
    topic.seiten.forEach(function (p) {
      if (p.typ !== 'pillar' || p.id === page.id || istNachfahre(topic, page.id, p.id)) return;
      opts.push(el('option', { value: p.id, text: p.titel }));
    });
    var sel = el('select', { id: pre + 'parent', 'data-role': 'page-parent-select' }, opts);
    sel.value = page.eltern_id || '';
    var err = ctx.ui.panelError && ctx.ui.panelError.pageId === page.id ? ctx.ui.panelError.text : '';
    return el('div', { class: 'cvz-pl-box cvz-pl-links', 'data-role': 'page-links' }, [
      el('h4', { text: 'Links dieser Seite' }),
      mine.length ? el('ul', {}, mine.map(function (l) { return linkItem(ctx, topic, page, l); })) : el('p', { class: 'cvz-pl-muted', text: 'Diese Seite hat noch keine Links.' }),
      ctx.button('Link von dieser Seite anlegen', 'add-link-from-page', function () { openLinkForm(ctx, topic, page.id); }),
      ctx.field('Übergeordnete Seite', pre + 'parent', sel),
      err ? el('p', { 'data-role': 'page-parent-error', role: 'alert', class: 'cvz-pl-error', text: err }) : null,
      ctx.button('Zuordnung speichern', 'set-parent', function () {
        var r = aendere(ctx, topic, function () { return K.setParent(ctx.stand(), topic.id, page.id, sel.value || null); });
        ctx.ui.panelError = r.ok ? null : { pageId: page.id, text: MESSAGES[r.grund] || MESSAGES.sonst };
        ctx.render();
      })
    ]);
  }

  window.CVZ_PLANNER_LINKS_UI = { topicTools: topicTools, checks: checks, pagePanel: pagePanel, aendere: aendere, openLinkForm: openLinkForm, MESSAGES: MESSAGES };
})();
