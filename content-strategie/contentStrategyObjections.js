(function () {
  'use strict';
  if (window.CVZ_CS_OBJECTIONS) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Einwände sammeln: bis zu zwei Zusatzfelder je Rolle im Formular (der erste Einwand bleibt im bisherigen Feld), Liste aller Einwände mit
  // Kaufphase und Status in der Ansicht "Zielgruppen" und die Erinnerung an der Karte der passenden Kaufphase. Ein Einwand gehört zu einer
  // Kaufphase, nie zu einer Seite. "Beantwortet" setzt allein der Server, mit Zitat aus dem Text einer bestehenden Seite. Das Skript rechnet
  // nichts nach. Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, bleibt das Formular bei einem Einwand je Rolle.
  // Das Hauptskript ruft fields, values, build(result, el, open) und reminder(el, result, page, ref) auf. open(ref) öffnet die Seitenkarte.

  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung' };
  var MAX_OBJECTIONS = 3;
  var MAX_CHARS = 200;
  var EXTRA_FIELDS = MAX_OBJECTIONS - 1;

  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }

  // Einwände aus dem Bericht. Ohne das Feld (älterer Bericht) leer.
  function itemsOf(result) {
    var list = result && Array.isArray(result.objections) ? result.objections : [];
    return list.filter(function (o) { return o && typeof o === 'object' && typeof o.text === 'string' && o.text; });
  }
  function isDone(o) { return o.status === 'beantwortet'; }
  function who(o) { return typeof o.role === 'string' ? o.role : ''; }

  // Zusatzfelder einer Rolle. role.einwaende[0] steht im bisherigen Feld des Formulars, die weiteren hier. makeGrowArea und registry kommen vom Hauptskript.
  function fields(el, role, makeGrowArea, registry) {
    var existing = role && Array.isArray(role.einwaende) ? role.einwaende.slice(1, 1 + EXTRA_FIELDS) : [];
    var wrap = el('div', { class: 'cvz-cs-objections-extra' });
    var areas = [];
    for (var i = 0; i < EXTRA_FIELDS; i++) {
      var ta = makeGrowArea(typeof existing[i] === 'string' ? existing[i] : '', 'Noch ein Einwand, wenn es einen gibt', registry);
      ta.setAttribute('maxlength', String(MAX_CHARS));
      areas.push(ta);
      wrap.appendChild(el('label', { class: 'cvz-cs-field' }, [el('span', { class: 'cvz-cs-field-label' }, ['Weiterer Einwand (optional)']), ta]));
    }
    return { node: wrap, values: function () { return areas.map(function (a) { return norm(a.value); }).filter(Boolean); } };
  }

  // Alle Einwände einer Rolle: erster Wert zuerst, Leeres und Doppelte (Groß/Klein egal) fallen weg, höchstens drei, je höchstens 200 Zeichen.
  function values(extra, first) {
    var out = [], seen = {};
    [norm(first)].concat(extra && typeof extra.values === 'function' ? extra.values() : []).forEach(function (t) {
      t = norm(t).slice(0, MAX_CHARS);
      var key = t.toLowerCase();
      if (!t || seen[key] || out.length >= MAX_OBJECTIONS) return;
      seen[key] = true;
      out.push(t);
    });
    return out;
  }

  // Liste für die Ansicht "Zielgruppen": offene Einwände zuerst. Beantwortete nennen die Seite mit Sprung zur Karte und die Fundstelle.
  // Der Hinweis (objections_note) sagt, warum es keine Übersicht über mehrere Rollen gibt.
  function build(result, el, open) {
    var items = itemsOf(result);
    var note = result && typeof result.objections_note === 'string' ? result.objections_note : '';
    if (items.length === 0 && !note) return [];
    var box = el('div', { class: 'cvz-cs-required' }, [el('p', { class: 'cvz-cs-hint' }, [el('strong', {}, ['Einwände der Rollen'])])]);
    if (note) box.appendChild(el('p', { class: 'cvz-cs-hint' }, [note]));
    if (items.length > 0) {
      box.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Offene Einwände musst du noch beantworten, auf einer Seite der passenden Kaufphase. Beantwortet gilt nur bei bestehenden Seiten mit Fundstelle im Text.']));
      var ul = el('ul', { class: 'cvz-cs-cmp-list' });
      items.filter(function (o) { return !isDone(o); }).concat(items.filter(isDone)).forEach(function (o) {
        var done = isDone(o);
        var li = el('li', {}, [el('strong', {}, [who(o)]), ': ' + o.text + ' (Kaufphase: ' + (PHASE_LABELS[o.phase] || String(o.phase || '')) + ', Status: ' + (done ? 'Beantwortet' : 'Offen') + ') ']);
        var on = done && o.answered_on && typeof o.answered_on === 'object' ? o.answered_on : null;
        if (on && on.evidence) li.appendChild(el('span', { class: 'cvz-cs-hint' }, [' Fundstelle: "' + String(on.evidence) + '" ']));
        if (on && typeof open === 'function' && typeof on.page_ref === 'number') {
          var a = el('a', { href: '#', class: 'cvz-cs-roadmap-link' }, ['→ Zur Karte']);
          a.addEventListener('click', function (e) { e.preventDefault(); open(on.page_ref); });
          li.appendChild(a);
        }
        ul.appendChild(li);
      });
      box.appendChild(ul);
    }
    return [box];
  }

  // Erinnerung an der Seitenkarte: offene Einwände der Kaufphase der Seite und die, die diese Seite nachweislich beantwortet. Keine Zusage.
  // Die Conversion-Seite (ref -1) zählt als Entscheidung.
  function reminder(el, result, page, ref) {
    var all = itemsOf(result);
    if (all.length === 0) return null;
    var phase = ref === -1 ? 'decision' : (page && page.messy_middle_phase) || '';
    if (!phase) return null;
    var inPhase = all.filter(function (o) { return o.phase === phase; });
    var open = inPhase.filter(function (o) { return !isDone(o); });
    var here = inPhase.filter(function (o) { return isDone(o) && o.answered_on && o.answered_on.page_ref === ref; });
    if (open.length === 0 && here.length === 0) return null;
    var box = el('div', { class: 'cvz-cs-required' });
    var block = function (title, hint, list) {
      box.appendChild(el('p', { class: 'cvz-cs-hint' }, [el('strong', {}, [title])]));
      if (hint) box.appendChild(el('p', { class: 'cvz-cs-hint' }, [hint]));
      var ul = el('ul', { class: 'cvz-cs-cmp-list' });
      list.forEach(function (o) { ul.appendChild(el('li', {}, [el('strong', {}, [who(o)]), ': ' + o.text])); });
      box.appendChild(ul);
    };
    if (open.length > 0) block('Offene Einwände dieser Phase', 'Prüfe, ob diese Seite sie beantwortet.', open);
    if (here.length > 0) block('Beantwortet auf dieser Seite', '', here);
    return box;
  }

  window.CVZ_CS_OBJECTIONS = { fields: fields, values: values, build: build, reminder: reminder };
})();
