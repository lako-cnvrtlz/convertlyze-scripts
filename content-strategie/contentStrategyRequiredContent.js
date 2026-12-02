(function () {
  'use strict';
  if (window.CVZ_CS_REQUIRED) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Pflichtinhalte je Seite mit Status, Plan-Block mit Lücken und Zuordnungen, Eingabe von URL und Kernfeldern für eigene Seiten im Content-Flow,
  // Feld Branche im Produktprofil. Das Hauptskript übergibt el (Baustein für Elemente) und die Berichtsdaten. Texte gehen nur als Textknoten
  // in die Seite, nie als HTML. Rechnet nichts nach: Lücken, Zuordnungen und Sichtbarkeit entscheidet der Server beim Laden. Die Kernfelder
  // kommen mit dem Bericht, hier stehen keine Regeln. Fehlt dieses Skript, fällt in der Strategie nichts aus.

  var PHASE_LABELS = { comparison: 'Vergleich', decision: 'Entscheidung' };
  var STATUS_LABELS = { gefunden: 'Gefunden', nicht_gefunden: 'Nicht gefunden', nicht_geprueft: 'Nicht geprüft' };
  var BRANCHEN = [['bildung', 'Bildung'], ['fintech', 'Fintech'], ['hr_tech', 'HR-Tech'], ['manufacturing', 'Industrie und Fertigung'], ['proptech', 'Immobilien (PropTech)']];
  var MAX_KEYS = 6;

  function coreOf(result) { return result && result.required_content_core && typeof result.required_content_core === 'object' ? result.required_content_core : null; }

  // Pflichtinhalte einer Seite. Ohne das Feld (älterer Bericht) nichts. Der Empfänger (Mensch oder Agent) bleibt intern und wird nicht angezeigt.
  function items(el, page) {
    if (!page || !Array.isArray(page.required_content)) return null;
    var box = el('div', { class: 'cvz-cs-required' }, [el('p', { class: 'cvz-cs-hint' }, [el('strong', {}, ['Pflichtinhalte'])])]);
    if (page.required_content.length === 0) { box.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Keine Pflichtinhalte festgelegt.'])); return box; }
    var ul = el('ul', { class: 'cvz-cs-cmp-list' });
    page.required_content.forEach(function (it) {
      if (!it) return;
      var li = el('li', {}, [el('strong', {}, [String(it.name || '')]), ' (' + (STATUS_LABELS[it.status] || STATUS_LABELS.nicht_geprueft) + '): ' + String(it.purpose || '')]);
      if (it.status === 'gefunden' && it.evidence) li.appendChild(el('span', { class: 'cvz-cs-hint' }, [' Fundstelle: "' + String(it.evidence) + '"']));
      ul.appendChild(li);
    });
    box.appendChild(ul);
    return box;
  }

  // Plan-Block: Kernfelder, die im Plan fehlen (springt zur Karte), und Kernfelder, die der Nutzer einer eigenen Seite zugeordnet hat.
  function core(el, result, open) {
    var c = coreOf(result);
    if (!c) return null;
    var gaps = Array.isArray(c.gaps) ? c.gaps : [], covered = Array.isArray(c.user_covered) ? c.user_covered : [];
    var box = el('div', { class: 'cvz-cs-required' }, [el('p', { class: 'cvz-cs-hint' }, [el('strong', {}, ['Kernfelder im Plan'])])]);
    if (gaps.length === 0 && covered.length === 0) { box.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Alle Kernfelder sind im Plan.'])); return box; }
    var ul = el('ul', { class: 'cvz-cs-cmp-list' });
    gaps.forEach(function (g) {
      var li = el('li', {}, ['Fehlt im Plan: ' + g.label + ' (' + (PHASE_LABELS[g.phase] || g.phase) + ') ']);
      if (typeof open === 'function' && typeof g.page_ref === 'number') {
        var a = el('a', { href: '#', class: 'cvz-cs-roadmap-link' }, ['→ Zur Karte']);
        a.addEventListener('click', function (e) { e.preventDefault(); open(g.page_ref); });
        li.appendChild(a);
      }
      ul.appendChild(li);
    });
    covered.forEach(function (u) { ul.appendChild(el('li', {}, ['Vom Nutzer zugeordnet: ' + u.label + ' (' + (PHASE_LABELS[u.phase] || u.phase) + '), ' + String(u.url || '') + '. Inhalt nicht geprüft.'])); });
    box.appendChild(ul);
    if (gaps.length > 0 && c.has_visibility_data === false) box.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Ohne verbundene Search Console kannst du keine eigenen Seiten zuordnen, weil ihre Sichtbarkeit nicht bekannt ist.']));
    return box;
  }

  // Felder im Knotenpanel einer eigenen Seite: Adresse und Kernfelder. before und after sind die Rückrufe des Hauptskripts (Undo-Stand, Speichern).
  function nodeFields(el, node, result, before, after) {
    var c = coreOf(result);
    if (!c || !c.fields) return null;
    var wrap = el('div', { class: 'cvz-cs-required' });
    var hint = el('p', { class: 'cvz-cs-hint' });
    var own = (Array.isArray(c.own_pages) ? c.own_pages : []).filter(function (p) { return p && p.node_id === node.id; })[0];
    function setHint(text) { hint.textContent = text; }
    setHint(own ? (own.visible ? 'Vom Nutzer zugeordnet. Inhalt nicht geprüft.' : 'Keine Sichtbarkeit, erst überarbeiten. Die Zuordnung zählt nicht.') : 'Wird beim nächsten Laden ausgewertet.');
    var urlIn = el('input', { type: 'text', class: 'cvz-flow-input', placeholder: 'https://deine-domain.de/seite' });
    urlIn.value = node.url || '';
    var urlMsg = el('p', { class: 'cvz-cs-hint' });
    urlIn.addEventListener('change', function () {
      var v = urlIn.value.trim();
      if (v && !(v.length <= 300 && /^https?:\/\/[^\s\/]+\.[^\s\/]+/i.test(v))) { urlMsg.textContent = 'Bitte eine Adresse mit http:// oder https:// eintragen.'; return; }
      urlMsg.textContent = '';
      before(); if (v) node.url = v; else delete node.url; after(); setHint('Wird beim nächsten Laden ausgewertet.');
    });
    wrap.appendChild(el('label', {}, ['Adresse der Seite (URL)']));
    wrap.appendChild(urlIn); wrap.appendChild(urlMsg);
    wrap.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Welche Kernfelder deckt diese Seite? Es zählt nur, wenn die Seite in der Search Console Impressionen hat.']));
    var boxes = [];
    ['comparison', 'decision'].forEach(function (ph) {
      (c.fields[ph] || []).forEach(function (f) {
        var cb = el('input', { type: 'checkbox' });
        cb.checked = Array.isArray(node.core_keys) && node.core_keys.indexOf(f.key) >= 0;
        cb.addEventListener('change', function () {
          var keys = boxes.filter(function (b) { return b.cb.checked; }).map(function (b) { return b.key; });
          if (keys.length > MAX_KEYS) { cb.checked = false; return; }
          before(); if (keys.length) node.core_keys = keys; else delete node.core_keys; after(); setHint('Wird beim nächsten Laden ausgewertet.');
        });
        boxes.push({ cb: cb, key: f.key });
        wrap.appendChild(el('label', { class: 'cvz-cs-hint' }, [cb, ' ' + f.label + ' (' + PHASE_LABELS[ph] + ')']));
      });
    });
    wrap.appendChild(hint);
    return wrap;
  }

  // Auswahl der Branche im Produktprofil. Leer heißt: keine Zusatzfelder.
  function branchSelect(el, value) {
    var sel = el('select', { class: 'cvz-flow-input' }, [el('option', { value: '' }, ['Keine Auswahl'])]);
    BRANCHEN.forEach(function (b) { var o = el('option', { value: b[0] }, [b[1]]); if (value === b[0]) o.setAttribute('selected', 'selected'); sel.appendChild(o); });
    return sel;
  }

  window.CVZ_CS_REQUIRED = { items: items, core: core, nodeFields: nodeFields, branchSelect: branchSelect };
})();
