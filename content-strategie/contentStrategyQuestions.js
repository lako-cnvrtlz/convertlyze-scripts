(function () {
  'use strict';
  // Block "Fragen" im Content-Plan: welche Fragen der Zielgruppe es gibt, wie belegt sie sind und welche Seite sie beantwortet.
  // Die Daten kommen fertig vom Server (result.question_coverage, Fragen ohne Seite zuerst). Das Skript rechnet nichts nach.
  // Das Hauptskript ruft window.CVZ_CS_QUESTIONS.build(result, el) auf und hängt das Ergebnis (leer oder ein Element) an den Plan.
  // Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, fehlt nur der Block.
  var STYLE_ID = 'cvz-cs-questions-styles';
  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung', discovery: 'Entdeckung' };

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-cs-questions{margin:16px 0;border:1px solid var(--cvz-border, rgba(148,163,184,.25));border-radius:0;}',
      '.cvz-cs-questions>summary{list-style:none;display:flex;align-items:center;gap:8px;cursor:pointer;padding:12px 14px;font-weight:600;min-height:44px;box-sizing:border-box;}',
      '.cvz-cs-questions>summary::-webkit-details-marker{display:none;}',
      '.cvz-cs-questions>summary::before{content:"\\25B8";flex-shrink:0;font-size:14px;}',
      '.cvz-cs-questions[open]>summary::before{content:"\\25BE";}',
      '.cvz-cs-questions>summary:focus-visible{outline:2px solid currentColor;outline-offset:2px;}',
      '.cvz-cs-questions-intro{margin:0;padding:0 14px 10px;}',
      '.cvz-cs-questions-list{display:flex;flex-direction:column;gap:0;}',
      '.cvz-cs-question{padding:10px 14px;border-top:1px solid var(--cvz-border, rgba(148,163,184,.25));}',
      '.cvz-cs-question-text{margin:0 0 4px;font-weight:600;overflow-wrap:anywhere;}',
      '.cvz-cs-question-meta{margin:0;font-size:.9em;opacity:.8;overflow-wrap:anywhere;}',
      '.cvz-cs-question-page{margin:4px 0 0;overflow-wrap:anywhere;}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function pageText(row, pages) {
    var titles = [];
    (Array.isArray(row.pages) ? row.pages : []).forEach(function (i) {
      var p = pages[i];
      if (p && typeof p.topic === 'string' && p.topic) titles.push(p.topic);
    });
    return titles;
  }

  function build(result, el) {
    var cov = result && result.question_coverage;
    var rows = cov && Array.isArray(cov.rows) ? cov.rows : [];
    if (rows.length === 0 || typeof el !== 'function') return [];
    // Mit Matrix stehen die Fragen in den Zellen. Hier bleiben nur die, die in keiner Zelle stehen können ("Weitere Fragen").
    // Ohne Matrix (Solo-Zielgruppe, ältere Berichte) zeigt der Block wie bisher alle Fragen.
    var matrix = result && result.audience_matrix;
    var withMatrix = !!(matrix && Array.isArray(matrix.rows) && matrix.rows.length > 0);
    if (withMatrix) {
      var ids = Array.isArray(matrix.unplaced) ? matrix.unplaced : [];
      rows = rows.filter(function (r) { return ids.indexOf(r.id) !== -1; });
      if (rows.length === 0) return [];
    }
    injectStyles();
    var pages = Array.isArray(result.supporting_pages) ? result.supporting_pages : [];
    var open = Number(cov.unanswered) || 0;
    var items = rows.map(function (row) {
      var titles = pageText(row, pages);
      var phase = row.phase ? (PHASE_LABELS[row.phase] || String(row.phase)) : 'ohne Phase';
      var meta = [phase, row.role || 'ohne Rolle', String(row.stufe_label || '')].filter(Boolean).join(' | ');
      var pageLine = titles.length
        ? 'Seite: ' + titles.join(', ')
        : 'Keine Seite im Plan';
      return el('div', { class: 'cvz-cs-question', role: 'listitem' }, [
        el('p', { class: 'cvz-cs-question-text' }, [String(row.prompt || '')]),
        el('p', { class: 'cvz-cs-question-meta' }, [meta]),
        el('p', { class: 'cvz-cs-question-page' }, [pageLine]),
      ]);
    });
    var summaryText = withMatrix ? 'Weitere Fragen (' + rows.length + ')' : 'Fragen (' + open + ' von ' + rows.length + ' ohne Seite im Plan)';
    var box = el('details', { class: 'cvz-cs-questions' }, [
      el('summary', {}, [summaryText]),
      el('p', { class: 'cvz-cs-questions-intro cvz-cs-hint' }, [withMatrix ? 'Diese Fragen stehen in keiner Zelle der Matrix, weil ihnen die Rolle oder eine Phase der Matrix fehlt. Der Beleg zeigt, wie sicher die Nachfrage nach der Frage ist.' : 'Fragen ohne Seite stehen oben. Der Beleg zeigt, wie sicher die Nachfrage nach der Frage ist.']),
      el('div', { class: 'cvz-cs-questions-list', role: 'list', 'aria-label': 'Fragen der Zielgruppe' }, items),
    ]);
    return [box];
  }

  window.CVZ_CS_QUESTIONS = { build: build };
})();
