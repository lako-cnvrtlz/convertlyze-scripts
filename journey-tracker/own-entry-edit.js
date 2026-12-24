/**
 * Convertlyze - Eigene Maßnahmen und Ereignisse bearbeiten und löschen (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/own-entry-edit.js
 *
 * Zweck: Knöpfe "Bearbeiten" und "Löschen" an eigenen Einträgen der Tabelle "Alle Änderungen", mit Dialog.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/own-entry-edit.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker die Einträge ohne die Knöpfe.
 *
 * actions(opts) gibt ein Element mit beiden Knöpfen zurück.
 *   opts.entry: der Eintrag, wie ihn der Server liefert
 *   opts.types: [[Wert, Beschriftung], ...]
 *   opts.keywords, opts.prompts: [{ id, label }] zur Auswahl
 *   opts.save(body): speichert und liefert { change }
 *   opts.remove(): löscht
 *   opts.onSaved(change), opts.onRemoved(): meldet den neuen Stand an den Tracker
 *   opts.confirm(text, options), opts.alert(text): Dialoge des Trackers
 *
 * Der Dialog hängt außerhalb des Tracker-Bereichs, weil der Tracker diesen laufend neu zeichnet.
 */
(function () {
  'use strict';
  if (window._cvzOwnEntryEditInit) return;
  window._cvzOwnEntryEditInit = true;

  var STYLE_ID = 'cvz-own-entry-edit-styles';
  var TEXT = {
    edit: 'Bearbeiten',
    remove: 'Löschen',
    removing: 'Löscht…',
    title: 'Eintrag bearbeiten',
    date: 'Datum',
    type: 'Typ',
    description: 'Beschreibung',
    url: 'URL (optional)',
    keywords: 'Verknüpfte Keywords',
    prompts: 'Verknüpfte Prompts',
    none: 'Nichts zur Auswahl.',
    save: 'Speichern',
    saving: 'Speichert…',
    cancel: 'Abbrechen',
    noDate: 'Bitte ein Datum angeben.',
    noDescription: 'Die Beschreibung darf nicht leer sein.',
    saveFailed: 'Der Eintrag konnte nicht gespeichert werden: ',
    removeFailed: 'Der Eintrag konnte nicht gelöscht werden: ',
    removeTitle: 'Eintrag löschen?',
    unknown: 'Unbekannter Fehler',
  };

  var VARS = '--cvz-navy:#0d1117;--cvz-teal:#4fd1c5;--cvz-red:#de5b50;--cvz-text:#e6edf3;--cvz-text-muted:#8b98a5;--cvz-border:#232b36;';
  var CSS = [
    '.cvz-oe-actions { display: flex; gap: 14px; flex-wrap: wrap; margin-top: 4px; }',
    '.cvz-oe-link { min-height: 32px; padding: 0; font: inherit; font-size: 12px; color: var(--cvz-text-muted); background: none; border: 0; text-decoration: underline; cursor: pointer; }',
    '.cvz-oe-link:hover, .cvz-oe-link:focus-visible { color: var(--cvz-teal); }',
    '.cvz-oe-overlay { ' + VARS + ' }',
    '.cvz-oe-overlay .cvz-modal-box { max-width: 560px; max-height: calc(100vh - 32px); overflow-y: auto; box-sizing: border-box; }',
    '.cvz-oe-form { display: flex; flex-direction: column; gap: 12px; font-family: "Geist", sans-serif; color: var(--cvz-text); }',
    '.cvz-oe-form label, .cvz-oe-legend { display: flex; flex-direction: column; gap: 4px; margin: 0; font-size: 12px; color: var(--cvz-text-muted); }',
    '.cvz-oe-form input, .cvz-oe-form select, .cvz-oe-form textarea { width: 100%; min-height: 38px; box-sizing: border-box; padding: 7px 9px; font: inherit; font-size: 16px; color: var(--cvz-text); background: var(--cvz-navy); border: 1px solid var(--cvz-border); border-radius: 0; }',
    '.cvz-oe-form textarea { resize: vertical; }',
    '.cvz-oe-form input:focus-visible, .cvz-oe-form select:focus-visible, .cvz-oe-form textarea:focus-visible, .cvz-oe-chip:focus-visible { border-color: var(--cvz-teal); outline: none; }',
    '.cvz-oe-chips { display: flex; flex-wrap: wrap; gap: 6px; max-height: 132px; overflow-y: auto; }',
    '.cvz-oe-chip { min-height: 32px; max-width: 100%; padding: 4px 10px; font: inherit; font-size: 12px; text-align: left; color: var(--cvz-text-muted); background: none; border: 1px solid var(--cvz-border); cursor: pointer; }',
    '.cvz-oe-chip[aria-pressed="true"] { color: var(--cvz-teal); border-color: var(--cvz-teal); }',
    '.cvz-oe-error { margin: 0; font-size: 13px; color: var(--cvz-red); }',
    '.cvz-oe-error:empty { display: none; }',
    // Auf dem Handy untereinander statt als Tabelle, damit die Knöpfe ohne seitliches Wischen erreichbar sind.
    '@media (max-width: 600px) {' +
      '#cvz-visibility-app .cvz-changes-table-wrap > table.cvz-changes-table { display: block; min-width: 0; }' +
      '#cvz-visibility-app .cvz-changes-table thead { display: none; }' +
      '#cvz-visibility-app .cvz-changes-table tbody { display: block; }' +
      '#cvz-visibility-app .cvz-changes-table tr { display: flex; flex-wrap: wrap; column-gap: 10px; padding: 10px 0; border-bottom: 1px solid var(--cvz-border); }' +
      '#cvz-visibility-app .cvz-changes-table td { display: block; min-width: 0; padding: 2px 0; border: 0; }' +
      '#cvz-visibility-app .cvz-changes-table td.cvz-changelog-cell-text, #cvz-visibility-app .cvz-changes-table td.cvz-changes-cell-status, #cvz-visibility-app .cvz-changes-table td.cvz-changes-cell-comments { flex: 0 0 100%; }' +
    ' }',
  ].join('\n');

  var uid = 0;
  var openDialog = null;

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
    if (text) e.textContent = text;
    return e;
  }

  function button(className, text, onClick) {
    var b = el('button', className, text);
    b.type = 'button';
    b.addEventListener('click', onClick);
    return b;
  }

  function field(form, labelText, control, name) {
    var label = el('label', '', labelText);
    control.name = name;
    control.id = 'cvz-oe-' + name + '-' + (++uid);
    label.htmlFor = control.id;
    label.appendChild(control);
    form.appendChild(label);
    return control;
  }

  // Auswahlknöpfe. Verknüpfungen, die nicht mehr zur Auswahl stehen, bleiben in "selected" erhalten.
  function picker(form, labelText, items, selected) {
    var group = el('div', 'cvz-oe-legend');
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', labelText);
    group.appendChild(el('span', '', labelText));
    var box = el('div', 'cvz-oe-chips');
    if (!items.length) box.appendChild(el('span', '', TEXT.none));
    items.forEach(function (item) {
      var chip = button('cvz-oe-chip', item.label, function () {
        var i = selected.indexOf(item.id);
        if (i === -1) selected.push(item.id); else selected.splice(i, 1);
        chip.setAttribute('aria-pressed', String(i === -1));
      });
      chip.setAttribute('aria-pressed', String(selected.indexOf(item.id) !== -1));
      box.appendChild(chip);
    });
    group.appendChild(box);
    form.appendChild(group);
  }

  function edit(opts, opener) {
    if (openDialog) return;
    var entry = opts.entry;
    var keywordIds = (entry.linked_search_query_ids || []).slice();
    var promptIds = (entry.linked_prompt_ids || []).slice();
    var busy = false;

    var overlay = el('div', 'cvz-modal-overlay cvz-oe-overlay');
    var box = el('div', 'cvz-modal-box');
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-modal', 'true');
    box.setAttribute('aria-label', TEXT.title);
    box.appendChild(el('p', 'cvz-modal-title', TEXT.title));
    var form = el('form', 'cvz-oe-form');
    form.noValidate = true;

    var date = el('input');
    date.type = 'date';
    date.value = String(entry.changed_at || '').slice(0, 10);
    field(form, TEXT.date, date, 'changed_at');

    var type = el('select');
    opts.types.forEach(function (t) {
      var o = el('option', '', t[1]);
      o.value = t[0];
      type.appendChild(o);
    });
    type.value = entry.change_type;
    field(form, TEXT.type, type, 'change_type');

    var description = el('textarea');
    description.rows = 3;
    description.value = entry.description || '';
    field(form, TEXT.description, description, 'description');

    var url = el('input');
    url.type = 'url';
    url.value = entry.url || '';
    field(form, TEXT.url, url, 'url');

    picker(form, TEXT.keywords, opts.keywords || [], keywordIds);
    picker(form, TEXT.prompts, opts.prompts || [], promptIds);

    var error = el('p', 'cvz-oe-error');
    error.setAttribute('role', 'alert');
    form.appendChild(error);

    var actions = el('div', 'cvz-modal-actions');
    var cancel = button('cvz-modal-btn cvz-modal-btn-secondary', TEXT.cancel, close);
    var save = el('button', 'cvz-modal-btn cvz-modal-btn-primary', TEXT.save);
    save.type = 'submit';
    actions.appendChild(cancel);
    actions.appendChild(save);
    form.appendChild(actions);

    function setBusy(on) {
      busy = on;
      save.disabled = on;
      cancel.disabled = on;
      save.textContent = on ? TEXT.saving : TEXT.save;
    }

    // Klick neben den Dialog schließt bewusst nicht, sonst wären Eingaben versehentlich weg.
    function onKey(e) {
      if (e.key === 'Escape' && !busy) close();
    }

    function close() {
      document.removeEventListener('keydown', onKey);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      openDialog = null;
      if (opener && opener.isConnected) opener.focus();
    }

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (busy) return;
      if (!date.value) { error.textContent = TEXT.noDate; date.focus(); return; }
      if (!description.value.trim()) { error.textContent = TEXT.noDescription; description.focus(); return; }
      error.textContent = '';
      setBusy(true);
      opts.save({
        changed_at: date.value,
        change_type: type.value,
        description: description.value.trim(),
        url: url.value.trim() || null,
        linked_search_query_ids: keywordIds,
        linked_prompt_ids: promptIds,
      }).then(function (result) {
        close();
        if (opts.onSaved) opts.onSaved(result.change);
      }, function (err) {
        setBusy(false);
        error.textContent = TEXT.saveFailed + ((err && err.message) || TEXT.unknown);
      });
    });

    box.appendChild(form);
    overlay.appendChild(box);
    document.documentElement.appendChild(overlay);
    document.addEventListener('keydown', onKey);
    openDialog = overlay;
    date.focus();
  }

  function remove(opts, trigger) {
    var name = opts.entry.description || '';
    var message = '„' + name + '“ wird samt Kommentaren gelöscht. Das lässt sich nicht rückgängig machen.';
    opts.confirm(message, { title: TEXT.removeTitle, confirmLabel: TEXT.remove, cancelLabel: TEXT.cancel, focusCancel: true })
      .then(function (yes) {
        if (!yes) return;
        trigger.disabled = true;
        trigger.textContent = TEXT.removing;
        return opts.remove().then(function () {
          if (opts.onRemoved) opts.onRemoved();
        }, function (err) {
          trigger.disabled = false;
          trigger.textContent = TEXT.remove;
          return opts.alert(TEXT.removeFailed + ((err && err.message) || TEXT.unknown));
        });
      });
  }

  window.CvzOwnEntryEdit = {
    actions: function (opts) {
      injectStyles();
      var wrap = el('div', 'cvz-oe-actions');
      var editBtn = button('cvz-oe-link', TEXT.edit, function () { edit(opts, editBtn); });
      var removeBtn = button('cvz-oe-link', TEXT.remove, function () { remove(opts, removeBtn); });
      wrap.appendChild(editBtn);
      wrap.appendChild(removeBtn);
      return wrap;
    },
  };
})();
