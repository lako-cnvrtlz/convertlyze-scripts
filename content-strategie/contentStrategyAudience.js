(function () {
  'use strict';
  // Ansicht "Zielgruppen" im Content-Plan: Matrix aus Rollen und Phasen. Jede Zelle zeigt, ob eine Seite, eine Frage oder nichts die Rolle in dieser Phase abholt.
  // Die Daten kommen fertig vom Server (result.audience_matrix). Das Skript rechnet nichts nach.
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
      '.cvz-cs-aud-role-head{margin:0;padding:10px 14px;font-weight:600;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-role-sub{font-weight:400;opacity:.8;}',
      '.cvz-cs-aud-cells{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:0;}',
      '.cvz-cs-aud-cell{padding:10px 14px;border-top:1px solid ' + line + ';border-left:1px solid ' + line + ';min-width:0;overflow-wrap:anywhere;}',
      '.cvz-cs-aud-cell:first-child{border-left:0;}',
      '.cvz-cs-aud-phase{margin:0 0 4px;font-size:.9em;opacity:.8;}',
      '.cvz-cs-aud-state{margin:0 0 4px;font-weight:600;}',
      '.cvz-cs-aud-cell--luecke{border-top:3px solid currentColor;}',
      '.cvz-cs-aud-cell--nicht_relevant{opacity:.6;}',
      '.cvz-cs-aud-line{margin:4px 0 0;}',
      '.cvz-cs-aud-page{display:block;width:100%;min-height:44px;margin:4px 0 0;padding:6px 10px;text-align:left;font:inherit;color:inherit;background:transparent;border:1px solid ' + line + ';border-radius:0;cursor:pointer;overflow-wrap:anywhere;box-sizing:border-box;}',
      '.cvz-cs-aud-page:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
      '@media (max-width:640px){.cvz-cs-aud-cells{grid-template-columns:minmax(0,1fr);}.cvz-cs-aud-cell{border-left:0;}}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function buildCell(cell, jump, el) {
    var state = STATE_LABELS[cell.state] ? cell.state : 'nicht_relevant';
    var kids = [
      el('p', { class: 'cvz-cs-aud-phase' }, [PHASE_LABELS[cell.phase] || String(cell.phase || '')]),
      el('p', { class: 'cvz-cs-aud-state' }, [STATE_LABELS[state]]),
    ];
    (Array.isArray(cell.pages) ? cell.pages : []).forEach(function (p) {
      var label = String(p.title || '') + (p.status === 'bestehend' ? ' (bestehend)' : '');
      var btn = el('button', { type: 'button', class: 'cvz-cs-aud-page' }, [label]);
      btn.addEventListener('click', function () { if (typeof jump === 'function') jump(p.ref); });
      kids.push(btn);
    });
    (Array.isArray(cell.questions) ? cell.questions : []).forEach(function (q) {
      kids.push(el('p', { class: 'cvz-cs-aud-line' }, ['Frage: ' + String(q.prompt || '')]));
    });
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
      kids.push(el('div', { class: 'cvz-cs-aud-role' }, [
        el('p', { class: 'cvz-cs-aud-role-head' }, [String(row.rolle || ''), el('span', { class: 'cvz-cs-aud-role-sub' }, [sub])]),
        el('div', { class: 'cvz-cs-aud-cells', role: 'list', 'aria-label': 'Phasen für ' + String(row.rolle || '') },
          (Array.isArray(row.cells) ? row.cells : []).map(function (c) { return buildCell(c, jump, el); })),
      ]));
    });
    return [el('div', { class: 'cvz-cs-audience' }, kids)];
  }

  window.CVZ_CS_AUDIENCE = { build: build };
})();
