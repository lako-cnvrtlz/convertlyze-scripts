/**
 * Convertlyze - Top-Marken im gewählten Zeitraum (KI-Sichtbarkeits-Tracker, Tab Wettbewerb)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/brand-table.js
 *
 * Zweck: Zeigt, welche Marken ChatGPT und Gemini nennen und verlinken. Die Zahlen kommen vom Server
 * (dashboard-data, journey_comparison.brand_table), das Skript zeichnet nur.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/brand-table.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, fehlt nur die Tabelle.
 *
 * Schnittstelle: window.CvzBrandTable.render(brandTable, channel, makeTip) gibt ein Element zurück oder null.
 * channel: 'all', 'chat_gpt' oder 'gemini'. Alle Texte vom Server kommen als Text in die Seite.
 */
(function () {
  'use strict';
  if (window._cvzBrandTableInit) return;
  window._cvzBrandTableInit = true;

  var TIP = 'So viele Antworten nennen eine Marke oder verlinken ihre Seiten. Je Antwort zählt sie einmal.';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function countCell(count, answers) {
    return el('td', 'num', count + ' von ' + answers);
  }

  function render(brandTable, channel, makeTip) {
    var failed = brandTable && brandTable.error;
    var slice = brandTable && brandTable[channel || 'all'];
    if (!slice && !failed) return null;
    var box = el('div', 'cvz-brand-table');
    box.style.marginTop = '18px';
    var heading = el('p', 'cvz-section-label', 'Marken in den Antworten');
    heading.style.cssText = 'display:flex;align-items:center;';
    if (makeTip) heading.appendChild(makeTip(TIP));
    box.appendChild(heading);

    if (failed) {
      box.appendChild(el('p', 'cvz-card-placeholder-text', 'Marken-Tabelle gerade nicht verfügbar. Bitte lade die Seite in ein paar Minuten neu.'));
      return box;
    }

    if (!slice.answers) {
      box.appendChild(el('p', 'cvz-card-placeholder-text', 'Noch keine ausgewerteten Antworten. Die Markenerkennung läuft mit dem nächsten Tageslauf.'));
      return box;
    }

    var table = el('table', 'cvz-presence-table');
    table.style.minWidth = '0';   // drei Spalten passen auch auf 375 px
    var head = el('tr');
    ['Marke', 'genannt', 'verlinkt'].forEach(function (label, i) {
      var th = el('th', i ? 'num' : '', label);
      th.setAttribute('scope', 'col');
      head.appendChild(th);
    });
    var thead = el('thead');
    thead.appendChild(head);
    table.appendChild(thead);

    var body = el('tbody');
    var unwatched = false;
    slice.rows.forEach(function (row) {
      var tr = el('tr', row.own ? 'own' : '');
      var name = el('td', 'name');
      name.style.cssText = 'white-space:normal;flex-wrap:wrap;';
      name.appendChild(el('span', '', row.name));
      if (row.own) name.appendChild(el('span', 'cvz-sm-badge cvz-sm-badge-own', 'Ihr'));
      else if (!row.watched) {
        unwatched = true;
        var badge = el('span', 'cvz-sm-badge', 'nicht beobachtet');
        badge.style.color = 'var(--cvz-text-muted)';
        name.appendChild(badge);
      }
      tr.appendChild(name);
      tr.appendChild(countCell(row.named, slice.answers));
      tr.appendChild(countCell(row.linked, slice.answers));
      body.appendChild(tr);
    });
    table.appendChild(body);
    var wrap = el('div', 'cvz-presence-table-wrap');
    wrap.appendChild(table);
    box.appendChild(wrap);

    box.appendChild(el('p', 'cvz-chart-caption', 'Ausgewertet: ' + slice.answers + (slice.answers === 1 ? ' Antwort' : ' Antworten') + ' im Zeitraum.' +
      (unwatched ? ' Nicht beobachtete Marken könnt ihr unter „Beobachtete Wettbewerber“ ergänzen.' : '')));
    return box;
  }

  window.CvzBrandTable = { render: render };
})();
