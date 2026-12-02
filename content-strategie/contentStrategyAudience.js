(function () {
  'use strict';
  // Ansicht "Zielgruppen" im Content-Plan: Matrix aus Rollen und Phasen. Jede Zelle zeigt, ob eine Seite, eine Frage oder nichts die Rolle in dieser Phase abholt.
  // Die Daten kommen fertig vom Server (result.audience_matrix). Das Skript rechnet nichts nach (nur ältere Berichte ohne Zahlen je Rolle zählt es für die Kurzzeile aus den Zellen).
  // Jede Rolle ist ein details-Element, zu bei Start. In der Zelle stehen alle Fragen der Rolle und Phase, dahinter in Klammern die Seite (bestehende mit URL).
  // Das Hauptskript ruft window.CVZ_CS_AUDIENCE.build(result, el, jump) auf. jump(ref) öffnet die Seitenkarte (ref -1 ist die Conversion-Seite).
  // Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, fehlt nur die Ansicht.
  var STYLE_ID = 'cvz-cs-audience-styles';
  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung' };
  var STATE_LABELS = { seite: 'Seite im Plan', frage: 'Durch Frage abgedeckt', luecke: 'Prüfen', nicht_relevant: 'Noch nicht relevant' };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var line = 'var(--cvz-border, rgba(148,163,184,.25))';
    var css = [
      '.cvz-cs-audience{margin:0 0 16px;}',
      '.cvz-cs-aud-role{margin:0 0 12px;border:1px solid ' + line + ';border-radius:0;}',
      '.cvz-cs-aud-role>summary{list-style:none;display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px;cursor:pointer;padding:10px 14px;min-height:44px;box-sizing:border-box;font-weight:600;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-role>summary::-webkit-details-marker{display:none;}',
      '.cvz-cs-aud-role>summary::before{content:"\\25B8";flex-shrink:0;font-size:14px;}',
      '.cvz-cs-aud-role[open]>summary::before{content:"\\25BE";}',
      '.cvz-cs-aud-role>summary:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
      '.cvz-cs-aud-role-sub,.cvz-cs-aud-role-stat{font-weight:400;opacity:.8;}',
      '.cvz-cs-aud-cells{display:grid;grid-template-columns:minmax(0,1fr);gap:0;}',
      '.cvz-cs-aud-cell{padding:12px 14px;border-top:1px solid ' + line + ';min-width:0;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-phase{margin:0 0 2px;font-weight:700;}',
      '.cvz-cs-aud-state{margin:0 0 8px;opacity:.8;}',
      '.cvz-cs-aud-pages-label,.cvz-cs-aud-qs-label{margin:10px 0 4px;font-size:.85em;font-weight:600;text-transform:uppercase;letter-spacing:.04em;opacity:.7;}',
      '.cvz-cs-aud-pages,.cvz-cs-aud-qlist{margin:0;padding:0;}',
      '.cvz-cs-aud-pages{list-style:none;}',
      '.cvz-cs-aud-qlist{list-style:disc;padding-left:20px;}',
      '.cvz-cs-aud-cell--luecke{border-top:3px solid currentColor;}',
      '.cvz-cs-aud-cell--nicht_relevant{opacity:.6;}',
      '.cvz-cs-aud-q{margin:0 0 8px;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-q a{color:inherit;text-decoration:underline;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-beleg{display:block;font-size:.9em;opacity:.8;}',
      '.cvz-cs-aud-more{display:block;width:100%;min-height:44px;margin:6px 0 0;padding:6px 10px;text-align:left;font:inherit;color:inherit;background:transparent;border:1px solid ' + line + ';border-radius:0;cursor:pointer;box-sizing:border-box;}',
      '.cvz-cs-aud-more:focus-visible,.cvz-cs-aud-q a:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
      '.cvz-cs-aud-page{display:block;width:100%;min-height:44px;margin:4px 0 0;padding:6px 10px;text-align:left;font:inherit;color:inherit;background:transparent;border:1px solid ' + line + ';border-radius:0;cursor:pointer;overflow-wrap:anywhere;box-sizing:border-box;}',
      '.cvz-cs-aud-page:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  var MAX_QUESTIONS = 5;
  // Nur echte Web-Adressen werden zum Link. Alles andere bleibt Text oder entfällt.
  function safeUrl(u) { return typeof u === 'string' && /^https?:\/\//i.test(u.trim()) ? u.trim() : ''; }

  // Seite in Klammern hinter der Frage: neue Seite nur mit Titel, bestehende mit URL (ohne URL mit dem Wort "bestehend"), ohne Seite "ohne Seite".
  // Ältere Server liefern nur page_titles, dann gelten die Seiten als neu.
  function bracketNodes(q, el) {
    var links = Array.isArray(q.page_links) ? q.page_links
      : (Array.isArray(q.page_titles) ? q.page_titles : []).map(function (t) { return { title: t, status: 'neu', url: null }; });
    var out = [];
    if (links.length === 0) return ['ohne Seite'];
    links.forEach(function (l, i) {
      if (i > 0) out.push('; ');
      out.push(String(l.title || ''));
      if (l.status === 'bestehend') {
        out.push(', ');
        var url = safeUrl(l.url);
        out.push(url ? el('a', { href: url, target: '_blank', rel: 'noopener noreferrer' }, [url]) : 'bestehend');
      }
    });
    return out;
  }

  function buildQuestion(q, el) {
    var kids = [String(q.prompt || '') + ' ('].concat(bracketNodes(q, el), [')']);
    var stufe = Number(q.stufe);
    if (stufe >= 1 && stufe <= 3 && q.stufe_label) kids.push(el('span', { class: 'cvz-cs-aud-beleg' }, ['Beleg: ' + String(q.stufe_label)]));
    return el('li', { class: 'cvz-cs-aud-q', 'data-id': String(q.id || '') }, kids);
  }

  function roleStat(row) {
    var cells = Array.isArray(row.cells) ? row.cells : [];
    var has = typeof row.relevant === 'number' && typeof row.covered === 'number' && typeof row.gaps === 'number';
    var relevant = has ? row.relevant : cells.filter(function (c) { return c.state !== 'nicht_relevant'; }).length;
    var covered = has ? row.covered : cells.filter(function (c) { return c.state === 'seite' || c.state === 'frage'; }).length;
    var gaps = has ? row.gaps : cells.filter(function (c) { return c.state === 'luecke'; }).length;
    return covered + ' von ' + relevant + (relevant === 1 ? ' Phase' : ' Phasen') + ' abgedeckt' + (gaps > 0 ? ', ' + gaps + (gaps === 1 ? ' Lücke' : ' Lücken') : '');
  }

  function buildCell(cell, jump, el) {
    var state = STATE_LABELS[cell.state] ? cell.state : 'nicht_relevant';
    var kids = [
      el('p', { class: 'cvz-cs-aud-phase' }, [PHASE_LABELS[cell.phase] || String(cell.phase || '')]),
      el('p', { class: 'cvz-cs-aud-state' }, [STATE_LABELS[state]]),
    ];
    var pages = (Array.isArray(cell.pages) ? cell.pages : []).map(function (p) {
      var label = String(p.title || '') + (p.status === 'bestehend' ? ' (bestehend)' : '');
      var btn = el('button', { type: 'button', class: 'cvz-cs-aud-page' }, [label]);
      btn.addEventListener('click', function () { if (typeof jump === 'function') jump(p.ref); });
      return el('li', {}, [btn]);
    });
    if (pages.length > 0) {
      kids.push(el('p', { class: 'cvz-cs-aud-pages-label' }, ['Seiten']));
      kids.push(el('ul', { class: 'cvz-cs-aud-pages' }, pages));
    }
    var qs = (Array.isArray(cell.questions) ? cell.questions : []).map(function (q) { return buildQuestion(q, el); });
    qs.forEach(function (n, i) { if (i >= MAX_QUESTIONS) n.hidden = true; });
    if (qs.length > 0) {
      kids.push(el('p', { class: 'cvz-cs-aud-qs-label' }, ['Fragen (' + qs.length + ')']));
      kids.push(el('ul', { class: 'cvz-cs-aud-qlist' }, qs));
    }
    if (qs.length > MAX_QUESTIONS) {
      var more = el('button', { type: 'button', class: 'cvz-cs-aud-more' }, ['Alle ' + qs.length + ' Fragen zeigen']);
      more.addEventListener('click', function () {
        qs.forEach(function (n) { n.hidden = false; });
        if (more.parentNode) more.parentNode.removeChild(more);
      });
      kids.push(more);
    }
    return el('div', { class: 'cvz-cs-aud-cell cvz-cs-aud-cell--' + state, role: 'listitem' }, kids);
  }

  function build(result, el, jump) {
    var m = result && result.audience_matrix;
    var rows = m && Array.isArray(m.rows) ? m.rows : [];
    if (rows.length === 0 || typeof el !== 'function') return [];
    injectStyles();
    var gaps = Number(m.gaps) || 0;
    var intro = gaps > 0
      ? gaps + (gaps === 1 ? ' Zelle ist' : ' Zellen sind') + ' zum Prüfen markiert: Die Rolle ist in dieser Phase schon dabei, aber keine Seite und keine Frage deckt sie ab.'
      : 'Jede Rolle ist ab ihrer Einstiegsphase durch eine Seite oder Frage abgedeckt.';
    var kids = [el('p', { class: 'cvz-cs-hint' }, [intro])];
    rows.forEach(function (row) {
      var sub = row.einstiegsphase && PHASE_LABELS[row.einstiegsphase] ? ' (ab ' + PHASE_LABELS[row.einstiegsphase] + ')' : '';
      kids.push(el('details', { class: 'cvz-cs-aud-role' }, [
        el('summary', {}, [
          el('span', {}, [String(row.rolle || '')]),
          el('span', { class: 'cvz-cs-aud-role-sub' }, [sub]),
          el('span', { class: 'cvz-cs-aud-role-stat' }, [roleStat(row)]),
        ]),
        el('div', { class: 'cvz-cs-aud-cells', role: 'list', 'aria-label': 'Phasen für ' + String(row.rolle || '') },
          (Array.isArray(row.cells) ? row.cells : []).map(function (c) { return buildCell(c, jump, el); })),
      ]));
    });
    return [el('div', { class: 'cvz-cs-audience' }, kids)];
  }

  window.CVZ_CS_AUDIENCE = { build: build };
})();
