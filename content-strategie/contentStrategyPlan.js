(function () {
  'use strict';
  if (window.CVZ_CS_PLAN) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach contentStrategyOverview.js. Benötigt keine eigenen Webflow-Elemente.
  // Abschnitt "Dein Plan" (SPEC-076): Er erweitert den Conversion-Pfad um die Maßnahmen je Seite, "Damit startest du",
  // einklappbare Phasen und "Außerhalb deiner Seiten". Ohne dieses Skript oder ohne measures_plan bleibt die bisherige Ansicht.
  // Alle Angaben kommen fertig vom Server (measures_plan, cannibalization, rollout). Texte gehen nur als Textknoten in die Seite.

  var STYLE_ID = 'cvz-cs-plan-styles';
  var START_ORDER = ['decision', 'comparison', 'evaluation', 'exploration']; // Arbeitsreihenfolge, die Liste zeigt den Käuferweg
  var START_MAX = 3;
  var current = null; // Daten und Wurzel der zuletzt gebauten Ansicht
  var observer = null;

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.cvz-plan-start{margin:0 0 16px;padding:16px;border:1px solid var(--cvz-teal);background:var(--cvz-surface);}',
      '.cvz-plan-start p{margin:0 0 8px;font-weight:700;color:var(--cvz-heading);}',
      '.cvz-plan-start ol{margin:0;padding-left:20px;color:var(--cvz-text);}',
      '.cvz-plan-start button{display:block;width:100%;min-height:44px;padding:6px 0;text-align:left;background:none;border:0;color:var(--cvz-text);font:inherit;cursor:pointer;overflow-wrap:anywhere;}',
      '.cvz-plan-start button:hover{color:var(--cvz-teal);}',
      '.cvz-plan-toggle{cursor:pointer;}',
      '.cvz-plan-toggle::after{content:"Ausblenden";font-size:12px;text-decoration:underline;}',
      '.cvz-plan-toggle:focus-visible{outline:2px solid var(--cvz-text);outline-offset:-4px;}',
      '.cvz-plan-closed .cvz-plan-toggle::after{content:"Anzeigen";}',
      '.cvz-plan-closed .cvz-ov-path-steps{display:none;}',
      '.cvz-plan-action{color:var(--cvz-teal);border-color:var(--cvz-teal);}',
      '.cvz-plan-first{color:var(--cvz-amber);border-color:var(--cvz-amber);}',
      '.cvz-plan-measures,.cvz-plan-merge{margin:0 0 12px;padding:10px 14px;border:1px solid var(--cvz-border);overflow-wrap:anywhere;}',
      '.cvz-plan-merge{border-color:var(--cvz-amber);}',
      '.cvz-plan-measures ul,.cvz-plan-merge ul,.cvz-plan-outside ul{margin:6px 0 0;padding-left:18px;}',
      '.cvz-plan-measures li,.cvz-plan-outside li{margin:6px 0;}',
      '.cvz-plan-outside{margin:16px 0;padding:14px 16px;border:1px solid var(--cvz-border);overflow-wrap:anywhere;}',
    ].join('');
    document.head.appendChild(style);
  }

  function shortUrl(u) { return String(u || '').replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/$/, ''); }
  function list(v) { return Array.isArray(v) ? v : []; }

  function active(result) {
    var p = result && result.measures_plan;
    return !!(p && Array.isArray(p.groups) && window.CVZ_CS_OVERVIEW);
  }

  // Liest die Angaben des Servers je Seite (Schlüssel: Verweis, -1 = Conversion-Seite).
  function facts(result) {
    var pages = list(result.supporting_pages), conv = result.conversion_page || {};
    var f = { measures: {}, outside: [], merges: [], keeper: {}, gives: {}, live: {}, pages: pages, conv: conv };
    function name(ref, url) {
      if (ref === -1) return String(conv.topic || 'Conversion-Seite');
      return pages[ref] ? String(pages[ref].topic || '') : shortUrl(url);
    }
    f.name = name;
    result.measures_plan.groups.forEach(function (g) {
      list(g && g.items).forEach(function (m) {
        if (m.ref === null || m.ref === undefined) f.outside.push(m);
        else (f.measures[m.ref] = f.measures[m.ref] || []).push(m);
      });
    });
    list(result.cannibalization && result.cannibalization.items).forEach(function (it) {
      var all = list(it.pages), k = it.keeper || {};
      var keeperPage = all.filter(function (p) { return p && (p.action === 'hauptseite' || p.action === 'ausbauen'); })[0];
      var ref = k.kind === 'neu' || !keeperPage ? k.ref : keeperPage.ref;
      var url = k.url || (keeperPage && keeperPage.url) || k.base_url || '';
      if (k.kind === 'bestehend' && url && ref !== null && ref !== undefined) f.live[ref] = true; // die Seite gibt es schon unter dieser Adresse
      var keeperName = name(ref, url) || String(k.topic || '');
      all.forEach(function (p) {
        if (!p || (p.action !== 'zusammenlegen' && p.action !== 'abgrenzen')) return;
        var giver = name(p.ref, p.url), merge = p.action === 'zusammenlegen';
        if (merge && p.ref !== null && p.ref !== undefined) f.gives[p.ref] = true;
        var entry = {
          ref: ref,
          short: merge ? 'Zusammenlegen: ' + giver + ' in ' + keeperName : 'Abgrenzen: ' + giver + ' von ' + keeperName,
          atKeeper: merge ? giver + ' geht in diese Seite über' : 'Diese Seite von ' + giver + ' abgrenzen',
        };
        f.merges.push(entry);
        if (ref !== null && ref !== undefined) (f.keeper[ref] = f.keeper[ref] || []).push(entry);
      });
    });
    return f;
  }

  function actionOf(f, ref) {
    if (f.gives[ref]) return 'Zusammenlegen';
    var p = ref === -1 ? f.conv : f.pages[ref];
    var exists = f.live[ref] ? true : ref === -1 ? !!f.conv.existing_url : !!(p && p.role === 'existing' && p.existing_coverage && p.existing_coverage.url);
    return exists ? 'Überarbeiten' : 'Neu bauen';
  }

  function measureList(el, items) {
    return el('ul', {}, items.map(function (m) { return el('li', {}, [el('strong', {}, [String(m.titel || '')]), ': ' + String(m.begruendung || '')]); }));
  }

  // Marken in die zugeklappte Zeile, Aufgaben in den aufgeklappten Teil. Jede Karte nur einmal.
  function decorate(card, ref) {
    if (!current || card.getAttribute('data-cvz-plan') === '1') return;
    var el = current.el, f = current.facts;
    card.setAttribute('data-cvz-plan', '1');
    var badges = card.querySelector('.cvz-cs-page-card-badges');
    var keep = f.keeper[ref] || [], measures = f.measures[ref] || [];
    if (badges) {
      badges.appendChild(el('span', { class: 'cvz-cs-badge cvz-plan-action' }, [actionOf(f, ref)]));
      if (keep.length > 0) badges.appendChild(el('span', { class: 'cvz-cs-badge cvz-plan-first' }, ['Zuerst erledigen']));
    }
    var host = card.querySelector('.cvz-cs-page-acc-body') || card;
    var before = host === card ? (badges ? badges.nextSibling : card.firstChild) : host.firstChild;
    if (keep.length > 0) {
      host.insertBefore(el('div', { class: 'cvz-plan-merge' }, [el('strong', {}, ['Zuerst erledigen']), el('ul', {}, keep.map(function (e) { return el('li', {}, [e.atKeeper]); }))]), before);
    }
    if (measures.length > 0) {
      host.insertBefore(el('div', { class: 'cvz-plan-measures' }, [el('strong', {}, ['Maßnahmen für diese Seite']), measureList(el, measures)]), before);
    }
  }

  function scan(root) {
    Array.prototype.forEach.call(root.querySelectorAll('details.cvz-cs-page-acc[data-ref], .cvz-cs-conversion-card'), function (c) {
      decorate(c, c.classList.contains('cvz-cs-conversion-card') ? -1 : Number(c.getAttribute('data-ref')));
    });
  }
  // Das Diagramm baut beim Anklicken eines Knotens eine neue Karte, sie braucht dieselben Angaben.
  function watch() {
    if (observer || typeof MutationObserver !== 'function') return;
    observer = new MutationObserver(function () { if (current) scan(document); });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function setOpen(col, open) {
    col.classList.toggle('cvz-plan-closed', !open);
    var t = col.querySelector('.cvz-plan-toggle');
    if (t) t.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  // Vor jedem Sprung: die Phase öffnen, in der das Ziel liegt, sonst scrollt die Seite ins Leere.
  function reveal(node) {
    var col = node && node.closest ? node.closest('.cvz-ov-path-col') : null;
    if (col) setOpen(col, true);
  }

  function fold(pathView) {
    var cols = Array.prototype.slice.call(pathView.querySelectorAll('.cvz-ov-path-col')).filter(function (c) { return c.getAttribute('data-phase') !== 'ziel'; });
    var first = cols.filter(function (c) { return !!c.querySelector('details.cvz-cs-page-acc'); })[0] || cols[0];
    cols.forEach(function (col) {
      var seg = col.querySelector('.cvz-ov-path-seg');
      if (!seg) return;
      seg.classList.add('cvz-plan-toggle');
      seg.setAttribute('role', 'button');
      seg.setAttribute('tabindex', '0');
      function flip() { setOpen(col, col.classList.contains('cvz-plan-closed')); }
      seg.addEventListener('click', flip);
      seg.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
      setOpen(col, col === first);
    });
    // "Alle aufklappen" und der Filter Zuerst oder Später betreffen Karten in allen Phasen. Dann müssen auch die Phasen offen sein.
    pathView.addEventListener('click', function (e) {
      if (!e.target || !e.target.closest) return;
      var all = !!e.target.closest('.cvz-cs-cluster-toolbar .cvz-cs-expand-btn') && !!pathView.querySelector('details.cvz-cs-page-acc[open]');
      if (all || e.target.closest('.cvz-cs-rollout-filter button')) cols.forEach(function (c) { setOpen(c, true); });
    });
  }

  function startBox(el, f, result, openPageCard, pathView) {
    var later = {};
    list(result.rollout && result.rollout.pages).forEach(function (p) { if (p && p.step === 'spaeter') later[p.ref] = true; });
    var entries = f.merges.map(function (m) { return { text: m.short, ref: m.ref }; });
    var refs = [-1].concat(f.pages.map(function (_, i) { return i; }));
    function rank(ref) {
      if (ref === -1) return -1;
      var i = START_ORDER.indexOf(f.pages[ref].messy_middle_phase);
      return i < 0 ? START_ORDER.length : i;
    }
    refs.filter(function (ref) { return (ref === -1 ? !!result.conversion_page : !!f.pages[ref]) && !later[ref] && !f.gives[ref]; })
      .sort(function (a, b) { return rank(a) - rank(b) || a - b; })
      .forEach(function (ref) { entries.push({ text: actionOf(f, ref) + ': ' + f.name(ref), ref: ref }); });
    entries = entries.slice(0, START_MAX);
    if (entries.length === 0) return null;
    return el('div', { class: 'cvz-plan-start' }, [el('p', {}, ['Damit startest du']), el('ol', {}, entries.map(function (entry) {
      var b = el('button', { type: 'button' }, [entry.text]);
      b.addEventListener('click', function () {
        var hasCard = entry.ref === -1 || (entry.ref !== null && entry.ref !== undefined && !!f.pages[entry.ref]);
        if (hasCard) { openPageCard(entry.ref); return; }
        // Die bleibende Seite steht nicht im Plan: zur Grafik "Zuerst aufräumen".
        var cann = pathView.querySelector('.cvz-ov-cann');
        if (cann && typeof cann.scrollIntoView === 'function') cann.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
      return el('li', {}, [b]);
    }))]);
  }

  // children ist die Liste der Blöcke aus Hauptskript und Übersicht. Gibt dieselbe Liste erweitert zurück.
  function enhance(children, ctx) {
    var out = list(children).slice();
    var pathView = out.filter(function (n) { return n && n.classList && n.classList.contains('cvz-ov-pathview'); })[0];
    if (!pathView || !active(ctx.result)) return out; // Übersicht fehlt: bisherige Ansicht ohne Zusätze
    injectStyles();
    var el = ctx.el, f = facts(ctx.result);
    current = { el: el, facts: f };
    scan(pathView);
    fold(pathView);
    var path = pathView.querySelector('.cvz-ov-path');
    if (f.outside.length > 0 && path) {
      pathView.insertBefore(el('div', { class: 'cvz-plan-outside' }, [el('strong', {}, ['Außerhalb deiner Seiten']), measureList(el, f.outside)]), path.nextSibling);
    }
    var start = startBox(el, f, ctx.result, ctx.openPageCard, pathView);
    var at = out.findIndex(function (n) { return n && n.classList && n.classList.contains('cvz-cs-plan-switch'); });
    if (start) out.splice(at >= 0 ? at + 1 : 0, 0, start);
    watch();
    return out;
  }

  window.CVZ_CS_PLAN = { active: active, enhance: enhance, reveal: reveal };
})();
