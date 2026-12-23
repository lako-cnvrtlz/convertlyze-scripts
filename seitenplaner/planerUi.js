/*
 * Seitenplaner: Oberfläche
 *
 * Zweck: Zeichnet den Planer in einen Container: Auswahl von Domain und Thema, Unternehmen, Topics (ein- und
 * ausklappbar), Baum der Seiten, Briefing, eigene Seitentypen, Beispiel,
 * Export und Import. Speichert jede Änderung im Browser (planerStore.js) und
 * zeigt den Speicherstand oder eine Fehlermeldung. Für Gäste zeigt
 * renderGuest() nur eine Beschreibung mit Registrieren und Anmelden.
 * Einbindung: nach planerBriefing.js, planerCompanies.js, planerExample.js und planerStore.js.
 * Benötigte Webflow-Elemente: ein leerer Container, den planerApp.js übergibt.
 * Ergebnis: window.CVZ_PLANNER_UI
 */
(function () {
  'use strict';
  if (window._cvlyPlannerUiInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var F = window.CVZ_PLANNER_FIELDS;
  var S = window.CVZ_PLANNER_STORE;
  var E = window.CVZ_PLANNER_EXAMPLE;
  var B = window.CVZ_PLANNER_BRIEFING;
  var U = window.CVZ_PLANNER_COMPANIES;
  if (!C || !F || !S || !E || !B || !U) return;
  /* Links, Prüfliste und Rückgängig (Scheibe 2) sind Zusatz: fehlen die Skripte, bleibt der Baum voll nutzbar. */
  var H = window.CVZ_PLANNER_HISTORY;
  var LU = window.CVZ_PLANNER_LINKS_UI;
  var DU = window.CVZ_PLANNER_DIAGRAM_UI;
  var extras = !!(H && LU);
  /* Speichern im Konto (Scheibe 3) ist Zusatz: ohne die Anzeige arbeitet der Planer rein lokal. */
  var CU = window.CVZ_PLANNER_CLOUD_UI;
  var IU = window.CVZ_PLANNER_IMPORT_UI;
  window._cvlyPlannerUiInit = true;

  var el = B.el;
  var STYLE_ID = 'cvz-planner-style';

  var MESSAGES = {
    topic_name: 'Bitte gib dem Topic einen Namen.',
    titel: 'Bitte gib der Seite einen Titel.',
    typ: 'Wähle einen Seitentyp.',
    eltern: 'Die übergeordnete Seite muss im selben Topic liegen.',
    limit_seiten: 'Ein Topic kann höchstens 60 Seiten haben. Das ist die Grenze.',
    custom_name: 'Bitte gib dem Seitentyp einen Namen.',
    custom_feld: 'Bitte gib dem Feld eine Bezeichnung.',
    kein_json: 'Die Datei ist keine gültige JSON-Datei.',
    version: 'Die Datei stammt aus einer anderen Version des Planers und kann nicht gelesen werden.',
    format: 'Die Datei hat nicht das Format des Planers.',
    import_limit_seiten: 'Die Datei hat mehr als 60 Seiten in einem Topic. Das ist die Grenze.',
    import_limit_links: 'Die Datei hat mehr als 150 Links in einem Topic. Das ist die Grenze.',
    company_domain: 'Bitte gib die Domain an.',
    limit_groesse: 'Der Stand ist größer als 1 MB. Das ist die Grenze.',
    speicher_voll: 'Der Speicher dieses Browsers ist voll. Dein Stand ist nur noch in diesem Fenster vorhanden. Exportiere ihn jetzt als JSON-Datei.',
    gesperrt: 'Dieser Browser erlaubt kein Speichern. Dein Stand ist nur in diesem Fenster vorhanden. Exportiere ihn jetzt als JSON-Datei.',
    keine_kennung: 'Dein Konto wurde nicht erkannt, deshalb wird nichts gespeichert. Exportiere deinen Stand jetzt als JSON-Datei.',
    save_limit: 'Der Stand ist größer als 1 MB und wird nicht gespeichert. Exportiere ihn jetzt als JSON-Datei und entferne Inhalte.',
    beschaedigt: 'Die gespeicherten Daten sind beschädigt und wurden nicht geladen. Sie bleiben im Browser, bis du etwas änderst. Danach werden sie überschrieben.',
    version_alt: 'Die gespeicherten Daten stammen aus einer anderen Version des Planers und wurden nicht geladen. Sobald du etwas änderst, werden sie überschrieben.'
  };

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function slug(text, fallback) {
    var s = String(text || '').toLowerCase().replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
    return s || fallback;
  }

  function today() { return new Date().toISOString().slice(0, 10); }

  /* Standard-Download über einen kurzen Link auf eine Blob-Adresse. */
  function browserDownload(name, text, mime) {
    var blob = new Blob([text], { type: mime + ';charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var a = el('a', { href: url, download: name });
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
  }

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-pl{--cvz-pl-bg:#0d1117;--cvz-pl-accent:#4fd1c5;--cvz-pl-muted:#8b98a5;--cvz-pl-text:#e6edf3;--cvz-pl-red:#ef4444;',
      'background:var(--cvz-pl-bg);color:var(--cvz-pl-text);padding:16px;font-size:15px;line-height:1.55;border-radius:0;overflow-wrap:anywhere;}',
      '.cvz-pl *{box-sizing:border-box;border-radius:0;}',
      '.cvz-pl h2,.cvz-pl h3,.cvz-pl h4{font-family:"Syne",sans-serif;margin:0 0 8px;}',
      '.cvz-pl label{display:block;margin:10px 0 4px;color:var(--cvz-pl-text);}',
      '.cvz-pl input[type=text],.cvz-pl select,.cvz-pl textarea{width:100%;max-width:100%;background:var(--cvz-pl-bg);color:var(--cvz-pl-text);border:1px solid var(--cvz-pl-muted);padding:8px;font:inherit;}',
      '.cvz-pl input[type=checkbox]{margin-right:8px;}.cvz-pl input[type=file]{display:block;width:100%;max-width:100%;color:var(--cvz-pl-text);font:inherit;}.cvz-pl input[type=file]::file-selector-button{background:transparent;color:var(--cvz-pl-accent);border:1px solid var(--cvz-pl-accent);padding:8px 12px;margin-right:12px;font:inherit;cursor:pointer;}',
      '.cvz-pl input:focus,.cvz-pl select:focus,.cvz-pl textarea:focus,.cvz-pl button:focus,.cvz-pl a:focus{outline:2px solid var(--cvz-pl-accent);outline-offset:2px;}',
      '.cvz-pl button,.cvz-pl a.cvz-pl-btn{background:transparent;color:var(--cvz-pl-accent);border:1px solid var(--cvz-pl-accent);padding:8px 12px;font:inherit;cursor:pointer;text-decoration:none;display:inline-block;margin:4px 8px 4px 0;}',
      '.cvz-pl button.cvz-pl-primary{background:var(--cvz-pl-accent);color:var(--cvz-pl-bg);}',
      '.cvz-pl fieldset{border:1px solid var(--cvz-pl-muted);margin:12px 0;padding:8px 12px;}',
      '.cvz-pl legend{color:var(--cvz-pl-accent);padding:0 6px;}',
      '.cvz-pl-muted,.cvz-pl-req{color:var(--cvz-pl-muted);}',
      '.cvz-pl-error{color:var(--cvz-pl-red);margin:6px 0;}',
      '.cvz-pl-box{border:1px solid var(--cvz-pl-muted);padding:12px;margin:12px 0;}',
      '.cvz-pl-topic{border:1px solid var(--cvz-pl-muted);margin:12px 0;padding:12px;}',
      '.cvz-pl-help{border-left:3px solid var(--cvz-pl-accent);padding:4px 10px;margin:6px 0;color:var(--cvz-pl-muted);}',
      '.cvz-pl-help p{margin:4px 0;}',
      '.cvz-pl-picker{display:flex;gap:10px;flex-wrap:wrap;margin:0 0 16px;}',
      '.cvz-pl .cvz-pl-picker select{flex:1;min-width:160px;max-width:280px;width:auto;font-family:"Geist",sans-serif;font-size:14px;padding:10px 12px;}',
      '@media (max-width:480px){.cvz-pl .cvz-pl-picker select{flex-basis:100%;max-width:100%;}}',
      '.cvz-pl ul{list-style:none;margin:0;padding-left:20px;}',
      '.cvz-pl-layout>ul,.cvz-pl-layout>div>ul{padding-left:0;}',
      '.cvz-pl-row{display:flex;flex-wrap:wrap;align-items:center;gap:4px 12px;padding:4px 0;}',
      '.cvz-pl-status{border:1px solid var(--cvz-pl-muted);padding:0 8px;color:var(--cvz-pl-muted);}',
      '.cvz-pl-status[data-state=bereit]{border-color:var(--cvz-pl-accent);color:var(--cvz-pl-accent);}',
      '.cvz-pl li[aria-current=true]>.cvz-pl-row{border-left:3px solid var(--cvz-pl-accent);padding-left:8px;}',
      '@media (min-width:900px){.cvz-pl-layout{display:grid;grid-template-columns:1fr 1fr;gap:24px;}.cvz-pl[data-briefing-open="0"] .cvz-pl-layout{grid-template-columns:1fr;}}',
      '@media (max-width:899px){.cvz-pl[data-briefing-open="1"] .cvz-pl-treebox{display:none;}}'
    ].join('');
    document.head.appendChild(el('style', { id: STYLE_ID, text: css }));
  }

  function renderGuest(root, opts) {
    opts = opts || {};
    root.textContent = '';
    ensureStyle();
    root.appendChild(el('div', { class: 'cvz-pl' }, [
      el('h2', { text: 'Seitenplaner' }),
      el('p', { text: 'Plane die Struktur deiner Inhalte, verlinke Seiten untereinander und halte für jede Seite ein Briefing fest. Die Felder fragen gezielt nach deinem eigenen Wissen, damit am Ende kein austauschbarer Text entsteht.' }),
      el('p', { text: 'Den Planer können angemeldete Konten nutzen.' }),
      el('a', { class: 'cvz-pl-btn', href: opts.registerHref || '#', text: 'Registrieren' }),
      el('a', { class: 'cvz-pl-btn', href: opts.loginHref || '#', text: 'Anmelden' })
    ]));
  }

  function mount(root, opts) {
    opts = opts || {};
    var storage = opts.storage || null;
    var memberId = opts.memberId;
    var download = opts.download || browserDownload;
    var stand = C.newStand();
    var hist = extras ? H.neu() : null;
    var ui = { ansicht: {}, diagramme: {}, linkForm: null, panelError: null, selected: null, confirm: null, topicForm: false, topicError: '', pageErrors: {}, custom: null, customError: '', importError: '', loadError: '', save: null };
    var saveBox = el('div', { 'data-role': 'save-box', 'aria-live': 'polite' });
    var cloud = opts.cloud && CU ? opts.cloud : null;
    var cloudBox = el('div', { 'data-role': 'cloud-box', 'aria-live': 'polite' });
    var imp = opts.importer && IU ? opts.importer : null, impBox = el('div', { 'data-role': 'import-box', 'aria-live': 'polite' });
    var briefing = null;
    var companies = U.controller({
      root: root, storage: storage, memberId: memberId, ui: ui,
      stand: function () { return stand; },
      button: button, field: field, ask: ask, render: render, persist: persist, plural: plural,
      onDeleted: function (last) {
        ui.selected = null; resetHist();
        if (!last) { persist(); return; }
        /* Der Eintrag im Browser wird entfernt, nicht durch einen leeren Stand ersetzt. Das Konto muss die Löschung trotzdem erfahren. */
        S.clear(storage, memberId);
        ui.save = null;
        if (cloud) cloud.changed();
      }
    });

    var loaded = S.load(storage, memberId);
    if (loaded.ok && loaded.stand) stand = loaded.stand;
    else if (!loaded.ok && (loaded.grund === 'beschaedigt' || loaded.grund === 'version')) ui.loadError = loaded.grund === 'version' ? MESSAGES.version_alt : MESSAGES.beschaedigt;
    else if (!loaded.ok) ui.save = { ok: false, grund: loaded.grund };

    function findTopic(id) {
      for (var i = 0; i < stand.topics.length; i++) if (stand.topics[i].id === id) return stand.topics[i];
      return null;
    }
    function findPage(topic, id) {
      for (var i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === id) return topic.seiten[i];
      return null;
    }
    function statusText(p) { return C.pageStatus(stand, p) === 'bereit' ? 'Bereit' : 'Entwurf'; }
    function summaryText(t) {
      var s = C.summary(t, stand);
      return plural(s.seiten, 'Seite', 'Seiten') + ', ' + s.bereit + ' bereit';
    }

    function fillSaveBox() {
      saveBox.textContent = '';
      if (!ui.save) return;
      if (ui.save.ok) { saveBox.appendChild(el('p', { 'data-role': 'save-hint', class: 'cvz-pl-muted', text: 'Gespeichert in diesem Browser' })); return; }
      var key = ui.save.grund === 'limit_groesse' ? 'save_limit' : ui.save.grund;
      saveBox.appendChild(el('p', { 'data-role': 'save-error', role: 'alert', class: 'cvz-pl-error', text: MESSAGES[key] || MESSAGES.gesperrt }));
    }

    function persist() {
      var r = S.save(storage, memberId, stand);
      ui.save = r.ok ? { ok: true } : r;
      fillSaveBox();
      if (cloud) cloud.changed();
    }

    function fillCloud() {
      if (!cloud) return;
      CU.render(cloudBox, cloud, { button: button, exportStand: function (s, wer) { download('seitenplaner-' + wer + '-' + today() + '.json', C.exportJson(s), 'application/json'); } });
    }

    function fillImport() { if (imp) IU.render(impBox, imp, { button: button }); }

    /* Übernimmt einen Stand aus dem Konto: lokal sichern, aber nicht zurück ins Konto schreiben. */
    function applyStand(s) {
      stand = s; ui.selected = null; resetHist();
      var r = S.save(storage, memberId, stand);
      ui.save = r.ok ? { ok: true } : r;
      render();
    }

    /* Nach einer Eingabe im Briefing nur Status und Zusammenfassungen neu schreiben, damit der Cursor bleibt. */
    function refreshStatuses() {
      Array.prototype.forEach.call(root.querySelectorAll('[data-topic]'), function (tEl) {
        var t = findTopic(tEl.getAttribute('data-topic'));
        if (!t) return;
        tEl.querySelector('[data-role="summary"]').textContent = summaryText(t);
        Array.prototype.forEach.call(tEl.querySelectorAll('[data-page]'), function (pEl) {
          var p = findPage(t, pEl.getAttribute('data-page'));
          var s = pEl.querySelector('[data-role="status"]');
          if (!p || !s) return;
          s.textContent = statusText(p);
          s.setAttribute('data-state', C.pageStatus(stand, p));
        });
      });
    }

    function ask(text, onYes) { ui.confirm = { text: text, onYes: onYes }; render(); }

    /* Verlauf für Rückgängig: ein Topic zurücksetzen oder (ohne Angabe) alle. */
    function resetHist(topicId) { if (hist) { if (topicId) H.zuruecksetzen(hist, topicId); else H.alleZuruecksetzen(hist); } }
    function linksCtx() {
      return { stand: function () { return stand; }, ui: ui, hist: hist, el: el, button: button, field: field, persist: persist, render: render, ask: ask, plural: plural };
    }

    function button(text, action, handler, extra) {
      var b = el('button', { type: 'button', 'data-action': action, class: extra && extra.primary ? 'cvz-pl-primary' : null, 'aria-label': extra && extra.aria }, [text]);
      b.addEventListener('click', handler);
      return b;
    }

    function field(labelText, id, control) {
      return el('div', {}, [el('label', { for: id, text: labelText }), control]);
    }

    function toolbar() {
      var file = el('input', { type: 'file', id: 'cvz-pl-import-file', 'data-role': 'import-file', accept: '.json,application/json' });
      file.addEventListener('change', function () {
        var f = file.files && file.files[0];
        if (!f) return;
        var reader = new FileReader();
        reader.onload = function () { api.importText(String(reader.result)); };
        reader.readAsText(f);
      });
      return el('div', { class: 'cvz-pl-box' }, [
        button('Topic anlegen', 'add-topic', function () { ui.topicForm = true; ui.topicError = ''; render(); }, { primary: true }),
        button('Eigenen Seitentyp anlegen', 'add-custom-type', function () { ui.custom = ui.custom || { name: '', label: '', required: false, fields: [] }; render(); }),
        button('Beispiel laden', 'load-example', function () {
          var r = C.appendTopic(stand, E.topic, companies.active().id);
          if (r.ok) { companies.showNew(r.topic.id); persist(); render(); }
        }),
        button('Alles als JSON exportieren', 'export-json', function () {
          download('seitenplaner-' + slug(companies.active().name || companies.active().domain, 'stand') + '-' + today() + '.json', C.exportJson(stand), 'application/json');
        }),
        button('Unternehmen löschen', 'delete-company', companies.askDelete),
        field('JSON-Datei importieren', 'cvz-pl-import-file', file),
        ui.importError ? el('p', { 'data-role': 'import-error', role: 'alert', class: 'cvz-pl-error', text: ui.importError }) : null
      ]);
    }

    function confirmBox() {
      if (!ui.confirm) return null;
      var c = ui.confirm;
      return el('div', { 'data-role': 'confirm', role: 'alertdialog', 'aria-label': 'Bestätigung', class: 'cvz-pl-box' }, [
        el('p', { text: c.text }),
        button('Ja, ausführen', 'confirm-yes', function () { ui.confirm = null; c.onYes(); render(); }, { primary: true }),
        button('Abbrechen', 'confirm-no', function () { ui.confirm = null; render(); })
      ]);
    }

    function topicForm() {
      if (!ui.topicForm) return null;
      var name = el('input', { type: 'text', id: 'cvz-pl-topic-name', 'data-role': 'topic-name' });
      var aud = el('input', { type: 'text', id: 'cvz-pl-topic-audience', 'data-role': 'topic-audience' });
      var save = button('Topic speichern', 'topic-save', function () {
        var r = C.addTopic(stand, { name: name.value, zielgruppe: aud.value, unternehmen_id: companies.active().id });
        if (!r.ok) { ui.topicError = MESSAGES.topic_name; render(); return; }
        ui.topicForm = false; ui.topicError = '';
        companies.showNew(r.topic.id);
        persist(); render();
      }, { primary: true });
      var cancel = button('Abbrechen', 'topic-cancel', function () { ui.topicForm = false; ui.topicError = ''; render(); });
      return el('div', { class: 'cvz-pl-box' }, [
        el('h3', { text: 'Neues Topic' }),
        field('Name des Topics', 'cvz-pl-topic-name', name),
        field('Zielgruppen-Fokus (optional)', 'cvz-pl-topic-audience', aud),
        ui.topicError ? el('p', { 'data-role': 'topic-error', role: 'alert', class: 'cvz-pl-error', text: ui.topicError }) : null,
        save, cancel
      ]);
    }

    function customForm() {
      var d = ui.custom;
      if (!d) return null;
      var name = el('input', { type: 'text', id: 'cvz-pl-ct-name', 'data-role': 'custom-type-name' });
      var lab = el('input', { type: 'text', id: 'cvz-pl-ct-label', 'data-role': 'custom-field-label' });
      var req = el('input', { type: 'checkbox', id: 'cvz-pl-ct-req', 'data-role': 'custom-field-required' });
      name.value = d.name; lab.value = d.label; req.checked = d.required;
      name.addEventListener('input', function () { d.name = name.value; });
      lab.addEventListener('input', function () { d.label = lab.value; });
      req.addEventListener('change', function () { d.required = req.checked; });
      var list = el('ul', {}, d.fields.map(function (f) { return el('li', { text: f.label + (f.required ? ' (Pflicht)' : '') }); }));
      return el('div', { class: 'cvz-pl-box', 'data-role': 'custom-type-form' }, [
        el('h3', { text: 'Eigener Seitentyp' }),
        el('p', { class: 'cvz-pl-muted', text: 'Eine leere Maske: Du legst Name und Felder fest. These und Asset sind immer dabei und Pflicht.' }),
        field('Name des Seitentyps', 'cvz-pl-ct-name', name),
        list,
        field('Bezeichnung eines Feldes', 'cvz-pl-ct-label', lab),
        el('label', { for: 'cvz-pl-ct-req' }, [req, 'Pflicht für den Status Bereit']),
        button('Feld hinzufügen', 'custom-field-add', function () {
          if (!d.label.trim()) { ui.customError = MESSAGES.custom_feld; render(); return; }
          d.fields.push({ label: d.label.trim(), required: d.required });
          d.label = ''; d.required = false; ui.customError = '';
          render();
        }),
        ui.customError ? el('p', { 'data-role': 'custom-type-error', role: 'alert', class: 'cvz-pl-error', text: ui.customError }) : null,
        button('Seitentyp anlegen', 'custom-type-save', function () {
          var r = C.addCustomType(stand, { name: d.name, fields: d.fields });
          if (!r.ok) { ui.customError = r.grund === 'name' ? MESSAGES.custom_name : MESSAGES.custom_feld; render(); return; }
          ui.custom = null; ui.customError = '';
          persist(); render();
        }, { primary: true }),
        button('Abbrechen', 'custom-type-cancel', function () { ui.custom = null; ui.customError = ''; render(); })
      ]);
    }

    function typeOptionsFor() {
      var list = F.types.map(function (t) { return { id: t.id, label: t.label }; });
      stand.eigene_typen.forEach(function (t) { list.push({ id: t.id, label: t.name }); });
      return list;
    }

    function typeLabel(id) {
      var o = typeOptionsFor().filter(function (t) { return t.id === id; })[0];
      return o ? o.label : 'Unbekannter Typ';
    }

    function pageForm(topic) {
      var pre = 'cvz-pl-' + topic.id + '-';
      var type = el('select', { id: pre + 'type', 'data-role': 'page-type' }, typeOptionsFor().map(function (t) { return el('option', { value: t.id, text: t.label }); }));
      var title = el('input', { type: 'text', id: pre + 'title', 'data-role': 'page-title' });
      var parentOpts = [el('option', { value: '', text: 'Direkt unter dem Topic' })];
      topic.seiten.forEach(function (p) { parentOpts.push(el('option', { value: p.id, text: p.titel })); });
      var parent = el('select', { id: pre + 'parent', 'data-role': 'page-parent' }, parentOpts);
      var add = button('Seite anlegen', 'add-page', function () {
        var r = C.addPage(stand, topic.id, { typ: type.value, titel: title.value, eltern_id: parent.value || null });
        if (!r.ok) { ui.pageErrors[topic.id] = MESSAGES[r.grund] || MESSAGES.titel; render(); return; }
        delete ui.pageErrors[topic.id];
        resetHist(topic.id);
        persist(); render();
      }, { primary: true });
      return el('div', { class: 'cvz-pl-box' }, [
        el('h4', { text: 'Neue Seite' }),
        field('Seitentyp', pre + 'type', type),
        field('Titel der Seite', pre + 'title', title),
        field('Unter welcher Pillar Page', pre + 'parent', parent),
        ui.pageErrors[topic.id] ? el('p', { 'data-role': 'page-error', role: 'alert', class: 'cvz-pl-error', text: ui.pageErrors[topic.id] }) : null,
        add
      ]);
    }

    function pageRow(topic, p) {
      var open = el('button', { type: 'button', 'data-action': 'open-page' }, [el('span', { 'data-role': 'page-name', text: p.titel })]);
      open.addEventListener('click', function () { ui.selected = { topicId: topic.id, pageId: p.id }; render(); });
      var del = button('Löschen', 'delete-page', function () {
        var i = C.pageImpact(stand, topic.id, p.id);
        ask('Die Seite "' + p.titel + '" löschen? Es verschwinden ' + plural(i.links, 'Link', 'Links') + '. ' + plural(i.unterseiten, 'Unterseite', 'Unterseiten') + ' bleiben erhalten und stehen danach direkt unter dem Topic.', function () {
          C.deletePage(stand, topic.id, p.id);
          resetHist(topic.id);
          if (ui.selected && ui.selected.pageId === p.id) ui.selected = null;
          persist();
        });
      }, { aria: 'Seite ' + p.titel + ' löschen' });
      return el('div', { class: 'cvz-pl-row' }, [
        open,
        el('span', { 'data-role': 'type-label', class: 'cvz-pl-muted', text: typeLabel(p.typ) }),
        el('span', { 'data-role': 'status', class: 'cvz-pl-status', 'data-state': C.pageStatus(stand, p), text: statusText(p) }),
        del
      ]);
    }

    function tree(topic, parentId) {
      var items = topic.seiten.filter(function (p) { return (p.eltern_id || null) === parentId; });
      if (!items.length) return null;
      return el('ul', {}, items.map(function (p) {
        var selected = ui.selected && ui.selected.pageId === p.id;
        var li = el('li', { 'data-page': p.id, 'aria-current': selected ? 'true' : null }, [pageRow(topic, p)]);
        var sub = tree(topic, p.id);
        if (sub) li.appendChild(sub);
        return li;
      }));
    }

    function exportButton(text, action, topic, build, ext, mime) {
      return button(text, action, function () { download('topic-' + slug(topic.name, 'topic') + '.' + ext, build(stand, topic.id), mime); });
    }

    function topicBox(topic) {
      var expanded = !topic.eingeklappt;
      var toggle = el('button', { type: 'button', 'data-action': 'toggle-topic', 'aria-expanded': expanded ? 'true' : 'false' }, [expanded ? 'Einklappen' : 'Ausklappen']);
      toggle.addEventListener('click', function () { topic.eingeklappt = expanded; persist(); render(); });
      var box = el('div', { class: 'cvz-pl-topic', 'data-topic': topic.id }, [
        el('div', { class: 'cvz-pl-row' }, [
          el('h3', { 'data-role': 'topic-name-text', text: topic.name }),
          el('span', { 'data-role': 'summary', class: 'cvz-pl-muted', text: summaryText(topic) }),
          toggle
        ]),
        topic.zielgruppe ? el('p', { class: 'cvz-pl-muted', text: topic.zielgruppe }) : null,
        el('div', {}, [
          exportButton('Als Markdown exportieren', 'export-md', topic, C.exportMarkdown, 'md', 'text/markdown'),
          exportButton('Als CSV exportieren', 'export-csv', topic, C.exportCsv, 'csv', 'text/csv'),
          button('Topic löschen', 'delete-topic', function () {
            var i = C.topicImpact(stand, topic.id);
            ask('Das Topic "' + topic.name + '" löschen? Es verschwinden ' + plural(i.seiten, 'Seite', 'Seiten') + ' und ' + plural(i.links, 'Link', 'Links') + '.', function () {
              C.deleteTopic(stand, topic.id);
              resetHist(topic.id);
              if (ui.selected && ui.selected.topicId === topic.id) ui.selected = null;
              persist();
            });
          })
        ])
      ]);
      if (expanded) {
        // Das Diagramm zuerst bauen: Bei einem Fehler steht danach "Baum" im Umschalter und der Baum im Bereich.
        var dgPanel = extras && DU && DU.aktiv(linksCtx(), topic) ? DU.panel(linksCtx(), topic, function () { return tree(topic, null); }) : null;
        var dg = !!dgPanel && DU.aktiv(linksCtx(), topic);
        box.appendChild(el('div', { 'data-role': 'topic-body' }, [
          extras && DU ? DU.umschalter(linksCtx(), topic) : null,
          pageForm(topic),
          extras ? LU.topicTools(linksCtx(), topic, { ohneUndo: dg }) : null,
          dgPanel || tree(topic, null),
          extras ? LU.checks(linksCtx(), topic) : null
        ]));
      }
      return box;
    }

    function render() {
      root.textContent = '';
      ensureStyle();
      var host = el('div', { 'data-role': 'briefing-host' });
      var treeBox = el('div', { class: 'cvz-pl-treebox' }, companies.topics().map(topicBox));
      var open = false;
      if (ui.selected) {
        var t = findTopic(ui.selected.topicId);
        var p = t ? findPage(t, ui.selected.pageId) : null;
        if (p) {
          open = true;
          briefing = B.render(host, {
            stand: stand, topicId: t.id, pageId: p.id,
            onChange: function (kind, fieldId) {
              var strukturell = kind === 'type' || fieldId === 'phase';
              if (strukturell) resetHist(t.id);
              persist();
              if (strukturell) render(); else refreshStatuses();
            },
            onClose: function () { ui.selected = null; render(); }
          });
          if (extras) host.appendChild(LU.pagePanel(linksCtx(), t, p));
        } else ui.selected = null;
      }
      root.appendChild(el('div', { class: 'cvz-pl', 'data-planner': '1', 'data-briefing-open': open ? '1' : '0' }, [
        el('h2', { text: 'Seitenplaner' }),
        ui.loadError ? el('p', { 'data-role': 'load-error', role: 'alert', class: 'cvz-pl-error', text: ui.loadError }) : null,
        saveBox, cloudBox, impBox,
        companies.bar(), companies.box(), toolbar(), confirmBox(), topicForm(), customForm(),
        el('div', { class: 'cvz-pl-layout' }, [treeBox, host])
      ]));
      fillSaveBox();
      fillCloud(); fillImport();
    }

    var api = {
      getStand: function () { return stand; },
      importText: function (text) {
        ui.importError = '';
        var r = C.importJson(text);
        if (!r.ok) {
          ui.importError = MESSAGES['import_' + r.grund] || MESSAGES[r.grund] || MESSAGES.format;
          render();
          return;
        }
        var i = C.standImpact(stand);
        ask('Der Import ersetzt den aktuellen Stand (' + plural(i.topics, 'Topic', 'Topics') + ', ' + plural(i.seiten, 'Seite', 'Seiten') + '). Exportiere ihn vorher, wenn du ihn behalten willst. Jetzt ersetzen?', function () {
          stand = r.stand; ui.selected = null; resetHist(); persist();
        });
      }
    };

    render();
    if (imp) { imp.attach({ getStand: function () { return stand; }, getCompanyId: function () { return companies.active().id; }, applyStand: function (s) { stand = s; ui.selected = null; companies.showAll(); resetHist(); persist(); render(); } }); imp.subscribe(fillImport); }
    if (cloud) { cloud.attach({ getStand: function () { return stand; }, applyStand: applyStand }); cloud.subscribe(fillCloud); cloud.start(); }
    return api;
  }

  window.CVZ_PLANNER_UI = { mount: mount, renderGuest: renderGuest };
})();
