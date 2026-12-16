/**
 * Convertlyze - Prompts prüfen und bestätigen (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/prompt-review.js
 *
 * Zweck (SPEC-028): Nach dem Anlegen eines Themas erstellt das System die Prompts. Der Nutzer prüft sie,
 * bearbeitet, entfernt oder ergänzt eigene und bestätigt. Erst dann startet die erste Messung.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/prompt-review.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft das Modul beim Anlegen und auf der Themenseite auf.
 * Fehlt dieses Skript, legt der Tracker Themen wie bisher ohne Prüfschritt an (Feld review_prompts bleibt aus).
 *
 * Formulierungen (SPEC-035, Story 5): Unter jeder Kernfrage steht eingerückt ihre Formulierung "mit Kontext" mit
 * Bearbeiten und Löschen, ohne Formulierung ein Knopf zum Ergänzen. Prüfen (15 bis 40 Wörter, Markenregel) und
 * Versionieren macht der Server (/prompts/{id}/frames).
 *
 * Eigene Kernfragen (SPEC-044): Das Formular hat ein optionales Feld "Formulierung mit Kontext". Das Skript legt zuerst die
 * Kernfrage an und danach, wenn das Feld gefüllt ist, die Formulierung über dieselbe Route wie das Nachtragen. Scheitert der
 * zweite Aufruf, bleibt die Kernfrage stehen. Dasselbe Feld gibt es im Formular des fertigen Themas (der Tracker ruft
 * frameFieldHtml und afterManualCreate auf).
 *
 * Die Zählung, die Mindestzahl, die Zielzahl und der Sperrtext kommen vom Server (GET /topics/{id}/prompts/review).
 * Dieses Skript zeigt an, sendet Änderungen und rechnet nichts selbst, außer dem Hinweis "Einstieg wird vorgezogen".
 */
