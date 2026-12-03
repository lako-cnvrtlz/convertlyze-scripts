(function () {
  'use strict';
  if (window.CVZ_CS_OVERVIEW) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Der Abschnitt "Content-Plan & Flow" als Übersicht (SPEC-022 Scheibe 6): Zwei Ansichten, Conversion-Pfad (erste Ansicht auf jeder Breite) und
  // Content-Diagramm. Der Pfad ersetzt die frühere Seitenliste: je Kaufphase ein Pfeil, daneben die Karten aller Seiten der Phase. Knoten tragen kleine Marker (Zuerst oder Später, Kernlücke, Kannibalisierung, Link fehlt, Zielgruppe). Über dem Diagramm stehen der Filter
  // "Nur Seiten mit Lücke, Kannibalisierung oder ohne interne Verlinkung", ein Rollenfilter (Seiten anderer Rollen werden abgeblendet) und eine Legende, die nur die
  // vorkommenden Marker erklärt. Bei Kannibalisierung zeigt der Marker, was mit der Seite passiert (soll für die Anfrage ranken, abgrenzen, zusammenlegen), damit eine
  // empfohlene Seite nicht widersprüchlich wirkt. Unter dem Diagramm stehen Legende und Conversion-Pfad (je Kaufphase ein Pfeil links, die Seiten rechts, dann die Zielaktion); der Pfad ist
  // im Diagramm hervorgehoben. Ein Klick auf einen Knoten zeigt dieselbe Seitenkarte wie die Liste (renderPageCard des Hauptskripts) im Panel unter dem Diagramm,
  // ein Klick auf eine Seite im Pfad klappt sie direkt dort auf.
  // Die Phasenfarben kommen aus dem Hauptskript (ctx.phaseColors), damit Pfad und Diagramm gleich aussehen.
  // Das Hauptskript ruft window.CVZ_CS_OVERVIEW.build(ctx) am Anfang von buildContentPlanChildren auf und übergibt seine Bauteile. Gibt build null zurück (oder fehlt
  // dieses Skript), baut das Hauptskript die bisherige Ansicht. Das Skript rechnet nichts nach: Lücken, Zuordnungen und Matrix kommen fertig vom Server.
  // Texte gehen nur als Textknoten in die Seite, nie als HTML.
  var STYLE_ID = 'cvz-cs-overview-styles';
  var MOBILE_QUERY = '(max-width: 819px)';
  var SVGNS = 'http://www.w3.org/2000/svg';
  var PHASES = ['exploration', 'evaluation', 'comparison', 'decision'];
  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung' };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var line = 'var(--cvz-border, rgba(148,163,184,.25))';
    var css = [
      '.cvz-ov-bar{display:flex;flex-wrap:wrap;align-items:center;gap:8px 12px;margin:0 0 12px;}',
      // Knöpfe und Auswahl wie die Knöpfe des Diagramms (dunkle Fläche, Rahmen), gedrückt in Teal
      '.cvz-ov-bar button{min-height:44px;padding:8px 14px;cursor:pointer;box-sizing:border-box;background:var(--cvz-surface);color:var(--cvz-text);border:1px solid var(--cvz-border-strong);font:inherit;font-size:14px;}',
      '.cvz-ov-bar button:hover{background:var(--cvz-surface-hover);}',
      '.cvz-ov-bar button[aria-pressed="true"]{border-color:var(--cvz-teal);color:var(--cvz-teal);font-weight:700;}',
      '.cvz-ov-bar select{min-height:44px;padding:8px 10px;max-width:100%;box-sizing:border-box;background:var(--cvz-surface);color:var(--cvz-text);border:1px solid var(--cvz-border-strong);font:inherit;font-size:14px;}',
      '.cvz-ov-legend{margin:16px 0 0;padding:0;display:grid;grid-template-columns:max-content 1fr;gap:4px 12px;font-size:13px;line-height:1.5;}',
      '.cvz-ov-legend dt{margin:0;font-weight:700;color:var(--cvz-text);white-space:nowrap;}',
      '.cvz-ov-legend dt.is-gap{color:var(--cvz-amber);}',
      '.cvz-ov-legend dd{margin:0;color:var(--cvz-muted);}',
      // Conversion-Pfad: je Kaufphase eine Zeile, links ein Pfeil nach unten in der Phasenfarbe (--cvz-ov-ph) mit Phase und Zahl der Seiten, rechts die Seiten.
      // Die Pfeile greifen ineinander und zeigen die Richtung bis zur Zielaktion.
      '.cvz-ov-path{margin:12px 0 16px;}',

      '.cvz-ov-path-track{display:flex;flex-direction:column;}',
      '.cvz-ov-path-col{display:grid;grid-template-columns:170px 1fr;gap:6px 16px;align-items:stretch;}',
      '.cvz-ov-path-col+.cvz-ov-path-col{margin-top:-8px;}',
      '.cvz-ov-path-col[data-phase="ziel"]{--cvz-ov-ph:var(--cvz-teal);}',
      '.cvz-ov-path-seg{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px;min-height:72px;padding:22px 12px;text-align:center;line-height:1.2;color:var(--cvz-bg);background:var(--cvz-ov-ph, var(--cvz-muted));clip-path:polygon(0 0,50% 14px,100% 0,100% calc(100% - 14px),50% 100%,0 calc(100% - 14px));}',
      '.cvz-ov-path-col:first-child .cvz-ov-path-seg{clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),50% 100%,0 calc(100% - 14px));padding-top:12px;}',
      '.cvz-ov-path-col:last-child .cvz-ov-path-seg{clip-path:polygon(0 0,50% 14px,100% 0,100% 100%,0 100%);padding-bottom:12px;}',
      '.cvz-ov-path-seg-name{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;}',
      '.cvz-ov-path-seg-count{font-size:12px;opacity:.85;}',
      '.cvz-ov-path-steps{display:flex;flex-direction:column;justify-content:center;gap:8px;padding:16px 0;min-width:0;}',
      '.cvz-ov-path-steps>details{margin:0;}',
      // Status im farbigen Pfeil: Dunkelblau wie Name und Anzahl, die Statusfarben wären auf den Phasenfarben kaum lesbar
      '.cvz-ov-path-seg .cvz-cs-phase-status{margin:6px 0 0;color:var(--cvz-bg);background:transparent;border-color:var(--cvz-bg);}',
      '.cvz-ov-goal{border:1px solid var(--cvz-teal);background:var(--cvz-bg);}',
      // Was eine Phase zusätzlich braucht (SPEC-024): Lücke mit Lead-Magneten, weitere Ideen eingeklappt, Aufgaben
      '.cvz-ov-extra{display:flex;flex-direction:column;gap:8px;min-width:0;}',
      '.cvz-ov-sub{margin:4px 0 0;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cvz-muted);}',
      '.cvz-ov-todo{margin:0;padding-left:18px;color:var(--cvz-text);}',
      '.cvz-ov-todo li{margin:4px 0;overflow-wrap:break-word;}',
      '.cvz-ov-more>summary{min-height:44px;display:flex;align-items:center;cursor:pointer;color:var(--cvz-text);font-weight:600;}',
      '.cvz-ov-orphan{color:var(--cvz-amber);border-color:var(--cvz-amber);}',
      '.cvz-ov-need-checked{color:var(--cvz-muted);}',
      '.cvz-ov-goal>summary{padding:12px 14px;font-weight:700;color:var(--cvz-heading);cursor:pointer;}',
      '.cvz-ov-goal>.cvz-cs-conversion-card{margin:0;border:0;}',
      // Kannibalisierung als Grafik: links die Seiten, die abgeben, Pfeil mit Aktion, rechts die Seite, die für die Anfrage ranken soll
      '.cvz-ov-cann{margin:0 0 16px;padding:16px;border:1px solid var(--cvz-amber);background:var(--cvz-surface);}',
      '.cvz-ov-cann-title{margin:0 0 4px;font-weight:700;color:var(--cvz-heading);}',
      '.cvz-ov-cann-item{margin:14px 0 0;}',
      '.cvz-ov-cann-q{margin:0 0 8px;font-size:13px;color:var(--cvz-muted);}',
      '.cvz-ov-cann-q strong{color:var(--cvz-text);}',
      '.cvz-ov-cann-grid{display:grid;grid-template-columns:minmax(0,1fr) 92px minmax(0,1fr);gap:8px 0;align-items:center;}',
      '.cvz-ov-cann-from{display:contents;}',
      '.cvz-ov-cann-from>button,.cvz-ov-cann-keeper>button{width:100%;text-align:left;padding:10px 12px;background:var(--cvz-bg);color:var(--cvz-text);border:1px solid var(--cvz-border-strong);font:inherit;font-size:13px;line-height:1.4;cursor:pointer;overflow-wrap:break-word;}',
      '.cvz-ov-cann-from>button[disabled],.cvz-ov-cann-keeper>button[disabled]{cursor:default;}',
      '.cvz-ov-cann-url{display:block;font-size:12px;color:var(--cvz-muted);}',
      '.cvz-ov-cann-arrow{display:flex;flex-direction:column;align-items:center;font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--cvz-amber);}',
      '.cvz-ov-cann-arrow::after{content:"";display:block;width:56px;height:10px;margin-top:3px;background:var(--cvz-amber);clip-path:polygon(0 40%,80% 40%,80% 0,100% 50%,80% 100%,80% 60%,0 60%);}',
      '.cvz-ov-cann-keeper{grid-column:3;align-self:stretch;display:flex;}',
      '.cvz-ov-cann-keeper>button{border-color:var(--cvz-teal);}',
      '.cvz-ov-cann-keeper-label{display:block;margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cvz-teal);}',
      // Leere Phase: Verweise auf die Seiten, die sie abdecken, Hinweis und Kernfelder mit Stand (SPEC-023)
      '.cvz-ov-ref{display:flex;flex-direction:column;align-items:flex-start;gap:2px;width:100%;padding:10px 12px;text-align:left;background:var(--cvz-bg);color:var(--cvz-text);border:1px dashed var(--cvz-ov-ph, var(--cvz-border-strong));font:inherit;font-size:14px;line-height:1.4;cursor:pointer;}',
      '.cvz-ov-ref:hover,.cvz-ov-ref:focus-visible{background:var(--cvz-surface-hover);}',
      '.cvz-ov-ref-label{font-size:11px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cvz-ov-ph, var(--cvz-muted));}',
      '.cvz-ov-note{margin:0;font-size:13px;color:var(--cvz-muted);}',
      '.cvz-ov-empty{margin:0;padding:10px 12px;border:1px dashed var(--cvz-amber);color:var(--cvz-amber);font-size:14px;}',
      '.cvz-ov-need{padding:12px 14px;border:1px solid var(--cvz-border);background:var(--cvz-surface);font-size:13px;line-height:1.5;}',
      '.cvz-ov-need-title{margin:0 0 6px;font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--cvz-muted);}',
      '.cvz-ov-need ul{margin:0;padding:0 0 0 18px;}',
      '.cvz-ov-need-gap{color:var(--cvz-amber);font-weight:700;}',
      '.cvz-ov-need-link{color:var(--cvz-teal);}',
      // Lücke einer Phase steht in der Zeile ihrer Phase
      '.cvz-ov-path-steps .cvz-cs-build-gap{margin:0;padding:12px 14px;border:1px dashed var(--cvz-amber);background:var(--cvz-surface);}',
      '.cvz-ov-cann-act-m{display:none;}',
      // Smartphone: Seiten untereinander, die Aktion steht an der Seite, ein Pfeil nach unten zur Seite, die ranken soll
      '@media (max-width: 819px){.cvz-ov-cann-grid{grid-template-columns:1fr;}.cvz-ov-cann-arrow{display:none;}.cvz-ov-cann-act-m{display:inline;}.cvz-ov-cann-keeper{grid-column:auto;grid-row:auto !important;flex-direction:column;align-items:center;}.cvz-ov-cann-keeper::before{content:"";display:block;width:10px;height:22px;margin:0 0 8px;background:var(--cvz-teal);clip-path:polygon(40% 0,60% 0,60% 70%,100% 70%,50% 100%,0 70%,40% 70%);}}',
      '@media (max-width: 819px){.cvz-ov-legend{grid-template-columns:1fr;}.cvz-ov-legend dd{margin:0 0 6px;}.cvz-ov-path-col{grid-template-columns:1fr;}.cvz-ov-path-col+.cvz-ov-path-col{margin-top:4px;}.cvz-ov-path-seg{min-height:0;}.cvz-ov-path-steps{padding:0 0 8px;}}',
      '.cvz-ov-role-note{margin:0 0 12px;overflow-wrap:anywhere;}',
      '.cvz-ov-panel{margin:12px 0 0;}',
      '.cvz-ov-panel-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px;}',
      '.cvz-ov-panel-head button{min-height:44px;padding:8px 14px;cursor:pointer;background:var(--cvz-surface);color:var(--cvz-text);border:1px solid var(--cvz-border-strong);font:inherit;font-size:14px;}',
      '.cvz-ov-panel-head button:hover{background:var(--cvz-surface-hover);}',
      '.cvz-ov-questions{margin:12px 0 0;padding:10px 14px;border:1px solid ' + line + ';overflow-wrap:anywhere;}',
      '.cvz-ov-questions ul{margin:6px 0 0;padding:0 0 0 18px;}',
      '.cvz-ov-free-questions{margin:16px 0;}',
      '.cvz-ov-mark{font-size:11px;font-weight:700;fill:currentColor;pointer-events:none;}',
      '.cvz-ov-mark.is-gap{fill:rgb(245,158,11);}',
      '.cvz-ov-dim{opacity:.25;}',
      '.cvz-ov-path-node .cvz-flow-node-box{stroke:rgb(79,209,197) !important;stroke-width:3;}',
      '.cvz-ov-diagram[hidden]{display:none;}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function isMobile() {
    try { if (typeof window.matchMedia === 'function') return !!window.matchMedia(MOBILE_QUERY).matches; } catch (e) { /* weiter mit der Breite */ }
    return (window.innerWidth || 1200) < 820;
  }

  function num(v) { return typeof v === 'number' && isFinite(v); }
  function refOf(id) { return id === 'conv' ? -1 : (/^p\d+$/.test(id) ? Number(id.slice(1)) : null); }

  // Fertige Angaben des Servers je Seite (nur lesen, nichts nachrechnen).
  function facts(result) {
    var f = { gap: {}, cann: {}, orphan: {}, step: {}, roles: {} };
    var core = result && result.required_content_core;
    (core && Array.isArray(core.gaps) ? core.gaps : []).forEach(function (g) { if (g && num(g.page_ref) && g.page_ref >= 0) f.gap[g.page_ref] = true; });
    var items = result && result.cannibalization && Array.isArray(result.cannibalization.items) ? result.cannibalization.items : [];
    items.forEach(function (it) { (Array.isArray(it && it.pages) ? it.pages : []).forEach(function (p) { if (p && num(p.ref) && p.ref >= 0) f.cann[p.ref] = CANN_MARKS[p.action] ? p.action : true; }); });
    var lp = result && result.link_plan;
    (lp && Array.isArray(lp.orphans) ? lp.orphans : []).forEach(function (i) { if (num(i)) f.orphan[i] = true; });
    var ro = result && result.rollout;
    (ro && Array.isArray(ro.pages) ? ro.pages : []).forEach(function (p) { if (p && num(p.ref) && (p.step === 'zuerst' || p.step === 'spaeter')) f.step[p.ref] = p.step; });
    (Array.isArray(result && result.supporting_pages) ? result.supporting_pages : []).forEach(function (p, i) { f.roles[i] = p && Array.isArray(p.audience_roles) ? p.audience_roles : []; });
    return f;
  }
  function hasIssue(f, ref) { return !!(f.gap[ref] || f.cann[ref] || f.orphan[ref]); }

  // Kannibalisierung: Der Marker nennt die Aktion des Servers. "Soll ranken" ist keine Warnung (Marker kurz, die Legende sagt "soll für die Anfrage ranken"), die anderen schon. Ohne Aktion (ältere Berichte) "Kannibalisierung".
  var CANN_MARKS = {
    hauptseite: { t: 'Soll ranken', gap: false }, ausbauen: { t: 'Wird ausgebaut', gap: false },
    abgrenzen: { t: 'Abgrenzen', gap: true }, zusammenlegen: { t: 'Zusammenlegen', gap: true },
  };
  var LEGEND = {
    'Zuerst': 'Empfohlene Reihenfolge: Mit diesen Seiten anfangen. „Später“ kommt danach.',
    'Später': 'Empfohlene Reihenfolge: Nach den Seiten mit „Zuerst“ umsetzen.',
    'Kernlücke': 'Ein Inhalt, den Käufer in dieser Kaufphase erwarten, fehlt im Plan oder auf der Seite. Was genau, steht in der Karte.',
    'Link fehlt': 'Keine andere Seite im Plan verlinkt auf diese Seite. Ohne eingehenden Link finden Leser und Suchmaschinen sie schwer.',
    'Soll ranken': 'Mehrere eigene Seiten erscheinen in Google für dieselbe Suchanfrage. Diese Seite soll dafür ranken, die anderen verlinken auf sie.',
    'Wird ausgebaut': 'Mehrere eigene Seiten erscheinen in Google für dieselbe Suchanfrage. Diese URL wird dafür ausgebaut und soll dann für die Anfrage ranken.',
    'Abgrenzen': 'Konkurriert mit einer anderen eigenen Seite um dieselbe Suchanfrage. Die Seite bleibt, behandelt das Thema nur kurz und verlinkt auf die Seite, die für die Anfrage ranken soll.',
    'Zusammenlegen': 'Beantwortet dieselbe Frage wie die Seite, die für die Anfrage ranken soll. Inhalte dorthin übernehmen, dann per 301 weiterleiten.',
    'Kannibalisierung': 'Mehrere eigene Seiten erscheinen in Google für dieselbe Suchanfrage und nehmen sich gegenseitig die Wirkung. Was zu tun ist, steht in der Karte.',
  };
  function marksFor(f, ref) {
    var out = [];
    if (f.step[ref]) out.push({ t: f.step[ref] === 'zuerst' ? 'Zuerst' : 'Später', gap: false });
    if (f.gap[ref]) out.push({ t: 'Kernlücke', gap: true });
    if (f.cann[ref]) out.push(CANN_MARKS[f.cann[ref]] || { t: 'Kannibalisierung', gap: true });
    if (f.orphan[ref]) out.push({ t: 'Link fehlt', gap: true });
    var n = (f.roles[ref] || []).length;
    if (n > 0) out.push({ t: (n === 1 ? 'Zielgruppe: ' : 'Zielgruppen: ') + n, gap: false });
    return out;
  }

  // Seiten mit Zwischenziel in der Reihenfolge der Kaufphasen, dann die Zielaktion.
  function pathSteps(result) {
    var pages = Array.isArray(result.supporting_pages) ? result.supporting_pages : [];
    var steps = [];
    pages.forEach(function (p, i) {
      if (p && p.zwischenziel && p.zwischenziel.aktion) steps.push({ ref: i, phase: p.messy_middle_phase, topic: String(p.topic || ''), at: PHASES.indexOf(p.messy_middle_phase) });
    });
    steps.sort(function (a, b) { return (a.at < 0 ? 9 : a.at) - (b.at < 0 ? 9 : b.at) || a.ref - b.ref; });
    return steps;
  }

  function build(ctx) {
    if (!ctx || typeof ctx.el !== 'function' || !ctx.result || typeof ctx.renderFlow !== 'function' || typeof ctx.buildList !== 'function' || typeof ctx.flowStoreCreate !== 'function' || typeof ctx.renderPageCard !== 'function' || !ctx.state) return null;
    var el = ctx.el, result = ctx.result, sessionId = ctx.sessionId;
    var pages = Array.isArray(result.supporting_pages) ? result.supporting_pages : [];
    var f = facts(result);
    injectStyles();
    ctx.state.flowStore = ctx.flowStoreCreate(sessionId, result, ctx.session);

    // Fragen je Seite: Zuordnung kommt vom Server (row.pages).
    var qrows = result.question_coverage && Array.isArray(result.question_coverage.rows) ? result.question_coverage.rows : [];
    function questionsFor(ref) {
      var rows = qrows.filter(function (r) { return Array.isArray(r.pages) && r.pages.indexOf(ref) !== -1; });
      if (rows.length === 0) return null;
      return el('div', { class: 'cvz-ov-questions' }, [el('p', {}, [el('strong', {}, ['Fragen zu dieser Seite'])]), el('ul', {}, rows.map(function (r) { return el('li', {}, [String(r.prompt || '')]); }))]);
    }
    function addQuestions(card, ref) {
      var q = questionsFor(ref);
      if (!q) return;
      (card.querySelector('.cvz-cs-page-acc-body') || card).appendChild(q);
    }

    // Pfadansicht (ersetzt die Seitenliste, Lako 03.12.2026): Die Karten baut weiter das Hauptskript (buildList). Dieses Skript hängt sie in die Zeilen
    // des Conversion-Pfads um, so bleiben alle Funktionen der Karte erhalten und openPageCard des Hauptskripts findet sie. Alle Karten eingeklappt,
    // Fragen in der Karte der Seite.
    var listHolder = el('div', {}, ctx.buildList(sessionId, result));
    Array.prototype.forEach.call(listHolder.querySelectorAll('details.cvz-cs-page-acc'), function (card) {
      card.removeAttribute('open');
      var ref = Number(card.getAttribute('data-ref'));
      if (num(ref) && card.getAttribute('data-ref') !== null && ref >= 0) addQuestions(card, ref);
      if (num(ref) && ref >= 0 && f.orphan[ref]) {
        var sum = card.querySelector('summary');
        var spot = sum ? (sum.querySelector('.cvz-cs-page-card-badges') || sum) : null;
        if (spot) spot.appendChild(el('span', { class: 'cvz-cs-badge cvz-ov-orphan', title: 'Kein Link zeigt auf diese Seite' }, ['Link fehlt']));
      }
    });
    if (typeof ctx.paintPhaseStatus === 'function') ctx.paintPhaseStatus(result.funnel_check, listHolder);
    var pathView = el('div', { class: 'cvz-cs-plan-view cvz-ov-pathview' });

    var diagramView = el('div', { class: 'cvz-cs-plan-view cvz-ov-diagram' });
    var btnList = el('button', { type: 'button', class: 'cvz-cs-plan-tab' }, ['Conversion-Pfad']);
    var btnDiagram = el('button', { type: 'button', class: 'cvz-cs-plan-tab' }, ['Content-Diagramm']);
    var current = 'list'; // der Pfad ist überall die erste Ansicht (Lako 03.12.2026)
    var built = false, flowRoot = null, panel = null, roleNote = null, roleBar = null;
    var filterOn = false, roleSel = '';

    function jump(ref) { show('list'); ctx.openPageCard(ref); }

    function eachNode(fn) {
      if (!flowRoot) return;
      Array.prototype.forEach.call(flowRoot.querySelectorAll('g[data-node-id]'), function (g) {
        var ref = refOf(g.getAttribute('data-node-id'));
        if (ref !== null) fn(g, ref);
      });
    }

    // Marker und Zustände (Filter, Rolle, Kette) auf alle Knoten legen. Das Hauptskript zeichnet bei jeder Änderung neu, deshalb läuft das nach jeder Zeichnung.
    var chain = pathSteps(result);
    var chainRefs = {};
    chain.forEach(function (s) { chainRefs[s.ref] = true; });
    function applyState() {
      eachNode(function (g, ref) {
        if (ref >= 0 && !g.querySelector('.cvz-ov-marks')) {
          var h = Number((g.querySelector('rect') || { getAttribute: function () { return 72; } }).getAttribute('height')) || 72;
          var holder = document.createElementNS(SVGNS, 'g');
          holder.setAttribute('class', 'cvz-ov-marks');
          var x = 0;
          marksFor(f, ref).forEach(function (m) {
            var t = document.createElementNS(SVGNS, 'text');
            t.setAttribute('class', 'cvz-ov-mark' + (m.gap ? ' is-gap' : ''));
            t.setAttribute('x', String(x)); t.setAttribute('y', '-6');
            t.appendChild(document.createTextNode(m.t));
            holder.appendChild(t);
            x += m.t.length * 6.6 + 10;
          });
          if (h) g.appendChild(holder);
        }
        g.classList.toggle('cvz-ov-path-node', !!(chainRefs[ref] || (ref === -1 && chain.length > 0)));
        g.style.display = filterOn && ref >= 0 && !hasIssue(f, ref) ? 'none' : '';
        g.classList.toggle('cvz-ov-dim', !!roleSel && ref >= 0 && (f.roles[ref] || []).indexOf(roleSel) === -1);
      });
    }

    function openCard(ref) {
      if (!panel) return;
      while (panel.firstChild) panel.removeChild(panel.firstChild);
      var page = pages[ref];
      if (!page) return;
      var card = ctx.renderPageCard(sessionId, page, ref);
      card.setAttribute('open', '');
      addQuestions(card, ref);
      var close = el('button', { type: 'button' }, ['Karte schließen']);
      close.addEventListener('click', function () { while (panel.firstChild) panel.removeChild(panel.firstChild); });
      panel.appendChild(el('div', { class: 'cvz-ov-panel-head' }, [close]));
      panel.appendChild(card);
      if (typeof panel.scrollIntoView === 'function') panel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }

    function paintRoleNote() {
      if (roleNote && roleNote.parentNode) roleNote.parentNode.removeChild(roleNote);
      roleNote = null;
      if (!roleSel || !roleBar) return;
      var rows = result.audience_matrix && Array.isArray(result.audience_matrix.rows) ? result.audience_matrix.rows : [];
      var row = rows.filter(function (r) { return r && r.rolle === roleSel; })[0];
      var gaps = ((row && Array.isArray(row.cells)) ? row.cells : []).filter(function (c) { return c && c.state === 'luecke'; }).map(function (c) { return PHASE_LABELS[c.phase] || String(c.phase || ''); });
      roleNote = el('p', { class: 'cvz-ov-role-note cvz-cs-hint' }, [gaps.length > 0
        ? 'Prüfen für ' + roleSel + ': ' + gaps.join(', ') + ' (keine Seite und keine Frage deckt die Rolle dort ab).'
        : roleSel + ': Jede relevante Phase ist durch eine Seite oder Frage abgedeckt.']);
      roleBar.parentNode.insertBefore(roleNote, roleBar.nextSibling);
    }

    // Legende: erklärt nur die Marker, die in diesem Bericht vorkommen, in der Reihenfolge von LEGEND.
    function buildLegend() {
      var seen = {};
      pages.forEach(function (_, ref) { marksFor(f, ref).forEach(function (m) { if (LEGEND[m.t]) seen[m.t] = m.gap; }); });
      var keys = Object.keys(LEGEND).filter(function (k) { return Object.prototype.hasOwnProperty.call(seen, k); });
      if (keys.length === 0) return null;
      var dl = el('dl', { class: 'cvz-ov-legend', 'aria-label': 'Was die Marker bedeuten' });
      keys.forEach(function (k) { dl.appendChild(el('dt', { class: seen[k] ? 'is-gap' : '' }, [k])); dl.appendChild(el('dd', {}, [LEGEND[k]])); });
      return dl;
    }

    // Conversion-Pfad: je Kaufphase eine Zeile mit Pfeil in der Farbe des Diagramms und den Karten aller Seiten dieser Phase (auch ohne Zwischenziel,
    // damit keine Seite verloren geht), zuletzt die Zielaktion mit der Karte der Conversion-Seite.
    function buildPath() {
      var colors = ctx.phaseColors || {};
      var track = el('div', { class: 'cvz-ov-path-track' });
      pathRows = {};
      function cardOf(ref) { return listHolder.querySelector('details.cvz-cs-page-acc[data-ref="' + ref + '"]'); }
      function statusOf(phase) { return listHolder.querySelector('.cvz-cs-phase-status[data-phase="' + phase + '"]'); }
      function addRow(phase, label, count, items, cardCount) {
        var seg = el('div', { class: 'cvz-ov-path-seg' }, [
          el('span', { class: 'cvz-ov-path-seg-name' }, [label]),
          el('span', { class: 'cvz-ov-path-seg-count' }, [count]),
        ]);
        var badge = statusOf(phase); // Status der Phase aus dem Funnel-Befund, falls das Hauptskript ihn gesetzt hat
        if (badge && badge.style.display !== 'none' && badge.textContent) seg.appendChild(badge);
        var list = el('div', { class: 'cvz-ov-path-steps' }, items);
        list.setAttribute('data-cards', String(cardCount || 0));
        pathRows[phase] = list;
        var row = el('div', { class: 'cvz-ov-path-col', 'data-phase': phase }, [seg, list]);
        if (colors[phase]) row.style.setProperty('--cvz-ov-ph', colors[phase]);
        track.appendChild(row);
      }
      // Alle vier Phasen stehen im Pfad (SPEC-023). Eine Phase ohne eigene Seite zeigt, wer sie abdeckt (phase_coverage vom Server),
      // Vergleich und Entscheidung zeigen dazu ihre Kernfelder mit Stand.
      // Ein Fehler in einer Zeile darf die Strategie nicht blockieren: Die Karten bleiben, die Zeile sagt, dass etwas fehlt.
      PHASES.forEach(function (ph) {
        var cards = [];
        pages.forEach(function (p, i) { var c = p && p.messy_middle_phase === ph ? cardOf(i) : null; if (c) cards.push(c); });
        var items;
        try {
          items = cards.length > 0 ? cards : emptyPhase(ph);
          var need = needList(ph);
          if (need) items = items.concat([need]);
        } catch (e) {
          items = cards.concat([el('p', { class: 'cvz-ov-empty' }, ['Diese Phase konnte nicht angezeigt werden.'])]);
        }
        addRow(ph, PHASE_LABELS[ph], countText(cards.length, 0), items, cards.length);
      });
      var others = [];
      pages.forEach(function (p, i) { var c = p && PHASES.indexOf(p.messy_middle_phase) === -1 ? cardOf(i) : null; if (c) others.push(c); });
      if (others.length > 0) addRow('ohne', 'Weitere Seiten', others.length === 1 ? '1 Seite' : others.length + ' Seiten', others);
      // Zielaktion: Die Karte der Conversion-Seite ist im Hauptskript immer offen. Hier steckt sie in einer aufklappbaren Zeile wie die übrigen Seiten.
      var conv = listHolder.querySelector('.cvz-cs-conversion-card');
      var goal = el('details', { class: 'cvz-ov-goal' }, [el('summary', {}, [String((result.conversion_page && result.conversion_page.topic) || 'Conversion-Seite')])].concat(conv ? [conv] : []));
      // openPageCard(-1) des Hauptskripts markiert die Karte kurz (cvz-cs-flash). Dann klappt die Zeile auf, damit die Karte sichtbar ist.
      if (conv && typeof MutationObserver === 'function') {
        new MutationObserver(function () {
          if (conv.classList.contains('cvz-cs-flash') && !goal.open) { goal.open = true; if (typeof conv.scrollIntoView === 'function') conv.scrollIntoView({ behavior: 'smooth', block: 'start' }); }
        }).observe(conv, { attributes: true, attributeFilter: ['class'] });
      }
      addRow('ziel', 'Zielaktion', 'Ziel', [goal]);
      return el('div', { class: 'cvz-ov-path', role: 'group', 'aria-label': 'Conversion-Pfad' }, [track]);
    }

    var pathRows = {};
    // Seitenzahl je Phase wie im Ziel der Strategie: Seiten aus dem Plan plus eigene Seiten aus dem Content-Flow mit dieser Phase.
    function countText(cards, own) {
      var n = cards + own;
      if (n === 0) return 'keine eigene Seite';
      return (n === 1 ? '1 Seite' : n + ' Seiten') + (own > 0 ? ' (davon ' + own + ' eigene)' : '');
    }
    function shortUrl(u) { return String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''); }
    var CANN_ARROW = { zusammenlegen: '301', abgrenzen: 'verlinkt', hauptseite: '', ausbauen: '' };

    // Kannibalisierung als Grafik (Lako 03.12.2026): je umkämpfter Suchanfrage links die Seiten, die abgeben, ein Pfeil mit der Aktion
    // ("301" beim Zusammenlegen, "verlinkt" beim Abgrenzen) und rechts die Seite, die für die Anfrage ranken soll. Seiten mit Karte springen per Klick zu ihr.
    function buildCannibal() {
      var items = result.cannibalization && Array.isArray(result.cannibalization.items) ? result.cannibalization.items : [];
      if (items.length === 0) return null;
      function pageBox(ref, url, extra) {
        var hasCard = num(ref) && (ref === -1 || pages[ref]);
        var name = ref === -1 ? String((result.conversion_page && result.conversion_page.topic) || 'Conversion-Seite') : (num(ref) && pages[ref] ? String(pages[ref].topic || '') : '');
        var kids = (extra || []).concat(name ? [el('span', {}, [name])] : []).concat(url ? [el('span', { class: 'cvz-ov-cann-url' }, [shortUrl(url)])] : []);
        var b = el('button', { type: 'button' }, kids);
        if (hasCard) b.addEventListener('click', function () { jump(ref); }); else b.setAttribute('disabled', '');
        return b;
      }
      var box = el('div', { class: 'cvz-ov-cann' }, [
        el('p', { class: 'cvz-ov-cann-title' }, ['Zuerst aufräumen: Seiten zusammenlegen oder abgrenzen (' + items.length + ')']),
        el('p', { class: 'cvz-cs-hint' }, ['Für diese Suchanfragen erscheinen mehrere eigene Seiten in Google und nehmen sich gegenseitig die Wirkung. Das kostet wenig und stärkt die Seite, die bleibt.']),
      ]);
      items.forEach(function (it) {
        var all = Array.isArray(it.pages) ? it.pages : [];
        var k = it.keeper || {};
        var givers = all.filter(function (p) { return p && p.action !== 'hauptseite' && p.action !== 'ausbauen'; });
        var keeperPage = all.filter(function (p) { return p && (p.action === 'hauptseite' || p.action === 'ausbauen'); })[0];
        var grid = el('div', { class: 'cvz-ov-cann-grid' });
        givers.forEach(function (p, i) {
          var arrowText = CANN_ARROW[p.action] || '';
          grid.appendChild(el('div', { class: 'cvz-ov-cann-from', style: 'grid-row:' + (i + 1) }, [
            pageBox(p.ref, p.url, [el('span', { class: 'cvz-ov-cann-keeper-label', style: 'color:var(--cvz-amber)' }, [p.action === 'zusammenlegen' ? 'Zusammenlegen' : 'Abgrenzen', arrowText ? el('span', { class: 'cvz-ov-cann-act-m' }, [' · ' + arrowText]) : null])]),
            el('span', { class: 'cvz-ov-cann-arrow' }, [arrowText]),
          ]));
        });
        var kRef = k.kind === 'neu' ? k.ref : (keeperPage ? keeperPage.ref : k.ref);
        var kUrl = k.kind === 'neu' ? (k.base_url || '') : (k.url || (keeperPage && keeperPage.url) || '');
        var kLabel = k.kind === 'neu' || (keeperPage && keeperPage.action === 'ausbauen') ? 'Wird für die Anfrage ausgebaut' : 'Soll für die Anfrage ranken';
        var keeper = el('div', { class: 'cvz-ov-cann-keeper', style: 'grid-row:1 / span ' + Math.max(1, givers.length) }, [pageBox(kRef, kUrl, [el('span', { class: 'cvz-ov-cann-keeper-label' }, [kLabel])])]);
        grid.appendChild(keeper);
        var q = Array.isArray(it.queries) ? it.queries : [];
        box.appendChild(el('div', { class: 'cvz-ov-cann-item' }, [
          el('p', { class: 'cvz-ov-cann-q' }, [el('strong', {}, ['„' + q.join('“, „') + '“']), ' · ' + all.length + ' eigene Seiten, zusammen ' + (it.impressions || 0) + ' Impressionen']),
          grid,
        ]));
      });
      return box;
    }

    // Bauliste des Hauptskripts verteilen (SPEC-024): Kannibalisierung steht als Grafik über dem Pfad, Lücke, Lead-Magneten und Aufgaben einer Phase
    // in deren Zeile, Seiten ohne eingehenden Link als Hinweis an der Karte. Übrig bleibt „Für alle Phasen“. Das Hauptskript baut die Liste nach
    // dem Speichern des Content-Flows neu. Eine Marke im neu gefüllten Bereich zeigt, ob schon verteilt wurde, damit eigene Änderungen nichts löschen.
    function drop(node) { if (node && node.parentNode) node.parentNode.removeChild(node); }
    function setCount(title, n) { var t = title && title.firstChild; if (t && t.nodeType === 3) t.nodeValue = t.nodeValue.replace(/\(\d+\)/, '(' + n + ')'); }
    // Übernehmen ins Diagramm (SPEC-024): Lead-Magneten als eigene Seite oder Checklistenpunkt, Aufgaben und fehlende Kernfelder als Checklistenpunkt.
    // Seitentyp je Format des Lead-Magneten. Formate ohne passenden Seitentyp (Mini-Kurs, Webinar) bleiben offen, der Knopf sagt das.
    var MAGNET_TYPE = { rechner: 'calculator_tool', check_ohne_anmeldung: 'calculator_tool', generator: 'calculator_tool', quiz: 'calculator_tool', vorlage: 'template_download', checkliste: 'template_download', beispielsammlung: 'template_download', datenstudie: 'template_download', benchmark_report: 'template_download' };
    function normT(t) { return String(t == null ? '' : t).toLowerCase().replace(/\s+/g, ' ').trim(); }
    function refByTopic(topic) {
      if (!topic) return null;
      if (normT(topic) === normT(convTopic)) return -1;
      for (var i = 0; i < pages.length; i++) if (pages[i] && normT(pages[i].topic) === normT(topic)) return i;
      return null;
    }
    function targetsFor(ph, prefer) {
      var inPh = [];
      pages.forEach(function (p, i) { if (p && p.messy_middle_phase === ph) inPh.push(i); });
      if (inPh.length === 0 && ph === 'comparison') pages.forEach(function (p, i) { if (p) inPh.push(i); });
      if (prefer != null && prefer !== -1 && inPh.indexOf(prefer) === -1) inPh.unshift(prefer);
      return inPh.map(function (i) { return { ref: i, label: topicOf(i) }; }).concat(result.conversion_page ? [{ ref: -1, label: 'Conversion-Seite: ' + convTopic }] : []);
    }
    function adoptBox(title, item, targets, defaultRef, page) {
      if (!CK || !CK.adopt || !store) return null;
      return CK.adopt({ el: el, store: store, title: title, item: item, targets: targets, defaultRef: defaultRef, page: page,
        addOwnPage: typeof ctx.addOwnPage === 'function' ? function (label, note, extra) { return ctx.addOwnPage(store, label, note, extra); } : null,
        nodeOf: nodeOf, commit: function () { if (typeof ctx.commitFlow === 'function') ctx.commitFlow(store); } });
    }
    function magnetAdopt(card, ph) {
      if (card.nextElementSibling && card.nextElementSibling.classList.contains('cvz-ck-adopt')) return;
      var h = card.querySelector('.cvz-cs-page-card-topic'), title = h ? h.textContent : '';
      var m = (Array.isArray(result.lead_magnets) ? result.lead_magnets : []).filter(function (x) { return x && x.phase === ph && normT(x.title) === normT(title); })[0];
      if (!m) return;
      var anchor = m.anchor_page && m.anchor_page.page_topic ? String(m.anchor_page.page_topic) : '';
      var type = MAGNET_TYPE[m.format];
      var page = { label: String(m.title), note: (m.promise ? String(m.promise) + ' ' : '') + (anchor ? 'Wird beworben auf der Seite „' + anchor + '“.' : ''), extra: { page_type: type, phase: ph },
        hint: type ? '' : 'Für dieses Format gibt es keinen passenden Seitentyp. So zählt die Seite nicht als Zwischenschritt, wähle den Seitentyp im Content-Diagramm.' };
      var aRef = refByTopic(anchor);
      var box = adoptBox(String(m.title), { text: 'Lead-Magnet: ' + m.title, source: 'lead_magnet', key: 'magnet:' + normT(m.title) }, targetsFor(ph, aRef), aRef, page);
      if (box) card.parentNode.insertBefore(box, card.nextSibling);
    }
    function todoAdopt(li, ph) {
      if (li.querySelector('.cvz-ck-adopt')) return;
      var s0 = li.querySelector('strong'), what = s0 ? s0.textContent : '';
      var todos = result.funnel_check && Array.isArray(result.funnel_check.todos) ? result.funnel_check.todos : [];
      var t = todos.filter(function (x) { return x && x.phase === ph && normT(x.what) === normT(what); })[0];
      if (!t) return;
      var ref = refByTopic(t.page_topic);
      var box = adoptBox(String(t.what), { text: String(t.what), source: 'aufgabe', key: 'aufgabe:' + ph + ':' + normT(t.what) }, ref !== null ? [{ ref: ref, label: topicOf(ref) }] : targetsFor(ph, null), ref, null);
      if (box) li.appendChild(box);
    }
    function tidyFunnel(fn) {
      var head = fn.querySelector('.cvz-cs-build-title');
      if (head && head.firstChild && head.firstChild.nodeType === 3) head.firstChild.nodeValue = 'Für alle Phasen';
      var area = (head && head.nextElementSibling) || fn;
      var marked = !!area.querySelector('.cvz-ov-tidied');
      Array.prototype.forEach.call(fn.querySelectorAll('.cvz-cs-cannibal'), function (c) { drop((c.closest ? c.closest('.cvz-cs-build-block') : null) || c); });
      Array.prototype.forEach.call(fn.querySelectorAll('[data-orphans]'), drop);
      var funnel = result.funnel_check;
      var gapPhases = (funnel && Array.isArray(funnel.phases) ? funnel.phases : []).filter(function (r) { return r && r.needs_magnet; }).map(function (r) { return r.phase; });
      var per = {};
      function bucket(ph) { return pathRows[ph] && ph !== 'ziel' ? (per[ph] = per[ph] || { gaps: [], ideas: [], todos: [] }) : null; }
      Array.prototype.forEach.call(fn.querySelectorAll('.cvz-cs-build-gap'), function (g, i) { var b = bucket(g.getAttribute('data-phase') || gapPhases[i]); if (b) b.gaps.push(g); });
      Array.prototype.forEach.call(fn.querySelectorAll('.cvz-cs-build-more details.cvz-cs-page-acc[data-phase]'), function (c) { var b = bucket(c.getAttribute('data-phase')); if (b) b.ideas.push(c); });
      Array.prototype.forEach.call(fn.querySelectorAll('li[data-phase]'), function (li) { var b = bucket(li.getAttribute('data-phase')); if (b) b.todos.push(li); });
      if (marked && Object.keys(per).length === 0) return; // nur eigene Änderung, nichts Neues zu verteilen
      PHASES.forEach(function (ph) {
        var row = pathRows[ph];
        if (!row) return;
        Array.prototype.forEach.call(row.querySelectorAll('.cvz-ov-extra'), drop);
        var b = per[ph];
        if (!b) return;
        b.gaps.forEach(function (g) { Array.prototype.forEach.call(g.querySelectorAll('details.cvz-cs-page-acc[data-phase]'), function (c) { magnetAdopt(c, ph); }); });
        b.ideas.forEach(function (c) { magnetAdopt(c, ph); });
        b.todos.forEach(function (li) { todoAdopt(li, ph); });
        var extra = el('div', { class: 'cvz-ov-extra' }, b.gaps);
        if (b.ideas.length > 0) {
          var moreBox = el('details', { class: 'cvz-ov-more' }, [el('summary', {}, ['Weitere Ideen (' + b.ideas.length + ')'])]);
          b.ideas.forEach(function (c) { var a = c.nextElementSibling && c.nextElementSibling.classList.contains('cvz-ck-adopt') ? c.nextElementSibling : null; moreBox.appendChild(c); if (a) moreBox.appendChild(a); });
          extra.appendChild(moreBox);
        }
        if (b.todos.length > 0) { extra.appendChild(el('p', { class: 'cvz-ov-sub' }, ['Zu tun'])); extra.appendChild(el('ul', { class: 'cvz-ov-todo' }, b.todos)); }
        var need = row.querySelector('.cvz-ov-need');
        if (need) row.insertBefore(extra, need); else row.appendChild(extra);
      });
      // Leere Reste: Ideen-Block ohne Ideen, Gruppen ohne Aufgaben (Zahl im Titel passt sich an), leere Blöcke
      Array.prototype.forEach.call(fn.querySelectorAll('.cvz-cs-build-more'), function (m) { if (!m.querySelector('details')) drop(m); });
      Array.prototype.forEach.call(fn.querySelectorAll('ul.cvz-cs-build-list'), function (ul) {
        var title = ul.previousElementSibling && ul.previousElementSibling.classList.contains('cvz-cs-build-group-title') ? ul.previousElementSibling : null;
        var n = ul.querySelectorAll('li').length;
        if (n === 0) { drop(title); drop(ul); } else setCount(title, n);
      });
      Array.prototype.forEach.call(fn.querySelectorAll('.cvz-cs-build-block'), function (blk) { if (!blk.querySelector('*')) drop(blk); });
      if (!marked) area.appendChild(el('span', { class: 'cvz-ov-tidied', hidden: '' }));
    }
    function tidySafe(fn) { try { tidyFunnel(fn); } catch (e) { /* die Bauliste bleibt dann unverteilt sichtbar */ } }

    // Abdeckung einer Phase ohne eigene Seite. Ohne phase_coverage (ältere Berichte) übernimmt die Conversion-Seite die Entscheidung, sonst bleibt die Phase leer.
    var coverage = {};
    (Array.isArray(result.phase_coverage) ? result.phase_coverage : []).forEach(function (c) { if (c && c.phase) coverage[c.phase] = c; });
    var convTopic = String((result.conversion_page && result.conversion_page.topic) || 'Conversion-Seite');
    function topicOf(ref) { return ref === -1 ? convTopic : String((pages[ref] && pages[ref].topic) || ('Seite ' + (ref + 1))); }
    function refRow(ref, label) {
      var b = el('button', { type: 'button', class: 'cvz-ov-ref' }, [el('span', { class: 'cvz-ov-ref-label' }, [label]), el('span', {}, [topicOf(ref)])]);
      b.addEventListener('click', function () { jump(ref); });
      return b;
    }
    function emptyPhase(ph) {
      var c = coverage[ph] || { carried_by: [], via_conversion: ph === 'decision' && !!result.conversion_page, note: null };
      var out = [];
      if (c.note) out.push(el('p', { class: 'cvz-ov-note' }, [String(c.note)]));
      if (c.via_conversion) out.push(refRow(-1, 'Übernimmt die Conversion-Seite'));
      (Array.isArray(c.carried_by) ? c.carried_by : []).forEach(function (ref) {
        if (c.via_conversion && ref === -1) return;
        out.push(refRow(ref, ref === -1 ? 'Trägt Inhalte dieser Phase (Conversion-Seite)' : 'Trägt Inhalte dieser Phase (aus ' + (PHASE_LABELS[pages[ref] && pages[ref].messy_middle_phase] || 'anderer Phase') + ')'));
      });
      if (out.filter(function (n) { return n.tagName === 'BUTTON'; }).length === 0) out.push(el('p', { class: 'cvz-ov-empty' }, ['Keine Seite in dieser Phase']));
      return out;
    }
    // "Das müssen Interessenten hier finden": Kernfelder der Phase mit Stand. Gedeckt heißt: eine Seite im Bereich der Prüfung trägt den Schlüssel
    // (Seiten der Phase, bei Vergleich ohne eigene Seite alle Seiten und die Conversion-Seite, wie beim Server). Rechnet nur Anzeige, keine Regel.
    var core = result.required_content_core && typeof result.required_content_core === 'object' ? result.required_content_core : null;
    var CK = window.CVZ_CS_CHECKLIST || null, KERN = 'kernfeld:'; // Schlüssel eines Kernfelds in der Checkliste einer Seite
    function carriersOf(ph, key) {
      var all = pages.map(function (p, i) { return { ref: i, p: p }; }).concat(result.conversion_page ? [{ ref: -1, p: result.conversion_page }] : []);
      var inPhase = all.filter(function (x) { return x.p && (x.ref === -1 ? (x.p.messy_middle_phase || 'decision') : x.p.messy_middle_phase) === ph; });
      var scope = ph === 'comparison' && inPhase.length === 0 ? all : inPhase;
      return scope.filter(function (x) { return x.p && Array.isArray(x.p.required_content) && x.p.required_content.some(function (it) { return it && it.core_key === key; }); }).map(function (x) { return x.ref; });
    }
    function needList(ph) {
      var fields = core && core.fields && Array.isArray(core.fields[ph]) ? core.fields[ph] : [];
      if (fields.length === 0) return null;
      var gapKeys = {}, userCov = {};
      (Array.isArray(core.gaps) ? core.gaps : []).forEach(function (g) { if (g && g.key) gapKeys[g.key] = true; });
      (Array.isArray(core.user_covered) ? core.user_covered : []).forEach(function (u) { if (u && u.key) userCov[u.key] = u; });
      var ul = el('ul', {});
      fields.forEach(function (fd) {
        var li = el('li', {}, [el('strong', {}, [String(fd.label || fd.key)]), ': ']);
        var carriers = carriersOf(ph, fd.key);
        if (userCov[fd.key]) li.appendChild(document.createTextNode('vom Nutzer zugeordnet (' + String(userCov[fd.key].url || '') + ')'));
        else if ((gapKeys[fd.key] || carriers.length === 0) && CK && CK.doneKey(ctx.state.flowStore, KERN + fd.key)) li.appendChild(el('span', { class: 'cvz-ov-need-checked' }, ['abgehakt, nicht geprüft']));
        else if (gapKeys[fd.key] || carriers.length === 0) {
          li.appendChild(el('span', { class: 'cvz-ov-need-gap' }, ['fehlt im Plan']));
          var kBox = adoptBox(String(fd.label || fd.key), { text: 'Kernfeld: ' + (fd.label || fd.key), source: 'kernfeld', key: KERN + fd.key }, targetsFor(ph, null).filter(function (t, i, a) { return a.map(function (x) { return x.ref; }).indexOf(t.ref) === i; }), null, null);
          if (kBox) li.appendChild(kBox);
        }
        else carriers.forEach(function (ref, i) {
          if (i > 0) li.appendChild(document.createTextNode(', '));
          var a = el('a', { href: '#', class: 'cvz-ov-need-link' }, ['auf ' + topicOf(ref)]);
          a.addEventListener('click', function (e) { e.preventDefault(); jump(ref); });
          li.appendChild(a);
        });
        ul.appendChild(li);
      });
      return el('div', { class: 'cvz-ov-need' }, [el('p', { class: 'cvz-ov-need-title' }, ['Das müssen Interessenten hier finden']), ul]);
    }

    // Pfadansicht zusammensetzen: Bedienleiste der Liste (Alle aufklappen, Reihenfolge), der Pfad, danach die übrigen Blöcke der Liste
    // (eigene Seiten, Bewusst nicht im Plan). Überschrift, alte Pfad-Kurzfassung und die leeren Phasengruppen entfallen.
    function buildPathView() {
      var path = buildPath();
      var before = [], after = [];
      Array.prototype.slice.call(listHolder.children).forEach(function (n) {
        if (n.matches && (n.matches('h5') || n.matches('.cvz-cs-path') || n.matches('.cvz-cs-phase-group') || n.matches('.cvz-cs-conversion-card'))) return;
        if (n.matches && (n.matches('.cvz-cs-cluster-toolbar') || n.matches('.cvz-cs-rollout-note'))) before.push(n); else after.push(n);
      });
      var cann = buildCannibal();
      before.concat(cann ? [cann] : []).concat([path]).concat(after).forEach(function (n) { pathView.appendChild(n); });
      // Der Filter "Nur Zuerst / Nur Später" des Hauptskripts blendet Karten aus. Zeilen ohne sichtbare Karte verschwinden mit.
      pathView.addEventListener('click', function (e) {
        if (!e.target || !e.target.closest || !e.target.closest('.cvz-cs-rollout-filter')) return;
        Array.prototype.forEach.call(path.querySelectorAll('.cvz-ov-path-col'), function (row) {
          if (row.getAttribute('data-phase') === 'ziel') return;
          var any = Array.prototype.some.call(row.querySelectorAll('details.cvz-cs-page-acc'), function (c) { return c.style.display !== 'none'; });
          row.style.display = any ? '' : 'none';
        });
      });
    }
    buildPathView();

    // Checkliste je Seite an der Karte im Pfad (SPEC-024): nur abhaken, bearbeitet wird im Seitenfenster des Diagramms. Derselbe Diagramm-Stand,
    // deshalb gilt ein Haken an beiden Stellen. Ändert sich der Stand (Diagramm oder Karte), werden Listen und Kernfelder neu gezeichnet.
    var store = ctx.state.flowStore;
    function nodeOf(ref) {
      var nodes = store && store.diagram && Array.isArray(store.diagram.nodes) ? store.diagram.nodes : [];
      return nodes.filter(function (n) { return n && (ref === -1 ? n.kind === 'conversion' : n.kind === 'page' && n.page_ref === ref); })[0] || null;
    }
    var selfChange = false;
    function paintChecklists() {
      if (!CK) return;
      var cards = Array.prototype.slice.call(pathView.querySelectorAll('.cvz-ov-path details.cvz-cs-page-acc[data-ref]')).map(function (c) { return { ref: Number(c.getAttribute('data-ref')), box: c.querySelector('.cvz-cs-page-acc-body') || c }; });
      var conv = pathView.querySelector('.cvz-ov-goal .cvz-cs-conversion-card');
      if (conv) cards.push({ ref: -1, box: conv });
      cards.forEach(function (c) {
        Array.prototype.forEach.call(c.box.querySelectorAll('.cvz-ck'), drop);
        var node = num(c.ref) ? nodeOf(c.ref) : null;
        var list = node ? CK.list({ el: el, node: node, editable: false, onChange: function () { if (typeof ctx.commitFlow !== 'function') return; selfChange = true; try { ctx.commitFlow(store); } finally { selfChange = false; } } }) : null;
        if (list) c.box.appendChild(list);
      });
    }
    function paintNeeds() {
      PHASES.forEach(function (ph) {
        var row = pathRows[ph], old = row && row.querySelector('.cvz-ov-need');
        if (!old) return;
        var fresh = needList(ph);
        if (fresh) old.parentNode.replaceChild(fresh, old);
      });
    }
    // Eigene Seiten aus dem Content-Flow stehen in der Zeile ihrer Phase (Verweis ins Diagramm) und zählen in der Seitenzahl mit.
    function paintOwn() {
      var nodes = store && store.diagram && Array.isArray(store.diagram.nodes) ? store.diagram.nodes : [];
      PHASES.forEach(function (ph) {
        var row = pathRows[ph];
        if (!row) return;
        Array.prototype.forEach.call(row.querySelectorAll('.cvz-ov-own-ref'), drop);
        var own = nodes.filter(function (n) { return n && n.kind === 'custom' && n.phase === ph; });
        var anchor = row.querySelector('.cvz-ov-extra') || row.querySelector('.cvz-ov-need');
        own.forEach(function (n) {
          var b = el('button', { type: 'button', class: 'cvz-ov-ref cvz-ov-own-ref' }, [el('span', { class: 'cvz-ov-ref-label' }, ['Eigene Seite im Content-Flow']), el('span', {}, [String(n.label || '')])]);
          b.addEventListener('click', function () { if (typeof ctx.state.openInFlow === 'function') ctx.state.openInFlow(n.id); });
          if (anchor) row.insertBefore(b, anchor); else row.appendChild(b);
        });
        Array.prototype.forEach.call(row.querySelectorAll('.cvz-ov-empty'), function (e) { e.style.display = own.length > 0 ? 'none' : ''; });
        var seg = row.previousElementSibling, cnt = seg && seg.querySelector('.cvz-ov-path-seg-count');
        if (cnt) cnt.textContent = countText(Number(row.getAttribute('data-cards')) || 0, own.length);
      });
    }
    try { paintChecklists(); paintNeeds(); paintOwn(); } catch (e) { /* ohne Checkliste bleibt der Pfad nutzbar */ }
    // Ein Haken an der Karte zeichnet nur die Kernfelder neu (die Liste selbst ist schon aktuell, der Fokus bleibt auf dem Kästchen).
    if (store && Array.isArray(store.listeners)) store.listeners.push(function () { try { if (!selfChange) paintChecklists(); paintNeeds(); paintOwn(); if (CK && CK.refreshAll) CK.refreshAll(); } catch (e) { /* siehe oben */ } });

    function ensureDiagram() {
      if (built) return true;
      if (!diagramView.isConnected) return false; // das Diagramm braucht zum Einpassen eine sichtbare Fläche
      built = true;
      var bar = el('div', { class: 'cvz-ov-bar' });
      var fbtn = el('button', { type: 'button', 'aria-pressed': 'false' }, ['Nur Seiten mit Lücke, Kannibalisierung oder ohne interne Verlinkung']);
      fbtn.addEventListener('click', function () { filterOn = !filterOn; fbtn.setAttribute('aria-pressed', filterOn ? 'true' : 'false'); applyState(); });
      bar.appendChild(fbtn);
      var rows = result.audience_matrix && Array.isArray(result.audience_matrix.rows) ? result.audience_matrix.rows : [];
      if (rows.length > 0) {
        var sel = el('select', { class: 'cvz-ov-role', id: 'cvz-ov-role-sel', 'aria-label': 'Rolle' }, [el('option', { value: '' }, ['Alle Rollen'])].concat(rows.map(function (r) { return el('option', { value: String(r.rolle || '') }, [String(r.rolle || '')]); })));
        sel.addEventListener('change', function () { roleSel = sel.value; applyState(); paintRoleNote(); });
        bar.appendChild(sel);
      }
      diagramView.appendChild(bar);
      roleBar = bar;
      // Reihenfolge: Diagramm, darunter die Karte des angeklickten Knotens, dann die Legende.
      flowRoot = ctx.renderFlow(sessionId, result, ctx.session);
      diagramView.appendChild(flowRoot);
      panel = el('div', { class: 'cvz-ov-panel' });
      diagramView.appendChild(panel);
      var legend = buildLegend();
      if (legend) diagramView.appendChild(legend);
      flowRoot.addEventListener('click', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('g[data-node-id]') : null;
        if (!t || (e.target.closest && e.target.closest('[data-add-node]'))) return;
        var ref = refOf(t.getAttribute('data-node-id'));
        if (ref === null) return;
        if (ref === -1) jump(-1); else openCard(ref);
      });
      if (typeof MutationObserver === 'function') new MutationObserver(applyState).observe(flowRoot, { childList: true, subtree: true });
      applyState();
      return true;
    }

    // Das Diagramm wird erst gezeichnet, wenn es sichtbar ist (Einpassen braucht eine Fläche, der Abschnitt kann in eingeklappten Grundlagen liegen).
    // Nach einem Klick auf den Reiter ist es sichtbar. Als Startansicht warten wir, bis es im Bild ist (ohne IntersectionObserver: bis es im Dokument hängt).
    function waitVisible() {
      if (typeof IntersectionObserver === 'function') {
        var io = new IntersectionObserver(function (entries) {
          if (entries.some(function (en) { return en.isIntersecting; }) && ensureDiagram()) io.disconnect();
        });
        var tries0 = 0;
        (function attach() { if (diagramView.isConnected) io.observe(diagramView); else if (tries0++ < 40) setTimeout(attach, 50); })();
        return;
      }
      var tries = 0;
      (function later() { if (current !== 'diagram' || built) return; if (ensureDiagram()) return; if (tries++ < 40) setTimeout(later, 50); })();
    }
    function show(which, fromClick) {
      current = which === 'diagram' ? 'diagram' : 'list';
      var diag = current === 'diagram';
      pathView.style.display = diag ? 'none' : '';
      diagramView.style.display = diag ? '' : 'none';
      btnList.classList.toggle('is-active', !diag);
      btnDiagram.classList.toggle('is-active', diag);
      if (diag && !built && !(fromClick && ensureDiagram())) waitVisible();
    }
    btnList.addEventListener('click', function () { show('list'); });
    btnDiagram.addEventListener('click', function () { show('diagram', true); });
    ctx.state.showPlanView = show;
    var planSwitch = el('div', { class: 'cvz-cs-plan-switch' }, [
      el('div', { class: 'cvz-cs-plan-tabs', role: 'group', 'aria-label': 'Ansicht des Content-Plans' }, [btnList, btnDiagram]),
      el('p', { class: 'cvz-cs-hint' }, ['Der Conversion-Pfad zeigt alle Seiten nach Kaufphase, ein Klick öffnet die Karte. Im Diagramm siehst und bearbeitest du die Verbindungen, Marker zeigen, wo etwas fehlt.']),
    ]);
    ctx.state.openInFlow = function (nodeId) {
      show('diagram');
      if (typeof planSwitch.scrollIntoView === 'function') planSwitch.scrollIntoView({ behavior: 'smooth' });
      if (nodeId && ctx.state.flowStore && ctx.state.flowStore.api && ctx.state.flowStore.api.focusNode) ctx.state.flowStore.api.focusNode(nodeId);
    };

    var children = [planSwitch, pathView, diagramView];
    var free = qrows.filter(function (r) { return !Array.isArray(r.pages) || r.pages.length === 0; });
    if (free.length > 0) {
      children.push(el('div', { class: 'cvz-ov-free-questions' }, [
        el('p', {}, [el('strong', {}, ['Fragen ohne Seite im Plan (' + free.length + ')'])]),
        el('ul', {}, free.map(function (r) { return el('li', {}, [String(r.prompt || '')]); })),
      ]));
    }
    if (typeof ctx.renderFunnel === 'function') {
      var fn = ctx.renderFunnel(result);
      if (fn) {
        tidySafe(fn);
        if (typeof MutationObserver === 'function') new MutationObserver(function () { tidySafe(fn); }).observe(fn, { childList: true, subtree: true });
        children.push(fn);
      }
    }
    if (window.CVZ_CS_OBJECTIONS) { (window.CVZ_CS_OBJECTIONS.build(result, el, jump) || []).forEach(function (n) { children.push(n); }); }
    var hasNeedLists = !!(core && core.fields && ((core.fields.comparison || []).length + (core.fields.decision || []).length) > 0);
    var rcCore = window.CVZ_CS_REQUIRED && !hasNeedLists ? window.CVZ_CS_REQUIRED.core(el, result, jump) : null; // mit Kernfeldern stehen sie je Phase im Pfad
    if (rcCore) children.push(rcCore);
    show(current);
    return children;
  }

  window.CVZ_CS_OVERVIEW = { build: build };
})();
