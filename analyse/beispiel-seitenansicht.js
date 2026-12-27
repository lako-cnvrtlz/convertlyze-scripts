/**
 * Convertlyze: Seitenansicht der Beispielanalyse
 *
 * Zweck: zeigt die (fiktive) Landingpage mit nummerierten Markern. Ein Klick zeigt den Befund und, wo vorhanden,
 * einen Beispielvorschlag des KI-Agenten. Rein zur Ansicht, ohne Login und ohne Aufrufe an ein Backend.
 *
 * Einbindung: wird von beispielanalyse.js nachgeladen.
 * Benötigt: window.CVZ_REPORT.analysis mit page_snapshot und example_changes, Webflow-Element .section-deep-dive-hero
 */
(function () {
  'use strict';
  if (window._cvlyBeispielViewInit) return;
  window._cvlyBeispielViewInit = true;

  var IMAGE_URL = (document.currentScript && document.currentScript.src || '').replace(/[^/]*$/, '') + 'beispiel-seite.jpg';
  var TARGET = '.section-deep-dive-hero';
  var TEAL = '#4fd1c5';
  var DARK = '#0d1117';
  var SEVERITY = {
    critical: { label: 'Kritisch', color: '#ef4444' },
    high: { label: 'Hoch', color: '#f59e0b' },
    medium: { label: 'Mittel', color: '#10b981' }
  };
  var CATEGORY = { 'Wettbewerb': 'Differenzierung', 'Search Intent': 'Suchabsicht', 'AI Readiness': 'KI-Sichtbarkeit' };

  var CSS = [
    '.cvb{max-width:1200px;margin:0 auto;padding:40px 24px 8px;font-family:Geist,"Segoe UI",sans-serif;color:#e2e8f0;box-sizing:border-box}',
    '.cvb *{box-sizing:border-box;border-radius:0}',
    '.cvb h2{font-family:Syne,sans-serif;font-size:clamp(22px,4vw,36px);text-align:center;margin:0 0 8px;color:#e6edf3}',
    '.cvb-sub{text-align:center;color:#718096;margin:0 0 24px;font-size:14px}',
    '.cvb-grid{display:grid;grid-template-columns:minmax(0,3fr) minmax(0,2fr);gap:20px;align-items:start}',
    '.cvb-page{position:relative;border:1px solid rgba(255,255,255,.1)}',
    '.cvb-page img{display:block;width:100%;height:auto}',
    '.cvb-pin{position:absolute;width:28px;height:28px;margin:-10px 0 0 -10px;padding:0;border:2px solid #fff;color:' + DARK + ';font-weight:700;font-size:13px;cursor:pointer}',
    '.cvb-pin[aria-pressed="true"]{outline:3px solid ' + TEAL + ';outline-offset:2px}',
    '.cvb-pin:focus-visible,.cvb-btn:focus-visible{outline:2px solid ' + TEAL + ';outline-offset:3px}',
    '.cvb-side{position:sticky;top:120px}',
    '.cvb-panel{margin-bottom:12px;border:1px solid rgba(79,209,197,.25);background:' + DARK + ';padding:20px;overflow-wrap:anywhere}',
    '.cvb-meta{font-size:12px;color:#718096;margin:0 0 10px}',
    '.cvb-panel p{margin:0 0 12px;font-size:14px;line-height:1.6}',
    '.cvb-label{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:' + TEAL + ';margin:16px 0 6px}',
    '.cvb-row{border-left:2px solid rgba(255,255,255,.15);padding:6px 12px;margin-bottom:8px;font-size:14px;line-height:1.5}',
    '.cvb-row.cvb-new{border-left-color:' + TEAL + '}',
    '.cvb-btn{background:transparent;border:1px solid ' + TEAL + ';color:' + TEAL + ';padding:10px 16px;cursor:pointer;font:inherit;font-size:13px}',
    '@media(max-width:767px){.cvb{padding-left:16px;padding-right:16px}.cvb-grid{grid-template-columns:minmax(0,1fr)}.cvb-side{position:static}.cvb-pin{width:24px;height:24px;font-size:11px}}'
  ].join('');

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function row(label, value, isNew) {
    var box = el('div', 'cvb-row' + (isNew ? ' cvb-new' : ''));
    box.appendChild(el('strong', '', label + ': '));
    box.appendChild(document.createTextNode(value));
    return box;
  }

  function changeBlock(change) {
    var box = el('div');
    var isLine = change.art === 'neu_danach';
    box.appendChild(el('div', 'cvb-label', 'Beispielvorschlag des KI-Agenten'));
    box.appendChild(row(isLine ? 'Darüber steht' : 'Vorher', change.vorher, false));
    box.appendChild(row(isLine ? 'Neue Zeile' : 'Nachher', change.nachher, true));
    box.appendChild(el('p', 'cvb-meta', change.begruendung));
    return box;
  }

  function showMarker(panel, marker, changes) {
    var severity = SEVERITY[marker.severity] || SEVERITY.medium;
    var change = changes.filter(function (c) { return c.element_id === marker.element_id; })[0];
    var categories = [marker.category]
      .concat((marker.also || []).map(function (other) { return other.category; }))
      .map(function (c) { return CATEGORY[c] || c; });
    panel.textContent = '';
    panel.appendChild(el('p', 'cvb-meta', 'Punkt ' + marker.n + ' · ' + severity.label + ' · ' + categories.join(', ')));
    panel.appendChild(el('p', '', marker.problem));
    panel.appendChild(el('div', 'cvb-label', 'Lösung'));
    panel.appendChild(el('p', '', marker.loesung));
    if (change) panel.appendChild(changeBlock(change));
  }

  function buildView(snapshot, changes) {
    var view = el('div', 'cvb');
    view.appendChild(el('h2', '', 'Seitenansicht'));
    view.appendChild(el('p', 'cvb-sub', 'Klick auf eine Nummer: Befund und Vorschlag direkt an der Stelle. Seite und Anbieter sind fiktiv.'));

    var grid = el('div', 'cvb-grid');
    var page = el('div', 'cvb-page');
    var image = el('img');
    image.src = IMAGE_URL;
    image.width = snapshot.image_width;
    image.height = snapshot.image_height;
    image.loading = 'lazy';
    image.alt = 'Fiktive Beispiel-Landingpage mit markierten Befunden';
    page.appendChild(image);

    var panel = el('div', 'cvb-panel');
    panel.setAttribute('aria-live', 'polite');
    var boxes = {};
    snapshot.elements.forEach(function (element) { boxes[element.id] = element.box; });
    var pins = [];

    function select(index, userAction) {
      pins.forEach(function (pin, i) { pin.setAttribute('aria-pressed', String(i === index)); });
      showMarker(panel, snapshot.markers[index], changes);
      if (!userAction) return;
      // Auf schmalen Bildschirmen liegt das Feld unter dem Bild und wäre sonst nicht zu sehen
      if (window.matchMedia('(max-width:767px)').matches) {
        panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    }

    snapshot.markers.forEach(function (marker, index) {
      var box = boxes[marker.element_id];
      if (!box) return;
      var pin = el('button', 'cvb-pin', String(marker.n));
      pin.type = 'button';
      pin.dataset.severity = marker.severity;
      pin.style.left = (box.x * 100) + '%';
      pin.style.top = (box.y * 100) + '%';
      pin.style.background = (SEVERITY[marker.severity] || SEVERITY.medium).color;
      pin.setAttribute('aria-label', 'Punkt ' + marker.n + ': ' + marker.problem);
      pin.addEventListener('click', function () { select(pins.indexOf(pin), true); });
      pins.push(pin);
      page.appendChild(pin);
    });

    // Alle Punkte der Reihe nach durchgehen, ohne zum Bild zurückzuscrollen
    var next = el('button', 'cvb-btn', 'Nächster Punkt');
    next.type = 'button';
    next.addEventListener('click', function () {
      var current = pins.findIndex(function (pin) { return pin.getAttribute('aria-pressed') === 'true'; });
      select((current + 1) % pins.length, false);
    });

    var side = el('div', 'cvb-side');
    side.appendChild(panel);
    side.appendChild(next);

    grid.appendChild(page);
    grid.appendChild(side);
    view.appendChild(grid);
    var firstCritical = pins.findIndex(function (pin) { return pin.dataset.severity === 'critical'; });
    if (pins.length) select(Math.max(0, firstCritical), false);
    return view;
  }

  function render() {
    var report = window.CVZ_REPORT;
    var analysis = report && report.analysis;
    var snapshot = analysis && analysis.page_snapshot;
    var target = document.querySelector(TARGET);
    if (!snapshot || !target || document.querySelector('.cvb')) return;
    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);
    target.parentNode.insertBefore(buildView(snapshot, analysis.example_changes || []), target);
  }

  document.addEventListener('cvz:report-ready', render);
  if (window.CVZ_REPORT) render();
})();
