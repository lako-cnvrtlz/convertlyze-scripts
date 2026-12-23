/*
 * Seitenplaner: eigener Seitentyp
 *
 * Zweck: Die Maske, mit der ein eigener Seitentyp angelegt wird. Sie erscheint
 * im Topic, aus dessen Auswahl "Seitentyp" sie geöffnet wurde. Der neue Typ
 * ist danach dort gewählt. Alle Texte werden als Text gesetzt, nie als Markup.
 * Einbindung: nach planerCore.js und planerBriefing.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_CUSTOM_TYPE
 */
(function () {
  'use strict';
  if (window._cvlyPlannerCustomTypeInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var B = window.CVZ_PLANNER_BRIEFING;
  if (!C || !B || !B.el) return;
  window._cvlyPlannerCustomTypeInit = true;

  var el = B.el;
  var NEW_VALUE = '__eigen';
  var ERRORS = { name: 'Bitte gib dem Seitentyp einen Namen.', feld: 'Bitte gib dem Feld eine Bezeichnung.' };

  /* env: ui, stand(), button, field, render, persist, done(topicId, typeId) */
  function form(env, topicId) {
    var d = env.ui.custom;
    if (!d || d.topicId !== topicId) return null;
    var name = el('input', { type: 'text', id: 'cvz-pl-ct-name', 'data-role': 'custom-type-name' });
    var lab = el('input', { type: 'text', id: 'cvz-pl-ct-label', 'data-role': 'custom-field-label' });
    var req = el('input', { type: 'checkbox', id: 'cvz-pl-ct-req', 'data-role': 'custom-field-required' });
    name.value = d.name; lab.value = d.label; req.checked = d.required;
    name.addEventListener('input', function () { d.name = name.value; });
    lab.addEventListener('input', function () { d.label = lab.value; });
    req.addEventListener('change', function () { d.required = req.checked; });
    var list = el('ul', {}, d.fields.map(function (f) { return el('li', { text: f.label + (f.required ? ' (Pflicht)' : '') }); }));

    function close() { env.ui.custom = null; env.render(); }

    return el('div', { class: 'cvz-pl-box', 'data-role': 'custom-type-form' }, [
      el('h4', { text: 'Eigener Seitentyp' }),
      el('p', { class: 'cvz-pl-muted', text: 'Eine leere Maske: Du legst Name und Felder fest. These und Asset sind immer dabei und Pflicht.' }),
      env.field('Name des Seitentyps', 'cvz-pl-ct-name', name),
      list,
      env.field('Bezeichnung eines Feldes', 'cvz-pl-ct-label', lab),
      el('label', { for: 'cvz-pl-ct-req' }, [req, 'Pflicht für den Status Bereit']),
      env.button('Feld hinzufügen', 'custom-field-add', function () {
        if (!d.label.trim()) { d.error = ERRORS.feld; env.render(); return; }
        d.fields.push({ label: d.label.trim(), required: d.required });
        d.label = ''; d.required = false; d.error = '';
        env.render();
      }),
      d.error ? el('p', { 'data-role': 'custom-type-error', role: 'alert', class: 'cvz-pl-error', text: d.error }) : null,
      env.button('Seitentyp anlegen', 'custom-type-save', function () {
        var r = C.addCustomType(env.stand(), { name: d.name, fields: d.fields });
        if (!r.ok) { d.error = r.grund === 'name' ? ERRORS.name : ERRORS.feld; env.render(); return; }
        env.done(topicId, r.type.id);
        env.persist();
        close();
      }, { primary: true }),
      env.button('Abbrechen', 'custom-type-cancel', close)
    ]);
  }

  /* Öffnet die Maske für ein Topic. Schon Eingetipptes bleibt erhalten. */
  function open(ui, topicId) {
    ui.custom = ui.custom || { name: '', label: '', required: false, fields: [], error: '' };
    ui.custom.topicId = topicId;
  }

  window.CVZ_PLANNER_CUSTOM_TYPE = { NEW_VALUE: NEW_VALUE, form: form, open: open };
})();
