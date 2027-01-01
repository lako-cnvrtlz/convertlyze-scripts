/**
 * Convertlyze: Übersicht "So entsteht der AI-Readiness-Score" im Analyse-Report
 *
 * Zeigt im Abschnitt AI Sichtbarkeit die vier Kriterien mit Wert und Begründung, einen greifenden
 * Deckel und einen festen Erklärtext. Datenquelle ist das Feld ai_readiness_kriterien der Analyse,
 * das report.js bereits lädt. Analysen ohne dieses Feld (ältere Analysen) zeigen nichts an.
 *
 * Einbinden (Webflow, Report-Seite, vor </body>, NACH report.js und ki-crawler-zugriff.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT>/analyse/ai-readiness-kriterien.js"></script>
 *
 * Benötigte Elemente: keine eigenen. Das Script hängt sich an den Abschnitt .section-deep-dive-ai,
 * den report.js aufbaut, und wartet auf das Ereignis cvz:report-ready.
 */
(function () {
  'use strict';
  if (window._cvlyAiReadinessCriteriaInit) return;
  window._cvlyAiReadinessCriteriaInit = true;

  // ── Konfiguration ──────────────────────────────────────────────────────────
  var TARGET = '.section-deep-dive-ai .cvz-cards';
  var METHOD_VERSION = 2;
  var CAP_REASON_TEXT = {
    javascript: 'der Großteil des Seiteninhalts erst per JavaScript geladen wird',
    robots_txt: 'die robots.txt wichtige KI-Anbieter sperrt (siehe KI-Crawler-Zugriff)',
  };
  var EXPLANATION =
    'AI Readiness prüft nur, was für alle KI-Suchdienste gleich gilt: ob sie deine Seite abrufen können, ' +
    'ob einzelne Abschnitte für sich verständlich sind, ob die Fakten klar dastehen und ob die Seite Belege ' +
    'enthält, die es nur bei dir gibt. Welche Quellen ChatGPT, Gemini oder Google AI Overviews tatsächlich ' +
    'nennen, unterscheidet sich stark. Das misst der Customer Journey Tracker.';

  var CSS =
    '.cvz-arc-list{list-style:none;padding:0;margin:0}' +
    '.cvz-arc-item{margin:0;padding:10px 0;border-bottom:1px solid rgba(255,255,255,.07);min-width:0}' +
    '.cvz-arc-head{display:flex;justify-content:space-between;align-items:baseline;gap:12px}' +
    '.cvz-arc-name{color:#EDF3F1;font-weight:600;overflow-wrap:anywhere}' +
    '.cvz-arc-value{color:#A9C9C4;white-space:nowrap;font-variant-numeric:tabular-nums}' +
    '.cvz-arc-reason{margin:4px 0 0;color:#B9CDC9;font-size:14px;overflow-wrap:anywhere}' +
    '.cvz-arc-cap{margin:0 0 8px;padding:8px 12px;border-left:3px solid #E8CB6A;background:rgba(232,203,106,.06);color:#EDF3F1}' +
    '.cvz-arc-explain{margin:12px 0 0;font-size:13px;color:#B7CAC6}';

  // ── Hilfen ─────────────────────────────────────────────────────────────────
  // Alle Texte gehen über textContent in die Seite, nie über innerHTML.
  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = String(text);
    return node;
  }

  function joinDe(items) {
    if (items.length <= 1) return items.join('');
    return items.slice(0, -1).join(', ') + ' und ' + items[items.length - 1];
  }

  function de(n) {
    return Number(n).toFixed(1).replace('.', ',');
  }

  function isNumber(v) {
    return typeof v === 'number' && isFinite(v);
  }

  function injectCss() {
    if (document.getElementById('cvz-arc-css')) return;
    var style = el('style');
    style.id = 'cvz-arc-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function capText(data) {
    var deckel = data.deckel;
    if (!deckel || !isNumber(deckel.wert)) return null;
    var reasons = (Array.isArray(deckel.gruende) ? deckel.gruende : [])
      .map(function (g) { return CAP_REASON_TEXT[g]; })
      .filter(Boolean);
    var text = 'Score begrenzt auf ' + de(deckel.wert);
    if (reasons.length) text += ', weil ' + joinDe(reasons);
    text += '.';
    if (isNumber(data.score_vor_deckel)) text += ' Die inhaltliche Bewertung lag bei ' + de(data.score_vor_deckel) + '.';
    return text;
  }

  // ── Aufbau der Karte ───────────────────────────────────────────────────────
  function buildCard(data) {
    var card = el('div', 'cvz-card cvz-card-summary cvz-arc');
    var label = el('div', 'cvz-card-label');
    label.appendChild(el('div', 'cvz-card-label-dot'));
    label.appendChild(document.createTextNode('So entsteht der AI-Readiness-Score'));
    card.appendChild(label);
    var body = el('div', 'cvz-card-body');

    var cap = capText(data);
    if (cap) body.appendChild(el('p', 'cvz-arc-cap', cap));

    var criteria = Array.isArray(data.kriterien) ? data.kriterien : [];
    if (criteria.length) {
      var list = el('ul', 'cvz-arc-list');
      list.setAttribute('aria-label', 'Kriterien des AI-Readiness-Scores');
      criteria.forEach(function (k) {
        if (!k || !isNumber(k.wert)) return;
        var li = el('li', 'cvz-arc-item');
        var head = el('div', 'cvz-arc-head');
        head.appendChild(el('span', 'cvz-arc-name', k.name || ''));
        head.appendChild(el('span', 'cvz-arc-value', de(k.wert) + ' von 10'));
        li.appendChild(head);
        if (k.begruendung) li.appendChild(el('p', 'cvz-arc-reason', k.begruendung));
        list.appendChild(li);
      });
      body.appendChild(list);
    } else {
      body.appendChild(el('p', null, 'AI Readiness konnte bei dieser Analyse nicht bewertet werden.'));
    }

    body.appendChild(el('p', 'cvz-arc-explain', EXPLANATION));
    card.appendChild(body);
    return card;
  }

  function render() {
    var report = window.CVZ_REPORT;
    var data = report && report.analysis && report.analysis.ai_readiness_kriterien;
    if (!data || typeof data !== 'object' || data.version !== METHOD_VERSION) return;
    var target = document.querySelector(TARGET);
    if (!target || target.querySelector('.cvz-arc')) return;
    injectCss();
    // Unter die Karte "KI-Crawler-Zugriff", falls sie schon da ist, sonst ganz nach oben
    var crawler = target.querySelector('.cvz-crawler');
    target.insertBefore(buildCard(data), crawler ? crawler.nextSibling : target.firstChild);
  }

  document.addEventListener('cvz:report-ready', render);
  // Falls das Ereignis schon vor dem Laden dieses Scripts kam
  if (window.CVZ_REPORT) render();
})();