(function () {
  'use strict';
  if (window._cvzPromptReviewInit) return;
  window._cvzPromptReviewInit = true;

  // Konfiguration
  var STATUS_PREPARING = 'preparing';
  var STATUS_REVIEW = 'prompts_review';
  var STATUS_ERROR = 'prep_error';
  var PHASES = ['exploration', 'evaluation', 'comparison', 'decision'];
  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung' };
  var PROMPT_MAX_CHARS = 400;
  var FRAME_HINT = 'Optional. 15 bis 40 Wörter: zuerst Rolle oder Situation, dann die Frage. Ohne Eintrag messen wir die Kernfrage nur in der Hauptformulierung.';
  var WHY_TITLE = 'Warum zwei Formulierungen?';
  var WHY_TEXT = 'Jede Kernfrage messen wir zweimal: einmal in der Hauptformulierung und einmal mit vorangestellter Rolle oder Situation (Kontext). ' +
    'So siehst du, ob du auch genannt wirst, wenn die KI weiß, wer fragt. Du musst nichts ändern. ' +
    'Prüfe nur, ob die Formulierung mit Kontext zu deiner Rolle passt, und passe sie sonst an.';
  var FRAME_FIELD_LABEL = 'Formulierung mit Kontext (optional)';
  var COLOR_WARN = 'var(--cvz-amber,#c98e2a)';
  var COLOR_BLOCKED = 'var(--cvz-red,#de5b50)';
  var COMPANY_NAME_NOTE = 'Nenne in Prompts keine Unternehmensnamen. Wer die Marke schon in der Frage nennt, ' +
    'belegt damit kaum, dass die KI sie von sich aus empfiehlt.';
  var STATUS_INFO = {
    preparing: { label: 'Prompts werden erstellt', className: 'cvz-status-collecting' },
    prompts_review: { label: 'Prompts bestätigen', className: 'cvz-status-queued' },
    prep_error: { label: 'Fehler bei den Prompts', className: 'cvz-status-error' },
  };
  var LIST_HINTS = {
    preparing: 'Die Prompts werden erstellt. Das dauert meist 2 bis 4 Minuten.',
    prompts_review: 'Prompts bestätigen, damit die Messung startet.',
    prep_error: 'Die Prompts konnten nicht erstellt werden. Öffne das Thema und versuche es erneut.',
  };

  var STALE_MS = 30000;
  var deps = {};
  var cache = {};
  var ready = false;

  function isReviewStatus(status) {
    return status === STATUS_PREPARING || status === STATUS_REVIEW || status === STATUS_ERROR;
  }
  function statusInfo(status) { return STATUS_INFO[status] || null; }
  function listHint(status) { return LIST_HINTS[status] || null; }

  // "7 von 24 Plätzen belegt" aus dem Budget des Servers
  function budgetText(budget) {
    if (!budget) return '';
    return budget.aktiv_gesamt + ' von ' + budget.max_gesamt + ' Prompt-Plätzen belegt';
  }

  // Liegt die gewählte Phase vor dem Einstieg der Rolle? Dann {name, entry}, sonst null.
  function entryMoveInfo(roles, roleId, phase) {
    if (!roleId || PHASES.indexOf(phase) === -1) return null;
    var role = (roles || []).filter(function (r) { return r.role_id === roleId; })[0];
    if (!role || PHASES.indexOf(role.einstiegsphase) === -1) return null;
    return PHASES.indexOf(phase) < PHASES.indexOf(role.einstiegsphase) ? { name: role.rolle || '', entry: role.einstiegsphase } : null;
  }
  function phaseOptionLabel(roles, roleId, phase) {
    var label = PHASE_LABELS[phase] || phase;
    return entryMoveInfo(roles, roleId, phase) ? label + ' (Einstieg wird vorgezogen)' : label;
  }
  function entryMoveText(info, phase) {
    return 'Die Rolle „' + info.name + '“ steigt bisher erst in der Phase ' + (PHASE_LABELS[info.entry] || info.entry) + ' ein. ' +
      'Mit diesem Prompt wird ihr Einstieg auf ' + (PHASE_LABELS[phase] || phase) + ' vorgezogen. Unter Journey wird die Rolle dann ab dort gemessen. ' +
      'Möchtest du das?';
  }

  // Der Tracker übergibt seine Funktionen: apiFetch, escapeHtml, showConfirm, showAlert, render, state, loadTopics,
  // loadTopicUsage, purgeTopicCaches, maybeStartPolling, openTopicDetail.
  function init(d) {
    deps = d || {};
    ready = true;
  }

  // Knopf in der Themenliste: im Prüfschritt nur "Verwerfen" (löscht über den bestehenden Lösch-Ablauf des Trackers).
  function listAction(topic, busy) {
    if (topic.status === STATUS_PREPARING) return '';
    return '<button type="button" class="cvz-delete-topic-btn" data-cvz-delete-topic="' + esc(topic.id) + '"' + (busy ? ' disabled' : '') + '>' +
      (busy ? 'Wird verworfen \u2026' : 'Verwerfen') + '</button>';
  }

  // Nach "Bestätigen" oder "Erneut versuchen": Themen neu laden, Polling starten, Thema neu öffnen.
  // Mit dem Prüfschritt startet der Gratis-Test erst bei der Bestätigung; dann geht trial_start an GTM.
  async function afterStep(topicId, startsTrial) {
    var usage = deps.state && deps.state.topicUsage;
    var trialWasAvailable = !!(startsTrial && usage && usage.trial && usage.trial.state === 'available');
    reset(topicId);
    await deps.loadTopics();
    deps.purgeTopicCaches(topicId);
    try { await deps.loadTopicUsage(); } catch (e) { /* Anzeige der Plätze ist nachrangig */ }
    if (trialWasAvailable) {
      try { window.dataLayer = window.dataLayer || []; window.dataLayer.push({ event: 'trial_start', plan: 'tracker' }); } catch (e) { /* Tracking darf nie blockieren */ }
    }
    deps.maybeStartPolling();
    await deps.openTopicDetail(topicId, false);
    scrollToRunStatus(0);
  }

  // Nach dem Bestätigen steht der Statusbereich des Erstlaufs oft weit unter dem sichtbaren Bereich, weil vorher der lange Prüfschritt
  // dort stand. Ein Sprung bringt ihn ins Bild (SPEC-050, AK-19). Ohne Statusbereich (z. B. nach "Erneut versuchen") passiert nichts.
  // Das Zeichnen kann kurz nach openTopicDetail noch laufen, deshalb ein zweiter Versuch.
  function scrollToRunStatus(attempt) {
    var el = document.querySelector('[data-cvz-run-status]');
    if (!el) { if (attempt < 1) setTimeout(function () { scrollToRunStatus(attempt + 1); }, 150); return; }
    var top = el.getBoundingClientRect().top;
    if (top < 0 || top > window.innerHeight * 0.5) window.scrollTo({ top: Math.max(0, window.pageYOffset + top - 96), behavior: 'auto' });
  }
  function reset(topicId) { delete cache[topicId]; }
  function esc(s) { return deps.escapeHtml ? deps.escapeHtml(s) : String(s == null ? '' : s); }
  function redraw() { if (deps.render) deps.render(); }
  function errText(e, fallback) { return (e && e.message) || fallback; }

  function entry(topicId) {
    if (!cache[topicId]) cache[topicId] = { data: null, loading: false, loadFailed: false, busy: false, editId: null, editText: '', draft: { text: '', phase: 'exploration', role: '', frame: '' }, frameEdit: null };
    return cache[topicId];
  }

  async function load(topicId) {
    var c = entry(topicId);
    if (c.loading) return;
    c.loading = true;
    try {
      c.data = await deps.apiFetch('/topics/' + topicId + '/prompts/review');
      c.loadedAt = Date.now();
      c.loadFailed = false;
    } catch (e) {
      console.error('[CVZ Prompt-Review] Laden fehlgeschlagen:', e);
      c.loadFailed = true;
    }
    c.loading = false;
    redraw();
  }

  async function run(topicId, fn, failText) {
    var c = entry(topicId);
    if (c.busy) return;
    c.busy = true;
    redraw();
    try {
      await fn();
    } catch (e) {
      console.error('[CVZ Prompt-Review]', failText, e);
      if (deps.showAlert) await deps.showAlert(failText + ': ' + errText(e, 'Unbekannter Fehler'));
    }
    c.busy = false;
    delete c.data;
    c.data = null;
    load(topicId);
  }

  // Formulierung "mit Kontext" zu einer gerade angelegten Kernfrage. Gibt true zurück, wenn nichts zu tun war oder es
  // geklappt hat. Bei einem Fehler bleibt die Kernfrage bestehen, der Nutzer sieht den Grund und kann nachtragen.
  async function createFrameFor(topicId, promptId, text) {
    text = (text || '').trim();
    if (!text || !promptId) return true;
    try {
      await deps.apiFetch('/topics/' + topicId + '/prompts/' + promptId + '/frames', { method: 'POST', body: { frame_text: text } });
      return true;
    } catch (e) {
      console.error('[CVZ Prompt-Review] Formulierung konnte nicht angelegt werden:', e);
      if (deps.showAlert) {
        await deps.showAlert('Die Kernfrage ist angelegt. Die Formulierung mit Kontext wurde nicht gespeichert: ' +
          errText(e, 'Unbekannter Fehler') + ' Du kannst sie unter der Kernfrage ergänzen.');
      }
      return false;
    }
  }

  // Formular des fertigen Themas (im Tracker): der Entwurf liegt hier im Modul, damit der Tracker nicht wächst.
  var trackerFrameDraft = '';
  function frameFieldHtml() {
    return '<label class="cvz-status-hint" for="cvz-manual-prompt-frame" style="display:block;">' + esc(FRAME_FIELD_LABEL) + '</label>' +
      '<textarea id="cvz-manual-prompt-frame" class="cvz-changelog-input" rows="2" data-pr-tracker-frame>' + esc(trackerFrameDraft) + '</textarea>' +
      '<p class="cvz-status-hint">' + esc(FRAME_HINT) + '</p>';
  }
  async function afterManualCreate(topicId, response) {
    var text = trackerFrameDraft;
    trackerFrameDraft = '';
    if (!ready) return;
    await createFrameFor(topicId, response && response.prompt_id, text);
  }
  document.addEventListener('input', function (ev) {
    if (ev.target && ev.target.hasAttribute && ev.target.hasAttribute('data-pr-tracker-frame')) trackerFrameDraft = ev.target.value;
  });

  async function addPrompt(topicId) {
    var c = entry(topicId), d = c.draft, text = (d.text || '').trim();
    var errs = draftErrors(c);
    if (errs) {
      c.formErrors = errs;
      redraw();
      setTimeout(function () { var bad = document.querySelector('[data-pr-form] [aria-invalid="true"]'); if (bad) bad.focus(); }, 0);
      return;
    }
    c.formErrors = null;
    var roles = c.data ? c.data.roles : [];
    var info = entryMoveInfo(roles, d.role, d.phase);
    var move = false;
    if (info) {
      var ok = await deps.showConfirm(entryMoveText(info, d.phase), { title: 'Einstieg der Rolle vorziehen?', confirmLabel: 'Ja, vorziehen' });
      if (!ok) return;
      move = true;
    }
    await run(topicId, async function () {
      var body = { prompt_text: text, messymiddle_phase: d.phase, role_id: d.role || null, move_entry_phase: move, force: false };
      var created = null;
      try {
        created = await deps.apiFetch('/topics/' + topicId + '/prompts', { method: 'POST', body: body });
      } catch (e) {
        if (e.status === 422 && /Rolle/.test(e.message || '')) throw e;
        if (e.status === 422 && deps.showConfirm) {
          var force = await deps.showConfirm(errText(e, 'Der Prompt wirkt wie ein reines Stichwort.') + ' Trotzdem speichern?');
          if (!force) return;
          body.force = true;
          created = await deps.apiFetch('/topics/' + topicId + '/prompts', { method: 'POST', body: body });
        } else {
          throw e;
        }
      }
      c.draft.text = '';
      var frameText = c.draft.frame;
      c.draft.frame = '';
      await createFrameFor(topicId, created && created.prompt_id, frameText);
    }, 'Prompt konnte nicht angelegt werden');
  }

  async function saveEdit(topicId) {
    var c = entry(topicId), text = (c.editText || '').trim(), id = c.editId;
    if (!id || !text) return;
    await run(topicId, async function () {
      var body = { prompt_text: text, force: false };
      try {
        await deps.apiFetch('/topics/' + topicId + '/prompts/' + id + '/text', { method: 'PATCH', body: body });
      } catch (e) {
        if (e.status === 422) {
          var force = await deps.showConfirm(errText(e, 'Der Prompt wirkt wie ein reines Stichwort.') + ' Trotzdem speichern?');
          if (!force) return;
          body.force = true;
          await deps.apiFetch('/topics/' + topicId + '/prompts/' + id + '/text', { method: 'PATCH', body: body });
        } else {
          throw e;
        }
      }
      c.editId = null;
    }, 'Prompt konnte nicht gespeichert werden');
  }

  function findPrompt(c, promptId) {
    var found = null;
    ((c.data && c.data.phases) || []).forEach(function (ph) { ph.prompts.forEach(function (p) { if (p.id === promptId) found = p; }); });
    return found;
  }

  async function saveFrame(topicId) {
    var c = entry(topicId), fe = c.frameEdit, text = fe ? (fe.text || '').trim() : '';
    if (!fe || !text) return;
    var base = '/topics/' + topicId + '/prompts/' + fe.promptId + '/frames';
    await run(topicId, async function () {
      if (fe.frameId) await deps.apiFetch(base + '/' + fe.frameId, { method: 'PATCH', body: { frame_text: text } });
      else await deps.apiFetch(base, { method: 'POST', body: { frame_text: text } });
      c.frameEdit = null;
    }, 'Formulierung konnte nicht gespeichert werden');
  }

  async function removeFrame(topicId, promptId) {
    var p = findPrompt(entry(topicId), promptId);
    if (!p || !p.frame) return;
    var ok = await deps.showConfirm('Diese Formulierung mit Kontext löschen? Die Frage wird dann nur noch in der Hauptformulierung gemessen.',
      { title: 'Formulierung löschen?', confirmLabel: 'Löschen' });
    if (!ok) return;
    await run(topicId, function () {
      return deps.apiFetch('/topics/' + topicId + '/prompts/' + promptId + '/frames/' + p.frame.id, { method: 'DELETE' });
    }, 'Formulierung konnte nicht gelöscht werden');
  }

  async function removePrompt(topicId, id) {
    var ok = await deps.showConfirm('Diesen Prompt entfernen? Er wird nicht gemessen und der Platz wird wieder frei.', { title: 'Prompt entfernen?', confirmLabel: 'Entfernen' });
    if (!ok) return;
    await run(topicId, function () {
      return deps.apiFetch('/topics/' + topicId + '/prompts/' + id + '/deactivate', { method: 'PATCH' });
    }, 'Prompt konnte nicht entfernt werden');
  }

  async function confirmPrompts(topicId) {
    var c = entry(topicId);
    if (c.busy) return;
    c.busy = true;
    c.confirmError = null;
    redraw();
    try {
      await deps.apiFetch('/topics/' + topicId + '/prompts/confirm', { method: 'POST' });
      await afterStep(topicId, true);
      return;
    } catch (e) {
      console.error('[CVZ Prompt-Review] Bestätigen fehlgeschlagen:', e);
      // Die Meldung steht direkt am Hauptknopf, der Prüfschritt bleibt mit allen Eingaben offen (SPEC-050, AK-22).
      c.confirmError = 'Die Prompts konnten nicht bestätigt werden: ' + errText(e, 'Unbekannter Fehler');
    }
    c.busy = false;
    redraw();
    setTimeout(function () { var m = document.querySelector('[data-pr-confirm-error]'); if (m && m.scrollIntoView) m.scrollIntoView({ block: 'nearest' }); }, 0);
  }

  async function retryPrepare(topicId) {
    var c = entry(topicId);
    if (c.busy) return;
    c.busy = true;
    redraw();
    try {
      await deps.apiFetch('/topics/' + topicId + '/prompts/prepare', { method: 'POST' });
      await afterStep(topicId, false);
      return;
    } catch (e) {
      console.error('[CVZ Prompt-Review] Neustart der Vorbereitung fehlgeschlagen:', e);
      if (deps.showAlert) await deps.showAlert('Es konnte nicht neu gestartet werden: ' + errText(e, 'Unbekannter Fehler'));
    }
    c.busy = false;
    c.data = null;
    load(topicId);
  }

  // Eigene Schriftgrößen des Prüfschritts: Überschrift, Standardtext, Hilfetext. Mehr gibt es hier nicht (SPEC-050, AK-11).
  function addPanelStyle() {
    if (document.getElementById('cvz-pr-style')) return;
    var style = document.createElement('style');
    style.id = 'cvz-pr-style';
    style.textContent =
      '.cvz-pr-panel { display: flex; flex-direction: column; gap: 16px; padding: 20px 24px; }' +
      '.cvz-pr-title { font-size: 20px; margin: 0; color: var(--cvz-text); }' +
      '.cvz-pr-text, .cvz-pr-label, .cvz-pr-item { font-size: 15px; line-height: 1.5; margin: 0; color: var(--cvz-text); }' +
      '.cvz-pr-phase { font-size: 15px; font-weight: 600; margin: 8px 0 0; color: var(--cvz-text); }' +
      '.cvz-pr-hint { font-size: 13px; line-height: 1.5; margin: 0; color: var(--cvz-text-muted); }' +
      '.cvz-pr-error { font-size: 13px; line-height: 1.5; margin: 0; color: ' + COLOR_BLOCKED + '; }' +
      '.cvz-pr-list { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 12px; }' +
      '.cvz-pr-item { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }' +
      '.cvz-pr-form, .cvz-pr-actions { display: flex; flex-direction: column; gap: 12px; }' +
      '.cvz-pr-field { display: flex; flex-direction: column; gap: 4px; }' +
      '.cvz-pr-field .cvz-create-input { width: 100%; box-sizing: border-box; }' +
      '.cvz-pr-actions { gap: 8px; align-items: flex-start; }' +
      '.cvz-pr-why { border-top: 1px solid var(--cvz-border); border-bottom: 1px solid var(--cvz-border); padding: 8px 0; }' +
      '.cvz-pr-why-toggle { cursor: pointer; font-size: 15px; font-weight: 600; color: var(--cvz-teal); list-style: none; }' +
      '.cvz-pr-why-toggle::-webkit-details-marker { display: none; }' +
      '.cvz-pr-why-toggle::before { content: "\u25B8  "; }' +
      '.cvz-pr-why[open] > .cvz-pr-why-toggle::before { content: "\u25BE  "; }' +
      '.cvz-pr-why .cvz-pr-text { margin-top: 8px; }' +
      '@media (max-width: 480px) { .cvz-pr-panel { padding: 16px; } }';
    document.head.appendChild(style);
  }

  function card(html, panel) {
    var el = document.createElement('div');
    el.className = panel ? 'cvz-card cvz-pr-panel' : 'cvz-card cvz-collecting-banner';
    el.setAttribute('data-cvz-prompt-review', '');
    el.innerHTML = html;
    return el;
  }

  async function changeRole(topicId, promptId, roleId) {
    var c = entry(topicId), roles = c.data ? c.data.roles : [], phaseKey = null;
    c.data.phases.forEach(function (ph) { ph.prompts.forEach(function (p) { if (p.id === promptId) phaseKey = ph.phase; }); });
    var info = entryMoveInfo(roles, roleId, phaseKey), move = false;
    if (info) {
      var ok = await deps.showConfirm(entryMoveText(info, phaseKey), { title: 'Einstieg der Rolle vorziehen?', confirmLabel: 'Ja, vorziehen' });
      if (!ok) { redraw(); return; }
      move = true;
    }
    await run(topicId, function () {
      return deps.apiFetch('/topics/' + topicId + '/prompts/' + promptId + '/role', { method: 'PATCH', body: { role_id: roleId, move_entry_phase: move } });
    }, 'Rolle konnte nicht geändert werden');
  }

  function roleSelect(c, p) {
    var roles = (c.data && c.data.roles) || [];
    if (!roles.length) return '';
    return ' <select class="cvz-create-input" data-pr-prompt-role="' + esc(p.id) + '" aria-label="Rolle des Prompts"' + (c.busy ? ' disabled' : '') + '>' +
      (p.role_id ? '' : '<option value="" selected>Rolle wählen</option>') +
      roles.map(function (r) { return '<option value="' + esc(r.role_id) + '"' + (p.role_id === r.role_id ? ' selected' : '') + '>' + esc(r.rolle) + '</option>'; }).join('') + '</select>';
  }

  // Herkunft eines Prompts, wo sie für den Nutzer wichtig ist (SPEC-035: Kernfragen aus den eigenen Vertriebsfragen)
  var SOURCE_LABELS = { vertrieb: 'Aus deinen Vertriebsfragen' };
  function sourceLabel(source) { return SOURCE_LABELS[source] || null; }

  function promptRow(c, p) {
    if (c.editId === p.id) {
      return '<li class="cvz-pr-item"><textarea class="cvz-create-input" rows="2" maxlength="' + PROMPT_MAX_CHARS + '" data-pr-edit-text aria-label="Prompt bearbeiten">' + esc(c.editText) + '</textarea>' +
        '<div><button type="button" class="cvz-retry-btn" data-pr-save>Speichern</button> ' +
        '<button type="button" class="cvz-archive-btn" data-pr-cancel>Abbrechen</button></div></li>';
    }
    return '<li class="cvz-pr-item"><span class="cvz-pr-text">' + esc(p.text) + '</span>' + frameBlock(c, p) +
      (roleSelect(c, p) || (p.role ? ' <span class="cvz-pr-hint">Rolle: ' + esc(p.role) + '</span>' : '')) +
      (sourceLabel(p.source) ? ' <span class="cvz-pr-hint">' + esc(sourceLabel(p.source)) + '</span>' : '') +
      ' <button type="button" class="cvz-archive-btn" data-pr-edit="' + esc(p.id) + '">Bearbeiten</button>' +
      ' <button type="button" class="cvz-archive-btn" data-pr-remove="' + esc(p.id) + '">Entfernen</button></li>';
  }

  // Formulierung "mit Kontext" eingerückt unter der Kernfrage (SPEC-035, AK-22, AK-24)
  function frameBlock(c, p) {
    var open = c.frameEdit && c.frameEdit.promptId === p.id;
    var dis = c.busy ? ' disabled' : '';
    var html = '<div class="cvz-pr-frame" data-pr-frame-of="' + esc(p.id) + '" style="margin:4px 0 4px 18px;">';
    if (open) {
      return html + '<textarea class="cvz-create-input" rows="3" data-pr-frame-text aria-label="Formulierung mit Kontext">' + esc(c.frameEdit.text) + '</textarea>' +
        '<p class="cvz-pr-hint">' + esc(FRAME_HINT) + '</p>' +
        '<button type="button" class="cvz-retry-btn" data-pr-frame-save' + dis + '>Speichern</button> ' +
        '<button type="button" class="cvz-archive-btn" data-pr-frame-cancel>Abbrechen</button></div>';
    }
    if (!p.frame) {
      return html + '<button type="button" class="cvz-archive-btn" data-pr-frame-add="' + esc(p.id) + '"' + dis + '>Formulierung mit Kontext ergänzen</button></div>';
    }
    return html + '<span class="cvz-pr-hint">Mit Kontext: </span><span>' + esc(p.frame.text) + '</span>' +
      ' <button type="button" class="cvz-archive-btn" data-pr-frame-edit="' + esc(p.id) + '"' + dis + '>Bearbeiten</button>' +
      ' <button type="button" class="cvz-archive-btn" data-pr-frame-remove="' + esc(p.id) + '"' + dis + '>Löschen</button></div>';
  }

  // Formular "Eigene Kernfrage ergänzen": alle Felder untereinander, Label über dem Feld, Hilfetext und Fehler direkt darunter (SPEC-050, AK-12, AK-13).
  function fieldHtml(label, id, control, hintHtml) {
    return '<div class="cvz-pr-field"><label class="cvz-pr-label" for="' + id + '">' + esc(label) + '</label>' + control + (hintHtml || '') + '</div>';
  }

  function errorHtml(c, key) {
    var msg = c.formErrors && c.formErrors[key];
    return msg ? '<p class="cvz-pr-error" id="cvz-pr-err-' + key + '" data-pr-error-for="' + key + '">' + esc(msg) + '</p>' : '';
  }

  function describedBy(c, key, extra) {
    var ids = (extra || []).slice();
    if (c.formErrors && c.formErrors[key]) ids.push('cvz-pr-err-' + key);
    var invalid = c.formErrors && c.formErrors[key] ? ' aria-invalid="true"' : '';
    return (ids.length ? ' aria-describedby="' + ids.join(' ') + '"' : '') + invalid;
  }

  // Prüft die Pflichtfelder vor dem Senden. Der Server prüft zusätzlich, hier geht es nur um die Meldung am richtigen Feld.
  function draftErrors(c) {
    var d = c.draft, errs = {}, roles = c.data ? c.data.roles : [];
    if (roles.length > 0 && !d.role) errs.role = 'Wähle eine Rolle für den eigenen Prompt.';
    if (!(d.text || '').trim()) errs.text = 'Gib den Prompt ein.';
    return Object.keys(errs).length ? errs : null;
  }

  function addForm(c, data) {
    var d = c.draft, roles = data.roles || [];
    var full = data.budget && data.budget.frei_eigene <= 0;
    var phaseOpts = PHASES.map(function (ph) {
      return '<option value="' + ph + '"' + (d.phase === ph ? ' selected' : '') + '>' + esc(phaseOptionLabel(roles, d.role, ph)) + '</option>';
    }).join('');
    var roleField = roles.length
      ? fieldHtml('Rolle', 'cvz-pr-new-role',
        '<select class="cvz-create-input" id="cvz-pr-new-role" data-pr-role' + describedBy(c, 'role') + '><option value="">Rolle wählen</option>' +
        roles.map(function (r) { return '<option value="' + esc(r.role_id) + '"' + (d.role === r.role_id ? ' selected' : '') + '>' + esc(r.rolle) + '</option>'; }).join('') + '</select>',
        errorHtml(c, 'role'))
      : '';
    var disabled = c.busy || full;
    var why = full ? 'Alle ' + data.budget.max_gesamt + ' Prompt-Plätze sind belegt. Entferne einen Prompt, um einen eigenen zu ergänzen.' : '';
    return '<div class="cvz-pr-form" data-pr-form>' +
      '<h4 class="cvz-pr-phase">Eigene Kernfrage ergänzen</h4>' +
      fieldHtml('Phase', 'cvz-pr-new-phase', '<select class="cvz-create-input" id="cvz-pr-new-phase" data-pr-phase>' + phaseOpts + '</select>') +
      roleField +
      fieldHtml('Prompt', 'cvz-pr-new-text',
        '<textarea class="cvz-create-input" rows="2" id="cvz-pr-new-text" maxlength="' + PROMPT_MAX_CHARS + '" data-pr-new-text' + describedBy(c, 'text', ['cvz-pr-note']) + '>' + esc(d.text) + '</textarea>',
        '<p class="cvz-pr-hint" id="cvz-pr-note" data-pr-note>' + esc(COMPANY_NAME_NOTE) + '</p>' + errorHtml(c, 'text')) +
      fieldHtml(FRAME_FIELD_LABEL, 'cvz-pr-new-frame', '<textarea class="cvz-create-input" id="cvz-pr-new-frame" rows="2" data-pr-new-frame>' + esc(d.frame) + '</textarea>',
        '<p class="cvz-pr-hint">' + esc(FRAME_HINT) + '</p>') +
      '<div class="cvz-pr-form-actions"><button type="button" class="cvz-archive-btn" data-pr-add' + (disabled ? ' disabled' : '') + '>Prompt hinzufügen</button>' +
      (why ? ' <span class="cvz-pr-hint" data-pr-full>' + esc(why) + '</span>' : '') + '</div></div>';
  }

  // Zähler je Phase. Mit Zielzahl vom Server (SPEC-044): "x von 5 Kernfragen", gelb ab der Mindestzahl, rot darunter.
  // Ohne Zielzahl (älterer Server) bleibt der bisherige Text.
  function countHead(ph, ok) {
    if (!ph.target) {
      return esc(ph.label) + ': ' + ph.count + ' von mindestens ' + ph.minimum + (ok ? '' : ' (es fehlen noch ' + ph.missing + ')');
    }
    var color = ph.missing > 0 ? COLOR_BLOCKED : (ph.count < ph.target ? COLOR_WARN : '');
    return esc(ph.label) + ': <span data-pr-count' + (color ? ' style="color:' + color + ';"' : '') + '>' + ph.count + ' von ' + ph.target + ' Kernfragen</span>' +
      (ok ? '' : ' (zum Bestätigen fehlen noch ' + ph.missing + ')');
  }

  // Reihenfolge von oben nach unten (SPEC-050, AK-10): Überschrift, Erklärsatz, Kernfragen je Phase, Formular, Platz-Anzeige, Hauptknopf, Verwerfen.
  function reviewHtml(c, data) {
    var parts = ['<h3 class="cvz-pr-title" data-pr-heading tabindex="-1">Prompts prüfen und bestätigen</h3>',
      '<p class="cvz-pr-text" data-pr-intro>Das System hat Prompts für dieses Thema erstellt. Prüfe sie, passe sie an oder ergänze eigene. ' +
      'Erst wenn du bestätigst, startet die erste Messung.</p>',
      '<details class="cvz-pr-why" data-pr-why><summary class="cvz-pr-why-toggle">' + esc(WHY_TITLE) + '</summary><p class="cvz-pr-text">' + esc(WHY_TEXT) + '</p></details>'];
    data.phases.forEach(function (ph) {
      var ok = ph.missing === 0;
      parts.push('<h4 class="cvz-pr-phase" data-pr-phase-head="' + esc(ph.phase) + '">' + countHead(ph, ok) + '</h4>');
      parts.push('<ul class="cvz-pr-list">' + ph.prompts.map(function (p) { return promptRow(c, p); }).join('') + '</ul>');
    });
    parts.push(addForm(c, data));
    parts.push('<p class="cvz-pr-hint" data-pr-budget>' + esc(budgetText(data.budget)) + '</p>');
    var blocked = !data.can_confirm;
    if (blocked && data.blocked_text) parts.push('<p class="cvz-pr-hint" data-pr-blocked>' + esc(data.blocked_text) + '</p>');
    var confirmErr = c.confirmError ? '<p class="cvz-pr-error" id="cvz-pr-confirm-error" role="alert" data-pr-confirm-error>' + esc(c.confirmError) + '</p>' : '';
    parts.push('<div class="cvz-pr-actions"><div><button type="button" class="cvz-retry-btn" data-pr-confirm' + (confirmErr ? ' aria-describedby="cvz-pr-confirm-error"' : '') + (blocked || c.busy ? ' disabled' : '') + '>Prompts bestätigen und Messung starten</button></div>' + confirmErr +
      '<div><button type="button" class="cvz-delete-topic-btn" data-cvz-delete-topic="' + esc(data.topic_id) + '"' + (c.busy ? ' disabled' : '') + '>Thema verwerfen</button></div></div>');
    return parts.join('');
  }

  function bind(el, topicId) {
    var c = entry(topicId);
    el.addEventListener('click', function (ev) {
      var t = ev.target.closest('button');
      if (!t) return;
      if (t.hasAttribute('data-pr-confirm')) confirmPrompts(topicId);
      else if (t.hasAttribute('data-pr-retry')) retryPrepare(topicId);
      else if (t.hasAttribute('data-pr-add')) addPrompt(topicId);
      else if (t.hasAttribute('data-pr-save')) saveEdit(topicId);
      else if (t.hasAttribute('data-pr-cancel')) { c.editId = null; redraw(); }
      else if (t.hasAttribute('data-pr-frame-save')) saveFrame(topicId);
      else if (t.hasAttribute('data-pr-frame-cancel')) { c.frameEdit = null; redraw(); }
      else if (t.hasAttribute('data-pr-frame-add')) { c.frameEdit = { promptId: t.getAttribute('data-pr-frame-add'), frameId: null, text: '' }; redraw(); }
      else if (t.hasAttribute('data-pr-frame-edit')) {
        var fp = findPrompt(c, t.getAttribute('data-pr-frame-edit'));
        if (fp && fp.frame) { c.frameEdit = { promptId: fp.id, frameId: fp.frame.id, text: fp.frame.text }; redraw(); }
      } else if (t.hasAttribute('data-pr-frame-remove')) removeFrame(topicId, t.getAttribute('data-pr-frame-remove'));
      else if (t.hasAttribute('data-pr-edit')) {
        var id = t.getAttribute('data-pr-edit');
        c.editId = id;
        c.data.phases.forEach(function (ph) { ph.prompts.forEach(function (p) { if (p.id === id) c.editText = p.text; }); });
        redraw();
      } else if (t.hasAttribute('data-pr-remove')) removePrompt(topicId, t.getAttribute('data-pr-remove'));
    });
    el.addEventListener('input', function (ev) {
      if (ev.target.hasAttribute('data-pr-new-text')) {
        c.draft.text = ev.target.value;
        var te = el.querySelector('[data-pr-error-for="text"]');
        if (te && c.draft.text.trim()) { te.remove(); ev.target.removeAttribute('aria-invalid'); if (c.formErrors) delete c.formErrors.text; }
      }
      else if (ev.target.hasAttribute('data-pr-new-frame')) c.draft.frame = ev.target.value;
      else if (ev.target.hasAttribute('data-pr-edit-text')) c.editText = ev.target.value;
      else if (ev.target.hasAttribute('data-pr-frame-text') && c.frameEdit) c.frameEdit.text = ev.target.value;
    });
    el.addEventListener('change', function (ev) {
      if (ev.target.hasAttribute('data-pr-phase')) { c.draft.phase = ev.target.value; redraw(); }
      else if (ev.target.hasAttribute('data-pr-role')) { c.draft.role = ev.target.value; if (c.formErrors) delete c.formErrors.role; redraw(); }
      else if (ev.target.hasAttribute('data-pr-prompt-role') && ev.target.value) changeRole(topicId, ev.target.getAttribute('data-pr-prompt-role'), ev.target.value);
    });
  }

  // Zeichnet den Schritt für ein Thema im Status preparing, prompts_review oder prep_error.
  function renderPanel(topic) {
    var topicId = topic.id, c = entry(topicId), status = topic.status;
    var el;
    if (status === STATUS_PREPARING) {
      c.wasPreparing = true;
      // Texte, Zeitspanne und Zusatzhinweis kommen aus run-status.js. Fehlt das Skript, bleibt der bisherige Text.
      if (window.CVZRunStatus) return window.CVZRunStatus.prepareBox(topic);
      el = card('<p class="cvz-collecting-banner-text"><span class="cvz-spinner"></span>Die Prompts werden erstellt. Das dauert meist wenige Minuten. ' +
        'Diese Seite aktualisiert sich automatisch.</p>');
      return el;
    }
    var stale = c.data && !c.loading && !c.busy && Date.now() - (c.loadedAt || 0) > STALE_MS;
    if ((!c.data && !c.loading && !c.loadFailed) || stale) load(topicId);
    if (status === STATUS_ERROR) {
      var err = c.data && c.data.error ? c.data.error : topic.last_run_error;
      el = card('<p class="cvz-collecting-banner-text">Die Prompts konnten nicht erstellt werden.' +
        (err ? '<br><span class="cvz-run-error-detail">' + esc(err) + '</span>' : '') + '</p>' +
        '<button type="button" class="cvz-retry-btn" data-pr-retry' + (c.busy ? ' disabled' : '') + '>Erneut versuchen</button> ' +
        '<button type="button" class="cvz-delete-topic-btn" data-cvz-delete-topic="' + esc(topicId) + '"' + (c.busy ? ' disabled' : '') + '>Thema verwerfen</button>');
      bind(el, topicId);
      return el;
    }
    if (!c.data) {
      el = card(c.loadFailed
        ? '<p class="cvz-collecting-banner-text">Die Prompts konnten nicht geladen werden. <button type="button" class="cvz-retry-btn" data-pr-reload>Erneut laden</button></p>'
        : '<p class="cvz-collecting-banner-text"><span class="cvz-spinner"></span>Prompts werden geladen …</p>');
      var reload = el.querySelector('[data-pr-reload]');
      if (reload) reload.addEventListener('click', function () { c.loadFailed = false; load(topicId); redraw(); });
      return el;
    }
    addPanelStyle();
    el = card(reviewHtml(c, c.data), true);
    bind(el, topicId);
    focusHeadingAfterWait(c);
    return el;
  }

  // Wer vorher den Wartebereich gesehen hat, bekommt beim Wechsel zum Prüfschritt den Fokus auf die Überschrift, damit Screenreader
  // die Änderung ansagen. Nur einmal je Thema und nur, wenn der Nutzer gerade in kein Feld schreibt.
  function focusHeadingAfterWait(c) {
    if (!c.wasPreparing || c.headingFocused) return;
    c.headingFocused = true;
    setTimeout(function () {
      var active = document.activeElement;
      if (active && active !== document.body) return;
      var heading = document.querySelector('[data-pr-heading]');
      if (heading) heading.focus();
    }, 0);
  }

  window.CVZPromptReview = {
    init: init, get ready() { return ready; }, reset: reset, listAction: listAction, isReviewStatus: isReviewStatus, statusInfo: statusInfo, listHint: listHint,
    renderPanel: renderPanel, budgetText: budgetText, entryMoveInfo: entryMoveInfo, phaseOptionLabel: phaseOptionLabel,
    entryMoveText: entryMoveText, COMPANY_NAME_NOTE: COMPANY_NAME_NOTE, sourceLabel: sourceLabel,
    frameFieldHtml: frameFieldHtml, afterManualCreate: afterManualCreate,
  };
})();
