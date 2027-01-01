/**
 * Convertlyze – Übersicht "KI-Crawler-Zugriff" im Analyse-Report
 *
 * Zeigt im Abschnitt AI Sichtbarkeit, welche KI-Anbieter die Landingpage laut robots.txt abrufen dürfen.
 * Datenquelle ist das Feld ai_crawler_access der Analyse, das report.js bereits lädt.
 * Analysen ohne dieses Feld (ältere Analysen) zeigen nichts an.
 *
 * Einbinden (Webflow, Report-Seite, vor </body>, NACH report.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT>/analyse/ki-crawler-zugriff.js"></script>
 *
 * Benötigte Elemente: keine eigenen. Das Script hängt sich an den Abschnitt .section-deep-dive-ai,
 * den report.js aufbaut, und wartet auf das Ereignis cvz:report-ready.
 */
(function () {
  'use strict';
  if (window._cvlyCrawlerAccessInit) return;
  window._cvlyCrawlerAccessInit = true;

  // ── Konfiguration ──────────────────────────────────────────────────────────
  var TARGET = '.section-deep-dive-ai .cvz-cards';
  var PROVIDERS_MAIN = [
    { id: 'chatgpt', name: 'ChatGPT' },
    { id: 'google', name: 'Google' },
    { id: 'gemini', name: 'Gemini' },
    { id: 'copilot', name: 'Copilot' },
    { id: 'perplexity', name: 'Perplexity' },
    { id: 'claude', name: 'Claude' },
  ];
  var PROVIDERS_MORE = [
    { id: 'mistral', name: 'Mistral' },
    { id: 'meta', name: 'Meta AI' },
    { id: 'duckduckgo', name: 'DuckDuckGo' },
  ];
  var STATE_TEXT = { erlaubt: 'erlaubt', gesperrt: 'gesperrt', nicht_pruefbar: 'nicht prüfbar' };

  var CSS =
    '.cvz-crawler-group{margin:12px 0 0}' +
    '.cvz-crawler-group-title{font-size:12px;letter-spacing:.05em;text-transform:uppercase;color:#B7CAC6;margin:0 0 6px}' +
    '.cvz-crawler-list{list-style:none;padding:0;margin:0;display:grid;grid-template-columns:repeat(auto-fill,minmax(140px,1fr));gap:6px 16px}' +
    '.cvz-crawler-list li{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0;min-width:0;' +
    'padding:6px 0;border-bottom:1px solid rgba(255,255,255,.07)}' +
    '.cvz-crawler-name{color:#EDF3F1;overflow-wrap:anywhere}' +
    '.cvz-crawler-state{display:inline-flex;align-items:center;gap:6px;font-size:13px;white-space:nowrap}' +
    '.cvz-crawler-state::before{content:"";width:6px;height:6px;border-radius:0;background:currentColor}' +
    '.cvz-crawler-erlaubt{color:#A9C9C4}' +
    '.cvz-crawler-gesperrt{color:#F47C88}' +
    '.cvz-crawler-nicht_pruefbar{color:#B7CAC6}' +
    '.cvz-crawler-note{margin:10px 0 0;color:#B9CDC9}' +
    '.cvz-crawler-note strong{color:#EDF3F1}' +
    '.cvz-crawler-cap{margin:0 0 4px;padding:8px 12px;border-left:3px solid #E8CB6A;background:rgba(232,203,106,.06);color:#EDF3F1}' +
    '.cvz-crawler-source{margin:10px 0 0;font-size:12px;color:#B7CAC6;overflow-wrap:anywhere}';

  // ── Hilfen ─────────────────────────────────────────────────────────────────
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

  function injectCss() {
    if (document.getElementById('cvz-crawler-css')) return;
    var style = el('style');
    style.id = 'cvz-crawler-css';
    style.textContent = CSS;
    document.head.appendChild(style);
  }

  function stateOf(data, id) {
    var s = data.providers && data.providers[id];
    return STATE_TEXT[s] ? s : 'nicht_pruefbar';
  }

  function group(title, providers, data) {
    var wrap = el('div', 'cvz-crawler-group');
    wrap.appendChild(el('p', 'cvz-crawler-group-title', title));
    var list = el('ul', 'cvz-crawler-list');
    list.setAttribute('aria-label', title);
    providers.forEach(function (p) {
      var state = stateOf(data, p.id);
      var li = el('li');
      li.appendChild(el('span', 'cvz-crawler-name', p.name));
      li.appendChild(el('span', 'cvz-crawler-state cvz-crawler-' + state, STATE_TEXT[state]));
      list.appendChild(li);
    });
    wrap.appendChild(list);
    return wrap;
  }

  function note(label, text) {
    var p = el('p', 'cvz-crawler-note');
    p.appendChild(el('strong', null, label + ': '));
    p.appendChild(document.createTextNode(text));
    return p;
  }

  // ── Aufbau der Karte ───────────────────────────────────────────────────────
  function buildCard(data) {
    var card = el('div', 'cvz-card cvz-card-summary cvz-crawler');
    var label = el('div', 'cvz-card-label');
    label.appendChild(el('div', 'cvz-card-label-dot'));
    label.appendChild(document.createTextNode('KI-Crawler-Zugriff'));
    card.appendChild(label);
    var body = el('div', 'cvz-card-body');

    if (data.cap_applied != null) {
      var blocked = PROVIDERS_MAIN.filter(function (p) { return stateOf(data, p.id) === 'gesperrt'; }).map(function (p) { return p.name; });
      var one = blocked.length === 1;
      body.appendChild(
        el(
          'p',
          'cvz-crawler-cap',
          'Score begrenzt auf ' + de(data.cap_applied) + ', weil laut robots.txt ' + joinDe(blocked) +
            ' diese Landingpage nicht abrufen ' + (one ? 'darf' : 'dürfen') + '.' +
            (data.score_before_cap != null ? ' Die inhaltliche Bewertung lag bei ' + de(data.score_before_cap) + '.' : ''),
        ),
      );
    }

    if (data.status === 'nicht_pruefbar') {
      body.appendChild(el('p', null, 'Der Zugriff war technisch nicht prüfbar. Bitte prüfe die robots.txt manuell.'));
    }

    body.appendChild(group('Wichtige Anbieter', PROVIDERS_MAIN, data));
    body.appendChild(group('Weitere Anbieter', PROVIDERS_MORE, data));

    var training = Array.isArray(data.training_blocked) ? data.training_blocked : [];
    if (training.length) {
      body.appendChild(
        note('KI-Training', joinDe(training) + ' gesperrt. Das betrifft nur das Training von KI-Modellen, nicht die Nennung in KI-Antworten.'),
      );
    }
    if (data.noindex === true) {
      body.appendChild(note('noindex', 'Die Seite steht auf noindex. Bei reinen Paid-Landingpages ist das oft gewollt.'));
    }
    if (data.robots_url) {
      body.appendChild(el('p', 'cvz-crawler-source', 'Geprüfte robots.txt: ' + data.robots_url));
    }

    card.appendChild(body);
    return card;
  }

  function render() {
    var report = window.CVZ_REPORT;
    var data = report && report.analysis && report.analysis.ai_crawler_access;
    if (!data || typeof data !== 'object') return;
    var target = document.querySelector(TARGET);
    if (!target || target.querySelector('.cvz-crawler')) return;
    injectCss();
    target.insertBefore(buildCard(data), target.firstChild);
  }

  document.addEventListener('cvz:report-ready', render);
  // Falls das Ereignis schon vor dem Laden dieses Scripts kam
  if (window.CVZ_REPORT) render();
})();
