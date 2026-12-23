/*
 * Seitenplaner: Aufbau eines Topics
 *
 * Zweck: Kopfzeile (der Name klappt auf und zu), das zuklappbare Formular für
 * neue Seiten und die leisen Aktionen am Ende (Export, Löschen). Alle Texte
 * werden als Text gesetzt, nie als Markup.
 * Einbindung: nach planerCore.js, planerBriefing.js und planerCustomType.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_TOPIC_UI
 */
(function () {
  'use strict';
  if (window._cvlyPlannerTopicUiInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var B = window.CVZ_PLANNER_BRIEFING;
  var T = window.CVZ_PLANNER_CUSTOM_TYPE;
  if (!C || !B || !B.el || !T) return;
  window._cvlyPlannerTopicUiInit = true;

  var el = B.el;

  /* Das gerade neu gezeichnete Element im Topic, damit der Fokus nicht verloren geht. */
  function find(env, topicId, selector) {
    var box = env.root.querySelector('[data-topic="' + topicId + '"]');
    return box ? box.querySelector(selector) : null;
  }

  function header(env, topic, summary) {
    var expanded = !topic.eingeklappt;
    var mark = el('span', { class: 'cvz-pl-mark', 'aria-hidden': 'true', text: expanded ? '▾' : '▸' });
    var toggle = el('button', { type: 'button', class: 'cvz-pl-title', 'data-action': 'toggle-topic', 'aria-expanded': expanded ? 'true' : 'false' },
      [mark, el('span', { 'data-role': 'topic-name-text', text: topic.name })]);
    toggle.addEventListener('click', function () {
      topic.eingeklappt = expanded;
      env.persist();
      env.render();
      var again = find(env, topic.id, '[data-action="toggle-topic"]');
      if (again) again.focus();
    });
    return el('div', { class: 'cvz-pl-row' }, [
      el('h3', {}, [toggle]),
      el('span', { 'data-role': 'summary', class: 'cvz-pl-muted', text: summary })
    ]);
  }

  /* env: ui, stand(), root, button, field, render, persist, typeOptions(), errorText(grund), resetHist(topicId) */
  function pageForm(env, topic) {
    var ui = env.ui;
    var open = !!ui.formOpen[topic.id];
    var pre = 'cvz-pl-' + topic.id + '-';
    var type = el('select', { id: pre + 'type', 'data-role': 'page-type' }, env.typeOptions().map(function (t) { return el('option', { value: t.id, text: t.label }); }));
    type.appendChild(el('option', { value: T.NEW_VALUE, text: '+ Eigener Seitentyp' }));
    var title = el('input', { type: 'text', id: pre + 'title', 'data-role': 'page-title' });
    var parent = el('select', { id: pre + 'parent', 'data-role': 'page-parent' },
      [el('option', { value: '', text: 'Direkt unter dem Topic' })].concat(topic.seiten.map(function (p) { return el('option', { value: p.id, text: p.titel }); })));
    /* Eingaben merken, weil das Öffnen der Maske neu zeichnet. */
    var draft = ui.drafts[topic.id] || (ui.drafts[topic.id] = { typ: '', titel: '', eltern: '' });
    if (draft.typ) type.value = draft.typ; else draft.typ = type.value;
    title.value = draft.titel;
    parent.value = draft.eltern;
    title.addEventListener('input', function () { draft.titel = title.value; });
    parent.addEventListener('change', function () { draft.eltern = parent.value; });
    type.addEventListener('change', function () {
      if (type.value !== T.NEW_VALUE) { draft.typ = type.value; return; }
      T.open(ui, topic.id);
      env.render();
      env.root.querySelector('[data-role="custom-type-name"]').focus();
    });

    var add = env.button('Seite anlegen', 'add-page', function () {
      var r = C.addPage(env.stand(), topic.id, { typ: draft.typ, titel: title.value, eltern_id: parent.value || null });
      if (!r.ok) { ui.pageErrors[topic.id] = env.errorText(r.grund); env.render(); return; }
      delete ui.pageErrors[topic.id];
      delete ui.drafts[topic.id];
      env.resetHist(topic.id);
      env.persist();
      env.render();
    }, { primary: true });

    var toggle = env.button('+ Seite anlegen', 'toggle-page-form', function () {
      ui.formOpen[topic.id] = !open;
      env.render();
      var next = find(env, topic.id, open ? '[data-action="toggle-page-form"]' : '[data-role="page-title"]');
      if (next) next.focus();
    });
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');

    var panel = el('div', {}, [el('div', { class: 'cvz-pl-box' }, [
      el('h4', { text: 'Neue Seite' }),
      env.field('Seitentyp', pre + 'type', type),
      env.field('Titel der Seite', pre + 'title', title),
      env.field('Unter welcher Pillar Page', pre + 'parent', parent),
      ui.pageErrors[topic.id] ? el('p', { 'data-role': 'page-error', role: 'alert', class: 'cvz-pl-error', text: ui.pageErrors[topic.id] }) : null,
      add,
      T.form({ ui: ui, stand: env.stand, button: env.button, field: env.field, render: env.render, persist: env.persist,
        done: function (id, typeId) { ui.drafts[id].typ = typeId; } }, topic.id)
    ])]);
    panel.hidden = !open;
    return el('div', {}, [toggle, panel]);
  }

  /* actions: onMarkdown, onCsv, onDelete */
  function footer(env, actions) {
    function link(text, action, handler) {
      var b = env.button(text, action, handler);
      b.className = 'cvz-pl-link';
      return b;
    }
    return el('div', { class: 'cvz-pl-actions', 'data-role': 'topic-actions' }, [
      el('span', {}, [
        el('span', { class: 'cvz-pl-muted', text: 'Exportieren: ' }),
        link('Markdown', 'export-md', actions.onMarkdown),
        link('CSV', 'export-csv', actions.onCsv)
      ]),
      link('Topic löschen', 'delete-topic', actions.onDelete)
    ]);
  }

  window.CVZ_PLANNER_TOPIC_UI = { header: header, pageForm: pageForm, footer: footer };
})();
