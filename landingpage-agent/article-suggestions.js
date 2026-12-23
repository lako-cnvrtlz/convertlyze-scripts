/**
 * Vorschläge für fehlende Inhalte im Tab "Offene Punkte" (Wissensartikel).
 *
 * Einbindung (Webflow, Seite des Aufbau-Assistenten), NACH app.js:
 *   <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT-HASH>/landingpage-agent/article-suggestions.js"></script>
 *
 * Nutzt aus app.js: cvzRenderLpQuestions, cvzLpPoints, cvzState, cvzAuthHeaders, cvzUserId,
 * cvzSendMessage, cvzIsSending, cvzSetPreviewTab, API_BASE. Element: #cvz-interview-body.
 * Fehlt die Datei, läuft der Assistent wie bisher, nur ohne Vorschläge.
 */
(function () {
  'use strict';
  if (window._cvzArticleSuggestionsInit) return;
  window._cvzArticleSuggestionsInit = true;

  var BLOCK_ID = 'cvz-suggestions';
  var KIND_LABELS = { ueblich: 'Üblich', luecke: 'Lücke', neuer_ansatz: 'Neuer Ansatz' };
  var APPLY_MESSAGE = 'Bitte arbeite die Vorschläge ein, die ich im Tab "Offene Punkte" übernommen habe, und erzeuge eine neue Version.';

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function button(id, decision, label) {
    return '<button type="button" class="cvz-btn-secondary" data-cvz-sug="' + esc(id) + '" data-cvz-decision="' + decision + '">' + label + '</button>';
  }

  function render(list) {
    var visible = (Array.isArray(list) ? list : []).filter(function (s) { return s.decision !== 'abgelehnt'; });
    if (visible.length === 0) return '';
    var items = visible.map(function (s) {
      var taken = s.decision === 'uebernommen';
      return '<div class="cvz-iv-item' + (taken ? ' answered' : '') + '">' +
        '<div class="cvz-iv-head"><span class="cvz-iv-badge">' + esc(KIND_LABELS[s.kind] || 'Vorschlag') + '</span>' +
        (taken ? '<span class="cvz-iv-badge ok">Übernommen</span>' : '') + '</div>' +
        '<div class="cvz-iv-question">' + esc(s.title) + '</div>' +
        '<div class="cvz-iv-why">' + esc(s.benefit) + '</div>' +
        '<div class="cvz-iv-why">Grundlage: ' + esc(s.basis) + '</div>' +
        '<div class="cvz-iv-actions">' +
        (taken ? button(s.id, 'offen', 'Zurücknehmen') : button(s.id, 'uebernommen', 'Übernehmen') + button(s.id, 'abgelehnt', 'Ablehnen')) +
        '</div></div>';
    }).join('');
    var apply = visible.some(function (s) { return s.decision === 'uebernommen'; })
      ? '<div class="cvz-iv-toolbar"><button type="button" class="cvz-btn-secondary" data-cvz-apply="1">Übernommene Vorschläge einarbeiten</button></div>'
      : '';
    return '<h4 class="cvz-cl-title">Vorschläge für zusätzliche Inhalte</h4>' +
      '<p class="cvz-hint">Freiwillig. Nichts davon steht im Artikel, bevor du es übernimmst und einarbeiten lässt.</p>' +
      items + apply + '<p class="cvz-iv-msg" id="cvz-sug-msg" role="status"></p>';
  }

  window.CVZArticleSuggestions = { render: render };
  if (typeof document === 'undefined') return;

  function show() {
    var body = document.getElementById('cvz-interview-body');
    if (!body || cvzState.page_type === 'pillar') return;
    var old = document.getElementById(BLOCK_ID);
    if (old) old.remove();
    var html = render(cvzLpPoints.suggestions);
    if (!html) return;
    var block = document.createElement('div');
    block.id = BLOCK_ID;
    block.innerHTML = html;
    body.appendChild(block);
  }

  function setMessage(text) {
    var el = document.getElementById('cvz-sug-msg');
    if (el) { el.textContent = text; el.classList.add('bad'); }
  }

  async function decide(btn) {
    var decision = btn.getAttribute('data-cvz-decision');
    if (decision === 'abgelehnt' && !window.confirm('Der Vorschlag kommt danach nicht wieder. Ablehnen?')) return;
    var projectId = cvzState.page_project_id;
    btn.disabled = true;
    try {
      var res = await fetch(API_BASE + '/api/page-agent/open-points/suggestion', {
        method: 'POST', headers: cvzAuthHeaders(),
        body: JSON.stringify({ user_id: cvzUserId(), page_project_id: projectId, suggestion_id: btn.getAttribute('data-cvz-sug'), decision: decision })
      });
      var data = await res.json().catch(function () { return {}; });
      if (!res.ok) { btn.disabled = false; setMessage(data.error || 'Speichern fehlgeschlagen.'); return; }
      if (projectId !== cvzState.page_project_id) return;
      cvzLpPoints.suggestions = data.suggestions;
      show();
    } catch (e) {
      console.error('Entscheidung konnte nicht gespeichert werden:', e);
      btn.disabled = false;
      setMessage('Speichern fehlgeschlagen. Bitte erneut versuchen.');
    }
  }

  if (typeof window.cvzRenderLpQuestions !== 'function') {
    console.warn('article-suggestions.js muss nach app.js eingebunden werden.');
    return;
  }
  var original = window.cvzRenderLpQuestions;
  window.cvzRenderLpQuestions = function () {
    original.apply(this, arguments);
    show();
  };

  document.addEventListener('click', function (event) {
    var btn = event.target && event.target.closest ? event.target.closest('[data-cvz-sug], [data-cvz-apply]') : null;
    if (!btn) return;
    if (btn.hasAttribute('data-cvz-apply')) {
      if (cvzIsSending) return;
      cvzSetPreviewTab('preview');
      cvzSendMessage(APPLY_MESSAGE);
      return;
    }
    decide(btn);
  });
})();
