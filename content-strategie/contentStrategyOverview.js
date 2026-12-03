(function () {
  'use strict';
  if (window.CVZ_CS_OVERVIEW) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Der Abschnitt "Content-Plan & Flow" als Übersicht (SPEC-022 Scheibe 6): Am Desktop ist das Content-Diagramm die erste Ansicht, mobil (unter 820 Pixel)
  // die Seitenliste. Knoten tragen kleine Marker (Zuerst oder Später, Kernlücke, Kannibalisierung, Link fehlt, Zielgruppe). Über dem Diagramm stehen der Filter
  // "nur Seiten mit Lücke, Kannibalisierung oder ohne Link" und ein Rollenfilter (Seiten anderer Rollen werden abgeblendet). Der Conversion-Pfad ist eine
  // hervorgehobene Kette. Ein Klick auf einen Knoten zeigt dieselbe Seitenkarte wie die Liste (renderPageCard des Hauptskripts) im Panel.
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
      '.cvz-ov-bar button{min-height:44px;padding:8px 14px;cursor:pointer;box-sizing:border-box;}',
      '.cvz-ov-bar button[aria-pressed="true"]{outline:2px solid currentColor;outline-offset:-2px;font-weight:700;}',
      '.cvz-ov-bar select{min-height:44px;padding:8px 10px;max-width:100%;box-sizing:border-box;}',
      '.cvz-ov-bar label{display:flex;flex-wrap:wrap;align-items:center;gap:6px;}',
      '.cvz-ov-path{margin:0 0 12px;padding:10px 14px;border:1px solid ' + line + ';overflow-wrap:anywhere;}',
      '.cvz-ov-path-title{margin:0 0 6px;font-weight:700;}',
      '.cvz-ov-path ol{margin:0;padding:0;list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:6px 0;}',
      '.cvz-ov-path li{display:inline-flex;align-items:center;}',
      '.cvz-ov-path li+li::before{content:"\\2192";margin:0 8px;}',
      '.cvz-ov-path-phase{opacity:.75;margin-right:4px;}',
      '.cvz-ov-role-note{margin:0 0 12px;overflow-wrap:anywhere;}',
      '.cvz-ov-panel{margin:12px 0 0;}',
      '.cvz-ov-panel-head{display:flex;justify-content:space-between;align-items:center;gap:8px;margin:0 0 8px;}',
      '.cvz-ov-panel-head button{min-height:44px;padding:8px 14px;cursor:pointer;}',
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
    items.forEach(function (it) { (Array.isArray(it && it.pages) ? it.pages : []).forEach(function (p) { if (p && num(p.ref) && p.ref >= 0) f.cann[p.ref] = true; }); });
    var lp = result && result.link_plan;
    (lp && Array.isArray(lp.orphans) ? lp.orphans : []).forEach(function (i) { if (num(i)) f.orphan[i] = true; });
    var ro = result && result.rollout;
    (ro && Array.isArray(ro.pages) ? ro.pages : []).forEach(function (p) { if (p && num(p.ref) && (p.step === 'zuerst' || p.step === 'spaeter')) f.step[p.ref] = p.step; });
    (Array.isArray(result && result.supporting_pages) ? result.supporting_pages : []).forEach(function (p, i) { f.roles[i] = p && Array.isArray(p.audience_roles) ? p.audience_roles : []; });
    return f;
  }
  function hasIssue(f, ref) { return !!(f.gap[ref] || f.cann[ref] || f.orphan[ref]); }

  function marksFor(f, ref) {
    var out = [];
    if (f.step[ref]) out.push({ t: f.step[ref] === 'zuerst' ? 'Zuerst' : 'Später', gap: false });
    if (f.gap[ref]) out.push({ t: 'Kernlücke', gap: true });
    if (f.cann[ref]) out.push({ t: 'Kannibalisierung', gap: true });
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

    function ensureDiagram() {
      if (built) return true;
      if (!diagramView.isConnected) return false; // das Diagramm braucht zum Einpassen eine sichtbare Fläche
      built = true;
      var bar = el('div', { class: 'cvz-ov-bar' });
      var fbtn = el('button', { type: 'button', 'aria-pressed': 'false' }, ['Nur Seiten mit Lücke, Kannibalisierung oder ohne Link']);
      fbtn.addEventListener('click', function () { filterOn = !filterOn; fbtn.setAttribute('aria-pressed', filterOn ? 'true' : 'false'); applyState(); });
      bar.appendChild(fbtn);
      var rows = result.audience_matrix && Array.isArray(result.audience_matrix.rows) ? result.audience_matrix.rows : [];
      if (rows.length > 0) {
        var sel = el('select', { class: 'cvz-ov-role', id: 'cvz-ov-role-sel' }, [el('option', { value: '' }, ['Alle Rollen'])].concat(rows.map(function (r) { return el('option', { value: String(r.rolle || '') }, [String(r.rolle || '')]); })));
        sel.addEventListener('change', function () { roleSel = sel.value; applyState(); paintRoleNote(); });
        bar.appendChild(el('label', { for: 'cvz-ov-role-sel' }, ['Rolle: ', sel]));
      }
      diagramView.appendChild(bar);
      roleBar = bar;
      if (chain.length > 0) {
        var items = chain.map(function (s) { return el('li', {}, [el('span', { class: 'cvz-ov-path-phase' }, [(PHASE_LABELS[s.phase] || '') + ':']), s.topic]); });
        items.push(el('li', {}, [el('span', { class: 'cvz-ov-path-phase' }, ['Zielaktion:']), String((result.conversion_page && result.conversion_page.topic) || '')]));
        diagramView.appendChild(el('div', { class: 'cvz-ov-path' }, [el('p', { class: 'cvz-ov-path-title' }, ['Conversion-Pfad']), el('ol', {}, items)]));
      }
      flowRoot = ctx.renderFlow(sessionId, result, ctx.session);
      diagramView.appendChild(flowRoot);
      panel = el('div', { class: 'cvz-ov-panel' });
      diagramView.appendChild(panel);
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
