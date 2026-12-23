/*
 * Seitenplaner: Briefing-Formular
 *
 * Zweck: Zeigt das Briefing einer Seite: Seitentyp, Kernfelder (Zielrolle,
 * Journey-Phase, Autor, nächster Schritt) und die Felder des Seitentyps, mit
 * Kennzeichnung der Pflichtfelder, Hilfetext beim Anklicken (Leitfrage, gutes
 * und schwaches Beispiel) und der Anzeige, was für den Status "Bereit" noch
 * fehlt. Der Status wird immer berechnet und lässt sich nicht von Hand setzen.
 * Enthält außerdem den kleinen Baustein el(), den planerUi.js mitnutzt.
 * Einbindung: nach planerCore.js und planerTexts.js, vor planerUi.js.
 * Fehlt planerHandover.js, gibt es keinen Weg in den Aufbau, alles andere läuft weiter.
 * Benötigte Webflow-Elemente: keine (wird von planerUi.js in einen Container gezeichnet).
 * Ergebnis: window.CVZ_PLANNER_BRIEFING
 */
(function () {
  'use strict';
  if (window._cvlyPlannerBriefingInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var F = window.CVZ_PLANNER_FIELDS;
  var T = window.CVZ_PLANNER_TEXTS;
  if (!C || !F || !T) return;
  window._cvlyPlannerBriefingInit = true;

  var ERRORS = {
    limit_groesse: 'Der Stand wäre größer als 1 MB. Kürze den Text oder exportiere den Stand und lösche Inhalte.',
    typ: 'Diesen Seitentyp gibt es nicht.',
    standard: 'Das konnte nicht gespeichert werden.'
  };

  /* Baustein für Elemente. Texte laufen immer als Text in die Seite, nie als HTML. */
  function el(tag, attrs, children) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      var v = attrs[k];
      if (v === undefined || v === null || v === false) return;
      if (k === 'class') n.className = v;
      else if (k === 'text') n.textContent = v;
      else n.setAttribute(k, v === true ? '' : v);
    });
    (children || []).forEach(function (c) {
      if (c) n.appendChild(typeof c === 'string' ? document.createTextNode(c) : c);
    });
    return n;
  }

  function typeOptions(stand) {
    var list = F.types.map(function (t) { return { id: t.id, label: t.label }; });
    stand.eigene_typen.forEach(function (t) { list.push({ id: t.id, label: t.name }); });
    return list;
  }

  function option(value, label, selected) {
    var o = el('option', { value: value, text: label });
    if (selected) o.selected = true;
    return o;
  }

  function render(container, ctx) {
    container.textContent = '';
    var stand = ctx.stand;
    var topic = null, page = null, i;
    for (i = 0; i < stand.topics.length; i++) if (stand.topics[i].id === ctx.topicId) topic = stand.topics[i];
    if (!topic) return null;
    for (i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === ctx.pageId) page = topic.seiten[i];
    if (!page) return null;

    var prefix = 'cvz-pl-b-' + page.id + '-';
    var panel = el('section', { 'data-role': 'briefing', 'aria-label': 'Briefing' });
    var statusLine = el('p', { 'data-role': 'briefing-status', 'aria-live': 'polite' });
    var errorLine = el('p', { 'data-role': 'field-error', role: 'alert', class: 'cvz-pl-error' });
    var builder = null;

    function missing() {
      var m = [], b = page.briefing;
      C.fieldsFor(stand, page).forEach(function (f) {
        if (!f.required) return;
        var empty = !b[f.id] || !b[f.id].trim();
        if (empty) m.push(f.label);
        else if (f.type === 'asset' && !b.asset_art) m.push('Art des Assets');
      });
      if (!b.zielrolle || !b.zielrolle.trim()) m.push('Zielrolle');
      if (!page.phase) m.push('Journey-Phase');
      return m;
    }

    function refresh() {
      var ready = C.pageStatus(stand, page) === 'bereit';
      statusLine.textContent = ready ? 'Status: Bereit. Alle Pflichtangaben sind ausgefüllt.' : 'Status: Entwurf. Es fehlt noch: ' + missing().join(', ') + '.';
      if (builder) builder.update();
    }

    function set(fieldId, value) {
      var r = C.setField(stand, topic.id, page.id, fieldId, value);
      errorLine.textContent = r.ok ? '' : (ERRORS[r.grund] || ERRORS.standard);
      if (r.ok) ctx.onChange('field', fieldId);
      refresh();
    }

    function label(f, forId) {
      return el('label', { for: forId }, [f.label, f.required ? el('span', { class: 'cvz-pl-req', text: ' (Pflicht)' }) : null]);
    }

    function control(f) {
      var id = prefix + f.id, c;
      if (f.type === 'phase') {
        c = el('select', { id: id, 'data-field': f.id }, [option('', 'Bitte wählen', !page.phase)].concat(F.phases.map(function (p) { return option(p.id, p.label, page.phase === p.id); })));
        c.addEventListener('change', function () { set(f.id, c.value); });
        return [c];
      }
      var long = f.type === 'longtext' || f.type === 'asset';
      c = el(long ? 'textarea' : 'input', { id: id, 'data-field': f.id, rows: long ? '3' : null, type: long ? null : 'text' });
      c.value = page.briefing[f.id] || '';
      c.addEventListener('input', function () { set(f.id, c.value); });
      if (f.type !== 'asset') return [c];
      var kindId = prefix + 'asset_art';
      var kind = el('select', { id: kindId, 'data-field': 'asset_art' }, [option('', 'Bitte wählen', !page.briefing.asset_art)].concat(F.assetKinds.map(function (k) { return option(k.id, k.label, page.briefing.asset_art === k.id); })));
      kind.addEventListener('change', function () { set('asset_art', kind.value); });
      return [el('label', { for: kindId, text: 'Art des Assets (zuerst wählen)' }), kind, c];
    }

    function wrap(f) {
      var w = el('div', { class: 'cvz-pl-field', 'data-field-wrap': f.id, 'data-required': f.required ? '1' : null });
      w.appendChild(label(f, prefix + f.id));
      control(f).forEach(function (c) { w.appendChild(c); });
      return w;
    }

    var typeSelect = el('select', { id: prefix + 'typ', 'data-role': 'briefing-type' }, typeOptions(stand).map(function (t) { return option(t.id, t.label, t.id === page.typ); }));
    typeSelect.addEventListener('change', function () {
      var r = C.setPageType(stand, topic.id, page.id, typeSelect.value);
      if (r.ok) { ctx.onChange('type'); return; }
      errorLine.textContent = ERRORS[r.grund] || ERRORS.standard;
      typeSelect.value = page.typ;
    });

    var closeBtn = el('button', { type: 'button', 'data-action': 'close-briefing', text: 'Briefing schließen' });
    closeBtn.addEventListener('click', function () { ctx.onClose(); });

    var core = el('fieldset', {}, [el('legend', { text: 'Für jede Seite' })]);
    F.coreFields.forEach(function (f) { core.appendChild(wrap(f)); });
    var own = el('fieldset', {}, [el('legend', { text: 'Felder dieses Seitentyps' })]);
    C.fieldsFor(stand, page).forEach(function (f) { own.appendChild(wrap(f)); });

    panel.appendChild(el('h3', { text: 'Briefing' }));
    panel.appendChild(el('p', { class: 'cvz-pl-muted', text: page.titel }));
    panel.appendChild(closeBtn);
    panel.appendChild(statusLine);
    panel.appendChild(errorLine);
    panel.appendChild(el('div', { class: 'cvz-pl-field' }, [el('label', { for: prefix + 'typ', text: 'Seitentyp' }), typeSelect]));
    panel.appendChild(core);
    panel.appendChild(own);
    var V = window.CVZ_PLANNER_LIVE;
    if (V) panel.appendChild(V.section(stand, topic.id, page, el, function (kind) { ctx.onChange(kind); }));
    var H = window.CVZ_PLANNER_HANDOVER;
    builder = H ? H.section(stand, topic, page, missing) : null;
    if (builder) panel.appendChild(builder.element);

    /* Hilfetext beim Anklicken: Leitfrage, gutes und schwaches Beispiel. */
    panel.addEventListener('focus', function (e) {
      var w = e.target && e.target.closest ? e.target.closest('[data-field-wrap]') : null;
      if (!w) return;
      Array.prototype.forEach.call(panel.querySelectorAll('[data-role="help"]'), function (h) { h.parentNode.removeChild(h); });
      var h = T.help(page.typ, w.getAttribute('data-field-wrap'));
      if (!h) return;
      w.appendChild(el('div', { 'data-role': 'help', class: 'cvz-pl-help' }, [
        el('p', { text: 'Leitfrage: ' + h.frage }),
        el('p', { text: 'Gut: ' + h.gut }),
        el('p', { text: 'Schwach: ' + h.schwach })
      ]));
    }, true);

    container.appendChild(panel);
    refresh();
    return { refresh: refresh };
  }

  window.CVZ_PLANNER_BRIEFING = { el: el, render: render };
})();
