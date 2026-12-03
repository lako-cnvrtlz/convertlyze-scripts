(function () {
  'use strict';
  if (window.CVZ_CS_OVERVIEW) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Der Abschnitt "Content-Plan & Flow" als Übersicht (SPEC-022 Scheibe 6): Am Desktop ist das Content-Diagramm die erste Ansicht, mobil (unter 820 Pixel)
  // die Seitenliste. Knoten tragen kleine Marker (Zuerst oder Später, Kernlücke, Kannibalisierung, Link fehlt, Zielgruppe). Über dem Diagramm stehen der Filter
  // "Nur Seiten mit Lücke, Kannibalisierung oder ohne interne Verlinkung", ein Rollenfilter (Seiten anderer Rollen werden abgeblendet) und eine Legende, die nur die
  // vorkommenden Marker erklärt. Bei Kannibalisierung zeigt der Marker, was mit der Seite passiert (Hauptseite, Abgrenzen, Zusammenlegen), damit eine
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
      '.cvz-ov-path{margin:16px 0;padding:20px;border:1px solid ' + line + ';background:var(--cvz-surface);}',
      '.cvz-ov-path-title{margin:0 0 16px;font-weight:700;color:var(--cvz-heading);}',
      '.cvz-ov-path-track{display:flex;flex-direction:column;}',
      '.cvz-ov-path-col{display:grid;grid-template-columns:170px 1fr;gap:6px 16px;align-items:stretch;}',
      '.cvz-ov-path-col+.cvz-ov-path-col{margin-top:-8px;}',
      '.cvz-ov-path-col[data-phase="ziel"]{--cvz-ov-ph:var(--cvz-teal);}',
      '.cvz-ov-path-seg{display:flex;flex-direction:column;justify-content:center;align-items:center;gap:2px;min-height:72px;padding:22px 12px;text-align:center;line-height:1.2;color:var(--cvz-bg);background:var(--cvz-ov-ph, var(--cvz-muted));clip-path:polygon(0 0,50% 14px,100% 0,100% calc(100% - 14px),50% 100%,0 calc(100% - 14px));}',
      '.cvz-ov-path-col:first-child .cvz-ov-path-seg{clip-path:polygon(0 0,100% 0,100% calc(100% - 14px),50% 100%,0 calc(100% - 14px));padding-top:12px;}',
      '.cvz-ov-path-col:last-child .cvz-ov-path-seg{clip-path:polygon(0 0,50% 14px,100% 0,100% 100%,0 100%);padding-bottom:12px;}',
      '.cvz-ov-path-seg-name{font-size:12px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;}',
      '.cvz-ov-path-seg-count{font-size:12px;opacity:.85;}',
      '.cvz-ov-path-steps{display:flex;flex-direction:column;justify-content:center;gap:6px;padding:16px 0;}',
      '.cvz-ov-path-step{display:flex;align-items:center;justify-content:space-between;gap:12px;width:100%;padding:10px 12px;text-align:left;background:var(--cvz-bg);color:var(--cvz-text);border:1px solid var(--cvz-border);font:inherit;font-size:14px;line-height:1.45;cursor:pointer;overflow-wrap:break-word;}',
      '.cvz-ov-path-step:hover,.cvz-ov-path-step:focus-visible{border-color:var(--cvz-ov-ph, var(--cvz-teal));background:var(--cvz-surface-hover);}',
      '.cvz-ov-path-col[data-phase="ziel"] .cvz-ov-path-step{border-color:var(--cvz-teal);font-weight:700;}',
      // Pfeil rechts am Schritt: zeigt nach rechts, aufgeklappt nach unten. Die Karte der Seite klappt direkt darunter auf.
      '.cvz-ov-path-chev{flex:0 0 auto;width:8px;height:8px;margin-right:4px;border-right:2px solid var(--cvz-muted);border-bottom:2px solid var(--cvz-muted);transform:rotate(-45deg);transition:transform .15s;}',
      '.cvz-ov-path-step[aria-expanded="true"]{border-color:var(--cvz-ov-ph, var(--cvz-teal));}',
      '.cvz-ov-path-step[aria-expanded="true"] .cvz-ov-path-chev{transform:rotate(45deg);border-color:var(--cvz-ov-ph, var(--cvz-teal));}',
      '.cvz-ov-path-card{margin:0 0 6px;}',
      '.cvz-ov-path-card[hidden]{display:none;}',
      '@media (prefers-reduced-motion: reduce){.cvz-ov-path-chev{transition:none;}}',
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

  // Kannibalisierung: Der Marker nennt die Aktion des Servers. "Hauptseite" ist keine Warnung, die anderen schon. Ohne Aktion (ältere Berichte) "Kannibalisierung".
  var CANN_MARKS = {
    hauptseite: { t: 'Hauptseite', gap: false }, ausbauen: { t: 'Wird Hauptseite', gap: false },
    abgrenzen: { t: 'Abgrenzen', gap: true }, zusammenlegen: { t: 'Zusammenlegen', gap: true },
  };
  var LEGEND = {
    'Zuerst': 'Empfohlene Reihenfolge: Mit diesen Seiten anfangen. „Später“ kommt danach.',
    'Später': 'Empfohlene Reihenfolge: Nach den Seiten mit „Zuerst“ umsetzen.',
    'Kernlücke': 'Ein Inhalt, den Käufer in dieser Kaufphase erwarten, fehlt im Plan oder auf der Seite. Was genau, steht in der Karte.',
    'Link fehlt': 'Keine andere Seite im Plan verlinkt auf diese Seite. Ohne eingehenden Link finden Leser und Suchmaschinen sie schwer.',
    'Hauptseite': 'Mehrere eigene Seiten erscheinen in Google für dieselbe Suchanfrage. Diese Seite bleibt die Seite dafür, die anderen verlinken auf sie.',
    'Wird Hauptseite': 'Mehrere eigene Seiten erscheinen in Google für dieselbe Suchanfrage. Diese URL wird zur Seite dafür ausgebaut.',
    'Abgrenzen': 'Konkurriert mit einer Hauptseite um dieselbe Suchanfrage. Die Seite bleibt, behandelt das Thema nur kurz und verlinkt auf die Hauptseite.',
    'Zusammenlegen': 'Beantwortet dieselbe Frage wie die Hauptseite. Inhalte dorthin übernehmen, dann per 301 weiterleiten.',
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

    // Seitenliste: alle Karten eingeklappt, Fragen in der Karte der Seite.
    var listView = el('div', { class: 'cvz-cs-plan-view cvz-ov-list' }, ctx.buildList(sessionId, result));
    Array.prototype.forEach.call(listView.querySelectorAll('details.cvz-cs-page-acc'), function (card) {
      card.removeAttribute('open');
      var ref = Number(card.getAttribute('data-ref'));
      if (num(ref) && card.getAttribute('data-ref') !== null && ref >= 0) addQuestions(card, ref);
    });
    if (typeof ctx.paintPhaseStatus === 'function') ctx.paintPhaseStatus(result.funnel_check, listView);

    var diagramView = el('div', { class: 'cvz-cs-plan-view cvz-ov-diagram' });
    var btnList = el('button', { type: 'button', class: 'cvz-cs-plan-tab' }, ['Seitenliste']);
    var btnDiagram = el('button', { type: 'button', class: 'cvz-cs-plan-tab' }, ['Content-Diagramm']);
    var current = isMobile() ? 'list' : 'diagram';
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

    // Conversion-Pfad: je vorkommender Kaufphase eine Zeile mit Pfeil in der Farbe des Diagramms und ihren Seiten, zuletzt die Zielaktion.
    function buildPath() {
      var colors = ctx.phaseColors || {};
      var track = el('div', { class: 'cvz-ov-path-track' });
      function addCol(phase, label, steps) {
        var seg = el('div', { class: 'cvz-ov-path-seg' }, [
          el('span', { class: 'cvz-ov-path-seg-name' }, [label]),
          el('span', { class: 'cvz-ov-path-seg-count' }, [phase === 'ziel' ? 'Ziel' : (steps.length === 1 ? '1 Seite' : steps.length + ' Seiten')]),
        ]);
        var list = el('div', { class: 'cvz-ov-path-steps' });
        steps.forEach(function (st) {
          // Zielaktion: springt zur Karte der Conversion-Seite (die baut nur die Seitenliste). Seiten: Karte klappt hier auf, gebaut beim ersten Öffnen.
          if (st.ref === -1) {
            var goal = el('button', { type: 'button', class: 'cvz-ov-path-step' }, [el('span', {}, [st.topic])]);
            goal.addEventListener('click', function () { jump(-1); });
            list.appendChild(goal);
            return;
          }
          var b = el('button', { type: 'button', class: 'cvz-ov-path-step', 'aria-expanded': 'false' }, [el('span', {}, [st.topic]), el('span', { class: 'cvz-ov-path-chev', 'aria-hidden': 'true' })]);
          var wrap = null;
          b.addEventListener('click', function () {
            if (!wrap) {
              var page = pages[st.ref];
              if (!page) return;
              var card = ctx.renderPageCard(sessionId, page, st.ref);
              card.setAttribute('open', '');
              addQuestions(card, st.ref);
              wrap = el('div', { class: 'cvz-ov-path-card' }, [card]);
              wrap.hidden = true;
              b.parentNode.insertBefore(wrap, b.nextSibling);
            }
            wrap.hidden = !wrap.hidden;
            b.setAttribute('aria-expanded', wrap.hidden ? 'false' : 'true');
          });
          list.appendChild(b);
        });
        var col = el('div', { class: 'cvz-ov-path-col', 'data-phase': phase }, [seg, list]);
        if (colors[phase]) col.style.setProperty('--cvz-ov-ph', colors[phase]);
        track.appendChild(col);
      }
      PHASES.concat(['']).forEach(function (ph) {
        var steps = chain.filter(function (st) { return ph ? st.phase === ph : PHASES.indexOf(st.phase) === -1; });
        if (steps.length > 0) addCol(ph || 'ohne', ph ? PHASE_LABELS[ph] : 'Ohne Phase', steps);
      });
      addCol('ziel', 'Zielaktion', [{ ref: -1, topic: String((result.conversion_page && result.conversion_page.topic) || 'Conversion-Seite') }]);
      return el('div', { class: 'cvz-ov-path', role: 'group', 'aria-label': 'Conversion-Pfad' }, [el('p', { class: 'cvz-ov-path-title' }, ['Conversion-Pfad']), track]);
    }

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
      // Reihenfolge: Diagramm, darunter die Karte des angeklickten Knotens, dann Legende und Conversion-Pfad.
      flowRoot = ctx.renderFlow(sessionId, result, ctx.session);
      diagramView.appendChild(flowRoot);
      panel = el('div', { class: 'cvz-ov-panel' });
      diagramView.appendChild(panel);
      var legend = buildLegend();
      if (legend) diagramView.appendChild(legend);
      if (chain.length > 0) diagramView.appendChild(buildPath());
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
      listView.style.display = diag ? 'none' : '';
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
      el('p', { class: 'cvz-cs-hint' }, ['Das Diagramm ist die Übersicht, die Seitenkarte ist das Detail. Marker zeigen, wo etwas fehlt. Ein Klick auf einen Knoten öffnet die Karte.']),
    ]);
    ctx.state.openInFlow = function (nodeId) {
      show('diagram');
      if (typeof planSwitch.scrollIntoView === 'function') planSwitch.scrollIntoView({ behavior: 'smooth' });
      if (nodeId && ctx.state.flowStore && ctx.state.flowStore.api && ctx.state.flowStore.api.focusNode) ctx.state.flowStore.api.focusNode(nodeId);
    };

    var children = [planSwitch, listView, diagramView];
    var free = qrows.filter(function (r) { return !Array.isArray(r.pages) || r.pages.length === 0; });
    if (free.length > 0) {
      children.push(el('div', { class: 'cvz-ov-free-questions' }, [
        el('p', {}, [el('strong', {}, ['Fragen ohne Seite im Plan (' + free.length + ')'])]),
        el('ul', {}, free.map(function (r) { return el('li', {}, [String(r.prompt || '')]); })),
      ]));
    }
    if (typeof ctx.renderFunnel === 'function') { var fn = ctx.renderFunnel(result); if (fn) children.push(fn); }
    if (window.CVZ_CS_OBJECTIONS) { (window.CVZ_CS_OBJECTIONS.build(result, el, jump) || []).forEach(function (n) { children.push(n); }); }
    var rcCore = window.CVZ_CS_REQUIRED ? window.CVZ_CS_REQUIRED.core(el, result, jump) : null;
    if (rcCore) children.push(rcCore);
    show(current);
    return children;
  }

  window.CVZ_CS_OVERVIEW = { build: build };
})();
