/**
 * Convertlyze - Markentabelle im Tab Wettbewerb (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/brand-table.js
 *
 * Zweck: Eine Tabelle für beobachtete und nicht beobachtete Marken. Die Zahlen kommen vom Server, das Skript
 * zeichnet nur. Beobachtete Marken und die eigene: aus brand_presence (alle Antworten). Nicht beobachtete:
 * aus brand_table, erst wenn mindestens 90 % der Antworten darauf ausgewertet sind.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/brand-table.js"></script>
 *
 * Benötigte Webflow-Elemente: keine.
 *
 * Schnittstelle: window.CvzBrandTable.render({data, slice, channel, phase, ownDomain, fmtPct, onDecide, onAdd, onRemove}) gibt
 * ein Element zurück. onDecide(name, 'excluded' | null) blendet eine Marke aus oder holt sie zurück. onAdd(domain, name)
 * übernimmt eine Domain als beobachteten Wettbewerber, onRemove(domain) nimmt sie heraus. Alle geben ein Promise zurück. Ohne data.can_decide
 * gibt es keine Schaltflächen.
 * data: journey_comparison.brand_table, slice: brand_presence-Ausschnitt {runs, brands}. Texte vom Server
 * kommen als Text in die Seite.
 */
(function () {
  'use strict';
  if (window._cvzBrandTableInit) return;
  window._cvzBrandTableInit = true;

  var MIN_COVERAGE = 0.9;
  var draft = null;   // offene Domain-Eingabe {name, value}, übersteht das Neuzeichnen der Seite
  var hiddenOpen = false;   // "Ausgeblendet" bleibt nach dem Neuzeichnen offen

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function countCell(rate, count, fmtPct) {
    var td = el('td', 'num', fmtPct(rate || 0) + ' ');
    td.appendChild(el('span', 'cnt', '(' + count + ')'));
    return td;
  }

  function favicon(domain) {
    var img = el('img');
    img.src = 'https://www.google.com/s2/favicons?sz=32&domain=' + encodeURIComponent(domain);
    img.width = 16; img.height = 16; img.alt = '';
    img.onerror = function () { this.style.visibility = 'hidden'; };
    return img;
  }

  function watchedRows(slice, ownDomain) {
    return (slice.brands || []).filter(function (b) { return b.own || b.present > 0; }).map(function (b) {
      var name = b.own ? ownDomain : b.domain;
      return { name: name, domain: name, own: b.own, watched: true, rate: b.rate, named: b.named, namedRate: b.named_rate,
        linked: b.cited, linkedRate: b.cited_rate, share: b.share };
    });
  }

  // Nicht beobachtete Marken zur Auswahl, oder der Grund, warum sie fehlen.
  function otherRows(data, slice, channel, phase) {
    if (data && data.error) {
      return { rows: [], note: 'Die nicht beobachteten Marken sind gerade nicht verfügbar. Bitte lade die Seite in ein paar Minuten neu.' };
    }
    var table = data && data[channel];
    var part = table && (phase === 'total' ? table : table.phases && table.phases[phase]);
    if (!part || !part.others || !slice.runs) return { rows: [], note: '' };
    if (part.answers / slice.runs < MIN_COVERAGE) {
      return { rows: [], note: 'Weitere Marken erscheinen, sobald 90 % der Antworten darauf ausgewertet sind. Stand: ' +
        part.answers + ' von ' + slice.runs + '.' };
    }
    var rate = function (n) { return part.answers ? n / part.answers * 100 : 0; };
    return { note: '', rows: part.others.map(function (r) {
      return { name: r.name, own: false, watched: false, rate: rate(r.present), named: r.named, namedRate: rate(r.named),
        linked: r.linked, linkedRate: rate(r.linked), share: null, suggestion: r.suggested_domain || '' };
    }) };
  }

  function chip(label, ariaLabel, onClick) {
    var button = el('button', 'cvz-persona-chip', label);
    button.type = 'button';
    button.style.marginLeft = '6px';
    button.setAttribute('aria-label', ariaLabel);
    button.addEventListener('click', function () { onClick(button); });
    return button;
  }

  function save(button, errorLine, action, onSuccess, fallback) {
    button.disabled = true;
    errorLine.textContent = '';
    action().then(onSuccess, function (e) {
      button.disabled = false;
      errorLine.textContent = fallback(e);
    });
  }

  function notSaved() { return 'Nicht gespeichert, bitte versuche es erneut.'; }

  // Auswahlfeld je Marke: zeigt den Stand und bietet die Änderungen an. options: [[wert, text, aktion], …]
  function statusSelect(label, name, options) {
    var select = el('select', 'cvz-brand-select');
    select.setAttribute('aria-label', 'Status von ' + name);
    [['', label]].concat(options).forEach(function (o) {
      var option = el('option', '', o[1]);
      option.value = o[0];
      select.appendChild(option);
    });
    // 16px, damit das iPhone beim Antippen nicht in die Seite zoomt.
    select.style.cssText = 'display:block;margin-top:4px;max-width:100%;font-size:16px;padding:2px 4px;border-radius:0;' +
      'background:var(--cvz-navy-raised);color:var(--cvz-text);border:1px solid var(--cvz-border);';
    select.addEventListener('change', function () {
      var chosen = options.filter(function (o) { return o[0] === select.value; })[0];
      select.value = '';
      if (chosen) chosen[2](select);
    });
    return select;
  }

  function decideButton(label, name, decision, onDecide, errorLine) {
    return chip(label, label + ': ' + name, function (button) {
      save(button, errorLine, function () { return Promise.resolve(onDecide(name, decision)); }, function () {}, notSaved);
    });
  }

  // "Wettbewerber": erst die Domain prüfen, dann speichern.
  function unwatchedControl(row, actions, errorLine) {
    var box = el('div');
    function closed() {
      box.textContent = '';
      var options = [];
      if (actions.add) options.push(['add', 'Beobachten', function () {
        draft = { name: row.name, value: row.suggestion };
        opened();
      }]);
      options.push(['excluded', 'Kein Wettbewerber', function (select) {
        save(select, errorLine, function () { return Promise.resolve(actions.decide(row.name, 'excluded')); }, function () {}, notSaved);
      }]);
      box.appendChild(statusSelect('Nicht beobachtet', row.name, options));
    }
    function opened() {
      box.textContent = '';
      var input = el('input');
      input.type = 'text';
      input.className = 'cvz-changelog-custom-input';
      input.value = draft.value;
      input.placeholder = 'Domain, z. B. beispiel.de';
      input.setAttribute('aria-label', 'Domain von ' + row.name);
      // 16px, damit das iPhone beim Antippen nicht in die Seite zoomt.
      input.style.cssText = 'margin-top:4px;font-size:16px;';
      input.addEventListener('input', function () { if (draft) draft.value = input.value; });
      box.appendChild(input);
      box.appendChild(chip('Hinzufügen', row.name + ' als Wettbewerber hinzufügen', function (button) {
        var domain = input.value.trim();
        if (!domain) { errorLine.textContent = 'Bitte gib die Domain ein.'; return; }
        save(button, errorLine, function () { return Promise.resolve(actions.add(domain, row.name)); },
          function () { draft = null; closed(); },
          function (e) { return (e && e.message) || notSaved(); });
      }));
      box.appendChild(chip('Abbrechen', 'Abbrechen: ' + row.name, function () {
        draft = null;
        errorLine.textContent = '';
        closed();
      }));
    }
    if (draft && draft.name === row.name) opened(); else closed();
    return box;
  }

  function hiddenList(names, onDecide, errorLine) {
    var details = el('details', 'cvz-chart-caption');
    details.appendChild(el('summary', '', 'Ausgeblendet (' + names.length + ')'));
    details.open = hiddenOpen;
    details.addEventListener('toggle', function () { hiddenOpen = details.open; });
    names.forEach(function (name) {
      var line = el('p', '', name);
      line.appendChild(decideButton('Zurückholen', name, null, onDecide, errorLine));
      details.appendChild(line);
    });
    return details;
  }

  function tableRow(row, maxRate, fmtPct, actions, errorLine) {
    var tr = el('tr', row.own ? 'own' : '');
    var name = el('td', 'name');
    name.style.display = 'table-cell';   // Das Auswahlfeld steht unter dem Namen, nicht daneben (spart Breite auf dem Handy).
    if (row.domain) {
      var icon = favicon(row.domain);
      icon.style.cssText = 'margin-right:8px;vertical-align:middle;';
      name.appendChild(icon);
    }
    var label = el('span', '', row.name);
    if (!row.watched) label.style.color = 'inherit';   // Gelb steht für beobachtete Wettbewerber
    name.appendChild(label);
    if (row.own) {
      var ownBadge = el('span', 'cvz-sm-badge cvz-sm-badge-own', 'Ihr');
      ownBadge.style.marginLeft = '8px';
      name.appendChild(ownBadge);
    }
    else if (!row.watched) {
      if (actions) name.appendChild(unwatchedControl(row, actions, errorLine));
      else {
        var badge = el('span', 'cvz-sm-badge', 'nicht beobachtet');
        badge.style.color = 'var(--cvz-text-muted)';
        badge.style.marginLeft = '8px';
        name.appendChild(badge);
      }
    } else if (actions && actions.remove) {
      name.appendChild(statusSelect('Beobachtet', row.name, [['remove', 'Nicht mehr beobachten', function (select) {
        save(select, errorLine, function () { return Promise.resolve(actions.remove(row.domain)); }, function () {
          select.disabled = false;   // nach "Abbrechen" in der Rückfrage wieder bedienbar
        }, function (e) { return (e && e.message) || notSaved(); });
      }]]));
    }
    tr.appendChild(name);
    var presence = el('td');
    var bar = el('span', 'cvz-presence-bar');
    var fill = el('i');
    fill.style.width = ((row.rate || 0) / maxRate * 100).toFixed(1) + '%';
    bar.appendChild(fill);
    presence.appendChild(bar);
    presence.appendChild(el('b', '', fmtPct(row.rate || 0)));
    tr.appendChild(presence);
    tr.appendChild(countCell(row.namedRate, row.named, fmtPct));
    tr.appendChild(countCell(row.linkedRate, row.linked, fmtPct));
    tr.appendChild(el('td', 'num cnt', row.share == null ? '–' : fmtPct(row.share)));
    return tr;
  }

  function render(opts) {
    var slice = opts.slice || { runs: 0, brands: [] };
    var fmtPct = opts.fmtPct;
    var others = otherRows(opts.data, slice, opts.channel || 'all', opts.phase || 'total');
    var rows = watchedRows(slice, opts.ownDomain).concat(others.rows).sort(function (a, b) { return (b.rate || 0) - (a.rate || 0); });
    var maxRate = Math.max.apply(null, rows.map(function (r) { return r.rate || 0; }).concat([1]));

    var box = el('div', 'cvz-brand-table');
    var table = el('table', 'cvz-presence-table');
    var head = el('tr');
    ['Marke', 'Präsenz', 'genannt', 'als Quelle verlinkt', 'Anteil unter den beobachteten Wettbewerbern'].forEach(function (label, i) {
      var th = el('th', i > 1 ? 'num' : '', label);
      th.setAttribute('scope', 'col');
      head.appendChild(th);
    });
    var thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);
    var body = el('tbody');
    var onDecide = opts.data && opts.data.can_decide ? opts.onDecide : null;
    var actions = onDecide ? { decide: onDecide, add: opts.onAdd, remove: opts.onRemove } : null;
    var errorLine = el('p', 'cvz-brand-error');
    errorLine.setAttribute('role', 'alert');
    rows.forEach(function (row) { body.appendChild(tableRow(row, maxRate, fmtPct, actions, errorLine)); });
    table.appendChild(body);
    var wrap = el('div', 'cvz-presence-table-wrap');
    wrap.appendChild(table);
    box.appendChild(wrap);
    box.appendChild(errorLine);
    if (onDecide && opts.data.hidden && opts.data.hidden.length) box.appendChild(hiddenList(opts.data.hidden, onDecide, errorLine));

    var absent = (slice.brands || []).filter(function (b) { return !b.own && !b.present; }).map(function (b) { return b.domain; });
    if (absent.length) box.appendChild(el('p', 'cvz-chart-caption', absent.join(', ') + (absent.length === 1 ? ' kommt' : ' kommen') + ' in dieser Auswahl nicht vor.'));
    if (others.note) box.appendChild(el('p', 'cvz-chart-caption', others.note));
    else if (others.rows.length) box.appendChild(el('p', 'cvz-chart-caption', actions
      ? 'Welche Marken ihr beobachtet, wählt ihr im Feld unter dem Namen.'
      : 'Nicht beobachtete Marken könnt ihr unter „Beobachtete Wettbewerber“ ergänzen.'));
    return box;
  }

  window.CvzBrandTable = { render: render };
})();
