(function () {
  'use strict';
  if (window.CVZ_CS_CHECKLIST) return;

  // Checkliste je Seite im Content-Flow.
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Ein Punkt ist eine Erinnerung zum Abhaken, kein Inhalt der Seite. Er steht im gespeicherten Diagramm am Knoten (Feld checklist) und wird
  // mit dem Content-Flow gespeichert. Das Seitenfenster im Diagramm bearbeitet die Liste, die Karte im Conversion-Pfad hakt nur ab.
  // Logik (add, toggle, rename, remove, progress, doneKey) ist ohne DOM nutzbar und getrennt testbar.

  var LIMITS = { items: 20, text: 200 };
  var SOURCES = { kernfeld: true, aufgabe: true, lead_magnet: true, eigen: true };
  var STYLE_ID = 'cvz-ck-styles';

  function norm(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, ' ').trim(); }
  function itemsOf(node) { return node && Array.isArray(node.checklist) ? node.checklist : []; }

  function newId(node) {
    var taken = {};
    itemsOf(node).forEach(function (it) { if (it && it.id) taken[it.id] = true; });
    var i = itemsOf(node).length + 1;
    while (taken['c' + i]) i++;
    return 'c' + i;
  }

  function has(node, key) {
    if (!node || !key) return false;
    return itemsOf(node).some(function (it) { return it && it.key === key; });
  }

  // Rückgabe: Fehlertext oder null. Ein Punkt mit gleichem Schlüssel (oder ohne Schlüssel mit gleichem Text) wird nicht doppelt angelegt.
  function add(node, item) {
    if (!node || !item) return 'Kein Punkt angegeben.';
    var text = String(item.text == null ? '' : item.text).replace(/\s+/g, ' ').trim();
    if (!text) return 'Der Punkt braucht einen Text.';
    if (text.length > LIMITS.text) return 'Ein Punkt darf höchstens ' + LIMITS.text + ' Zeichen haben.';
    var list = itemsOf(node);
    var key = item.key ? String(item.key).slice(0, 80) : '';
    var dupe = list.some(function (it) { return it && (key ? it.key === key : (!it.key && norm(it.text) === norm(text))); });
    if (dupe) return null;
    if (list.length >= LIMITS.items) return 'Höchstens ' + LIMITS.items + ' Punkte je Seite. Erledigte Punkte kannst du im Content-Diagramm löschen.';
    var entry = { id: newId(node), text: text, done: false, source: SOURCES[item.source] ? item.source : 'eigen' };
    if (key) entry.key = key;
    if (!Array.isArray(node.checklist)) node.checklist = [];
    node.checklist.push(entry);
    return null;
  }

  function find(node, id) { return itemsOf(node).filter(function (it) { return it && it.id === id; })[0] || null; }
  function toggle(node, id, done) { var it = find(node, id); if (it) it.done = !!done; }
  function rename(node, id, text) {
    var it = find(node, id);
    if (!it) return 'Der Punkt existiert nicht mehr.';
    var t = String(text == null ? '' : text).replace(/\s+/g, ' ').trim();
    if (!t) return 'Der Punkt braucht einen Text.';
    if (t.length > LIMITS.text) return 'Ein Punkt darf höchstens ' + LIMITS.text + ' Zeichen haben.';
    it.text = t;
    return null;
  }
  function remove(node, id) {
    if (!node || !Array.isArray(node.checklist)) return;
    node.checklist = node.checklist.filter(function (it) { return it && it.id !== id; });
    if (node.checklist.length === 0) delete node.checklist;
  }
  function progress(node) {
    var list = itemsOf(node);
    return { done: list.filter(function (it) { return it && it.done; }).length, total: list.length };
  }
  // Ist irgendwo im Diagramm ein Punkt mit diesem Schlüssel abgehakt? (zum Beispiel ein Kernfeld, das der Nutzer erledigt hat)
  function doneKey(store, key) {
    var nodes = store && store.diagram && Array.isArray(store.diagram.nodes) ? store.diagram.nodes : [];
    return nodes.some(function (n) { return itemsOf(n).some(function (it) { return it && it.key === key && it.done; }); });
  }

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-ck{margin:10px 0 0;}',
      '.cvz-ck-title{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cvz-muted);}',
      '.cvz-ck-list{list-style:none;margin:0;padding:0;}',
      '.cvz-ck-item{display:flex;align-items:center;gap:8px;min-height:44px;border-bottom:1px solid var(--cvz-border, rgba(148,163,184,.25));}',
      '.cvz-ck-item label{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;cursor:pointer;color:var(--cvz-text);overflow-wrap:break-word;}',
      '.cvz-ck-item input[type="checkbox"]{width:20px;height:20px;flex:0 0 auto;accent-color:var(--cvz-teal);}',
      '.cvz-ck-item.is-done label span{color:var(--cvz-muted);text-decoration:line-through;}',
      '.cvz-ck-text{flex:1 1 auto;min-width:0;}',
      '.cvz-ck button{min-height:44px;padding:6px 12px;cursor:pointer;background:var(--cvz-surface);color:var(--cvz-text);border:1px solid var(--cvz-border-strong, rgba(148,163,184,.4));font:inherit;font-size:13px;}',
      '.cvz-ck button:focus-visible,.cvz-ck input:focus-visible{outline:2px solid var(--cvz-teal);outline-offset:2px;}',
      '.cvz-ck-addrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px;}',
      '.cvz-ck-addrow input{flex:1 1 180px;min-height:44px;box-sizing:border-box;}',
      '.cvz-ck-error{margin:6px 0 0;font-size:13px;color:var(--cvz-amber);}',
      '.cvz-ck-adopt{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:6px 0 0;}',
      '.cvz-ck-adopt .cvz-ck-error{flex:1 0 100%;margin:0;}',
      '.cvz-ck-adopt select{min-height:44px;max-width:100%;}',
      '.cvz-ck-adopt button{min-height:44px;padding:6px 12px;cursor:pointer;background:var(--cvz-surface);color:var(--cvz-text);border:1px solid var(--cvz-border-strong, rgba(148,163,184,.4));font:inherit;font-size:13px;}',
      '.cvz-ck-adopt button[disabled]{cursor:default;color:var(--cvz-muted);}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  // Liste als Element. editable: Umbenennen, Löschen und eigene Punkte (Seitenfenster im Diagramm). Ohne editable nur abhaken (Karte im Pfad).
  // onChange wird nach jeder Änderung gerufen und speichert. Ohne Punkte und ohne editable: null.
  function list(opts) {
    var el = opts.el, node = opts.node;
    if (!el || !node) return null;
    if (!opts.editable && itemsOf(node).length === 0) return null;
    injectStyles();
    var box = el('div', { class: 'cvz-ck' });
    var err = el('p', { class: 'cvz-ck-error', 'aria-live': 'polite' });
    function done(msg) {
      err.textContent = msg || '';
      paint();
      if (!msg && typeof opts.onChange === 'function') opts.onChange();
    }
    function paint() {
      while (box.firstChild) box.removeChild(box.firstChild);
      var pr = progress(node);
      var title = el('p', { class: 'cvz-ck-title' }, [pr.total > 0 ? 'Checkliste ' + pr.done + ' von ' + pr.total + ' erledigt' : 'Checkliste']);
      box.appendChild(title);
      var ul = el('ul', { class: 'cvz-ck-list' });
      itemsOf(node).forEach(function (it) {
        var cb = el('input', { type: 'checkbox' });
        cb.checked = !!it.done;
        // Abhaken zeichnet die Liste nicht neu, damit der Fokus auf dem Kästchen bleibt (Tastatur)
        cb.addEventListener('change', function () {
          toggle(node, it.id, cb.checked);
          li.classList.toggle('is-done', cb.checked);
          var p = progress(node);
          title.textContent = 'Checkliste ' + p.done + ' von ' + p.total + ' erledigt';
          err.textContent = '';
          if (typeof opts.onChange === 'function') opts.onChange();
        });
        var li = el('li', { class: 'cvz-ck-item' + (it.done ? ' is-done' : '') }, [el('label', {}, [cb, el('span', { class: 'cvz-ck-text' }, [String(it.text)])])]);
        if (opts.editable) {
          var ren = el('button', { type: 'button', class: 'cvz-ck-ren', 'aria-label': 'Umbenennen: ' + it.text }, ['Ändern']);
          ren.addEventListener('click', function () {
            var input = el('input', { type: 'text', class: 'cvz-flow-input', maxlength: String(LIMITS.text), 'aria-label': 'Neuer Text' });
            input.value = it.text;
            var okBtn = el('button', { type: 'button' }, ['Übernehmen']);
            okBtn.addEventListener('click', function () { done(rename(node, it.id, input.value)); });
            input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); done(rename(node, it.id, input.value)); } });
            while (li.firstChild) li.removeChild(li.firstChild);
            li.appendChild(input); li.appendChild(okBtn);
            input.focus();
          });
          var del = el('button', { type: 'button', class: 'cvz-ck-del', 'aria-label': 'Löschen: ' + it.text }, ['Löschen']);
          del.addEventListener('click', function () { remove(node, it.id); done(null); });
          li.appendChild(ren); li.appendChild(del);
        }
        ul.appendChild(li);
      });
      if (ul.firstChild) box.appendChild(ul);
      if (opts.editable) {
        var input = el('input', { type: 'text', class: 'cvz-flow-input cvz-ck-new', maxlength: String(LIMITS.text + 1), placeholder: 'Eigener Punkt', 'aria-label': 'Eigenen Punkt ergänzen' });
        var addBtn = el('button', { type: 'button', class: 'cvz-ck-add' }, ['Hinzufügen']);
        function addNow() { var msg = add(node, { text: input.value, source: 'eigen' }); if (!msg) input.value = ''; done(msg); }
        addBtn.addEventListener('click', addNow);
        input.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); addNow(); } });
        box.appendChild(el('div', { class: 'cvz-ck-addrow' }, [input, addBtn]));
      }
      box.appendChild(err);
    }
    paint();
    return box;
  }

  // Seitenfenster im Content-Diagramm (nicht für Cluster-Thema und Off-Site-Maßnahmen, die keine eigene Seite sind)
  function panel(opts) {
    if (!opts || !opts.panel || !opts.node || opts.node.kind === 'topic' || opts.node.kind === 'offsite') return;
    var box = list({ el: opts.el, node: opts.node, editable: true, onChange: opts.save });
    if (box) opts.panel.appendChild(box);
  }

  // Übernehmen aus dem Conversion-Pfad: als eigene Seite (nur Lead-Magneten) oder als Checklistenpunkt einer gewählten Seite.
  // opts: el, store, title (zum Wiederfinden), item { text, source, key }, targets [{ ref, label }], defaultRef, page { label, note, extra, hint } oder null,
  // addOwnPage(label, note, extra) liefert Fehlertext oder null und speichert selbst, nodeOf(ref), commit(). Schon Übernommenes zeigt „Im Diagramm“.
  var adopters = [];
  function nodesOf(store) { return store && store.diagram && Array.isArray(store.diagram.nodes) ? store.diagram.nodes : []; }
  function adopted(opts) {
    var nodes = nodesOf(opts.store);
    if (opts.page && nodes.some(function (n) { return n && n.kind === 'custom' && norm(n.label) === norm(opts.page.label); })) return true;
    return !!(opts.item && opts.item.key) && nodes.some(function (n) { return has(n, opts.item.key); });
  }
  function adopt(opts) {
    var el = opts.el;
    injectStyles();
    var box = el('div', { class: 'cvz-ck-adopt', 'data-for': String(opts.title || '') });
    var note = '';
    function paint(msg) {
      while (box.firstChild) box.removeChild(box.firstChild);
      if (adopted(opts)) {
        box.appendChild(el('button', { type: 'button', disabled: '' }, ['Im Diagramm']));
        if (note) box.appendChild(el('p', { class: 'cvz-ck-error' }, [note]));
        return;
      }
      if (opts.page) {
        var pb = el('button', { type: 'button' }, ['Ins Diagramm übernehmen']);
        pb.addEventListener('click', function () {
          var err = typeof opts.addOwnPage === 'function' ? opts.addOwnPage(opts.page.label, opts.page.note, opts.page.extra) : 'Übernehmen ist hier nicht möglich.';
          if (!err) note = opts.page.hint || '';
          paint(err || '');
        });
        box.appendChild(pb);
      }
      var targets = opts.targets || [];
      var sel = null;
      if (targets.length > 1) {
        sel = el('select', { class: 'cvz-flow-input', 'aria-label': 'Seite für die Checkliste' }, targets.map(function (t) { return el('option', { value: String(t.ref) }, [t.label]); }));
        if (opts.defaultRef != null) sel.value = String(opts.defaultRef);
        box.appendChild(sel);
      }
      if (targets.length > 0) {
        var cb = el('button', { type: 'button' }, ['Zur Checkliste']);
        cb.addEventListener('click', function () {
          var ref = sel ? Number(sel.value) : targets[0].ref;
          var node = typeof opts.nodeOf === 'function' ? opts.nodeOf(ref) : null;
          if (!node) { paint('Die Seite steht nicht mehr im Content-Flow. Baue ihn dort aus dem Bericht neu auf.'); return; }
          var err = add(node, opts.item);
          if (!err && typeof opts.commit === 'function') opts.commit();
          paint(err || '');
        });
        box.appendChild(cb);
      }
      box.appendChild(el('p', { class: 'cvz-ck-error', 'aria-live': 'polite' }, [msg || '']));
    }
    paint('');
    adopters.push({ box: box, paint: paint });
    return box;
  }
  // Nach einer Änderung am Diagramm-Stand: Knöpfe neu zeichnen (zum Beispiel „Im Diagramm“). Losgelöste Bereiche fallen aus der Liste.
  function refreshAll() {
    adopters = adopters.filter(function (a) { return a.box.isConnected; });
    adopters.forEach(function (a) { a.paint(''); });
  }

  window.CVZ_CS_CHECKLIST = { LIMITS: LIMITS, add: add, has: has, toggle: toggle, rename: rename, remove: remove, progress: progress, doneKey: doneKey, list: list, panel: panel, adopt: adopt, refreshAll: refreshAll };
})();
