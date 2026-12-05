// Zweck: Knöpfe "Löschen" und "Mit gleichen Eingaben neu starten" bei fehlgeschlagenen Content-Strategien im Dashboard
// (SPEC-021 Scheibe 1). Was angezeigt wird, entscheidet der Server (status, can_restart, restart_hint). Das Skript rechnet
// nichts nach. Löschen: DELETE /api/content-strategy/:id. Neustart: POST /api/content-strategy/:id/restart. Rechte, Team und
// Kontingent prüft der Server.
// Einbindung: per jsDelivr mit Commit-Hash, auf der Dashboard-Seite VOR dashboard.js. dashboard.js ruft
// window.CVZ_DASH_ACTIONS.mountStrategyRow(session, zeile, ctx) für jede gerenderte Strategie-Zeile auf.
// ctx = { apiBase, getToken, pageUrl, state, pageSize, rerender, navigate }. Alle Werte kommen aus dashboard.js.
// Benötigte Elemente: #cvz-s-body (Liste) und #cvz-strategien-title (Überschrift, bekommt den Fokus, wenn die Liste leer wird).
// Texte gehen nur als Textknoten in die Seite. Fehlt dieses Skript, fehlt nur der Knopf, das Dashboard läuft weiter.
(function () {
  'use strict';
  if (window._cvlyDashAktionenInit) return;
  window._cvlyDashAktionenInit = true;

  // -- Konfiguration ------------------------------------------------------------
  var STYLE_ID = 'cvz-dash-aktionen-styles';
  var STATUS_ID = 'cvz-aktionen-status';
  var LIST_ID = 'cvz-s-body';
  var TITLE_ID = 'cvz-strategien-title';
  var API_PATH = '/api/content-strategy/';
  var STATUS_CLEAR_MS = 8000;

  // Die Neustart-Texte stehen auch in content-strategie/contentStrategyRestart.js (Strategie-Seite). Beide Stellen gemeinsam pflegen.
  var T = {
    del: 'Löschen',
    delYes: 'Jetzt löschen',
    cancel: 'Abbrechen',
    restartBar: 'Mit gleichen Eingaben neu starten',
    restartQ: 'Neu starten',
    askPlain: 'Eintrag löschen? Er verschwindet aus deiner Liste. Dein Kontingent ändert sich dadurch nicht.',
    askRestart: 'Du kannst die Strategie auch mit den gleichen Eingaben neu starten, statt sie zu löschen. ' +
      'Wenn du sie löschst, verschwindet sie aus deiner Liste. Dein Kontingent ändert sich dadurch nicht.',
    deleted: 'Eintrag gelöscht',
    cannotDelete: 'Dieser Eintrag lässt sich nicht löschen',
    deleteFailed: 'Das Löschen hat nicht geklappt. Bitte versuche es noch einmal.',
    expired: 'Die Eingaben sind abgelaufen, bitte füll das Formular neu aus.',
    noQuota: 'Kein Strategie-Kontingent verfügbar. Bitte Plan upgraden oder ein Credit-Paket nachkaufen.',
    running: 'Der Neustart läuft schon oder ist erfolgt. Bitte lade die Seite neu.',
    network: 'Die Verbindung wurde unterbrochen. Möglicherweise läuft der Neustart schon. ' +
      'Bitte schau in ein paar Minuten in deinen gespeicherten Strategien nach, bevor du es noch einmal versuchst.',
    restartFailed: 'Der Neustart ist fehlgeschlagen. Bitte versuche es noch einmal.',
  };

  // -- Hilfen -------------------------------------------------------------------
  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-akt{flex-basis:100%;display:flex;flex-wrap:wrap;align-items:center;gap:12px;margin-top:12px;}',
      '.cvz-akt p{margin:0;flex-basis:100%;overflow-wrap:anywhere;font-size:14px;color:var(--cvz-text);}',
      '.cvz-akt p.cvz-akt-hint{color:var(--cvz-muted);}',
      '.cvz-akt-btn{font-family:inherit;font-size:14px;font-weight:600;min-height:44px;box-sizing:border-box;padding:10px 18px;',
        'border-radius:0;cursor:pointer;background:transparent;color:var(--cvz-teal);border:1px solid var(--cvz-teal);}',
      '.cvz-akt-btn:hover{background:var(--cvz-teal-dim);}',
      '.cvz-akt-btn:focus-visible{outline:2px solid var(--cvz-text);outline-offset:2px;}',
      '.cvz-akt-btn[disabled]{cursor:not-allowed;opacity:.6;}',
      '.cvz-akt-status{font-size:14px;color:var(--cvz-teal);margin:0 0 12px;min-height:1px;}',
      '.cvz-p-row:focus{outline:2px solid var(--cvz-text);outline-offset:2px;}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function node(tag, value, attrs) {
    var n = document.createElement(tag);
    if (value) n.textContent = value;
    Object.keys(attrs || {}).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    return n;
  }

  function button(label, ariaLabel) {
    var attrs = { type: 'button', 'class': 'cvz-akt-btn' };
    if (ariaLabel) attrs['aria-label'] = ariaLabel;
    return node('button', label, attrs);
  }

  function setDisabled(list, value) {
    list.forEach(function (b) { if (b) b.disabled = value; });
  }

  // Die Statusmeldung steht außerhalb der Zeilen, weil die Liste beim Neuzeichnen geleert wird.
  var statusTimer = null;
  function statusRegion() {
    var region = document.getElementById(STATUS_ID);
    if (region) return region;
    var list = document.getElementById(LIST_ID);
    if (!list || !list.parentNode) return null;
    region = node('div', '', { id: STATUS_ID, role: 'status', 'aria-live': 'polite', 'class': 'cvz-akt-status' });
    list.parentNode.insertBefore(region, list);
    return region;
  }
  function announce(message) {
    var region = statusRegion();
    if (!region) return;
    region.textContent = message;
    if (statusTimer) window.clearTimeout(statusTimer);
    statusTimer = window.setTimeout(function () { region.textContent = ''; }, STATUS_CLEAR_MS);
  }

  // Rückgabe: { ok, status, data, network }. Wirft nie.
  function call(ctx, path, method, body) {
    return Promise.resolve()
      .then(function () { return ctx.getToken(); })
      .then(function (token) {
        if (!token) return { ok: false, status: 401, data: null };
        var headers = { 'Authorization': 'Bearer ' + token };
        var opts = { method: method, headers: headers };
        if (body) { headers['Content-Type'] = 'application/json'; opts.body = body; }
        return fetch(ctx.apiBase + path, opts).then(function (res) {
          return res.json().then(function (d) { return d; }, function () { return null; })
            .then(function (data) { return { ok: res.ok, status: res.status, data: data }; });
        });
      })
      .catch(function () { return { ok: false, status: 0, data: null, network: true }; });
  }

  function restartMessage(result) {
    if (result.network) return { text: T.network, retry: false };
    if (result.status === 402) return { text: T.noQuota, retry: true };
    if (result.status === 410) return { text: T.expired, retry: false, gone: true };
    if (result.status === 409) return { text: T.running, retry: false };
    if (result.ok) return { text: T.network, retry: false };
    return { text: T.restartFailed, retry: true };
  }

  // Nach dem Löschen: Fokus auf die Zeile, die jetzt an der Stelle steht, sonst auf die Überschrift der Liste.
  function moveFocus(list, index) {
    var target = null;
    if (list && index >= 0 && list.children[index] && list.children[index].classList.contains('cvz-p-row')) {
      target = list.children[index];
    } else {
      target = document.getElementById(TITLE_ID);
    }
    if (!target) return;
    target.setAttribute('tabindex', '-1');
    target.focus();
  }

  // -- Zeile --------------------------------------------------------------------
  function build(session, row, ctx) {
    var id = session.id;
    var topic = session.seed_topic || 'Unbenanntes Thema';
    var canRestart = session.can_restart === true;
    var busy = false;
    var question = null;
    var questionButtons = [];
    var note = null;

    row.style.flexWrap = 'wrap';
    var bar = node('div', '', { 'class': 'cvz-akt', 'data-cvz-aktion': 'leiste' });
    var restartBtn = null;
    if (canRestart) {
      restartBtn = button(T.restartBar, T.restartBar + ': ' + topic);
      bar.appendChild(restartBtn);
    } else if (session.restart_hint === 'abgelaufen') {
      bar.appendChild(node('p', T.expired, { 'class': 'cvz-akt-hint' }));
    }
    var delBtn = button(T.del, T.del + ': ' + topic);
    bar.appendChild(delBtn);
    row.appendChild(bar);

    function clearNote() {
      if (note && note.parentNode) note.parentNode.removeChild(note);
      note = null;
    }
    function showNote(message) {
      clearNote();
      note = node('p', message, { role: 'alert', 'class': 'cvz-akt' });
      row.appendChild(note);
    }
    function closeQuestion(refocus) {
      if (question && question.parentNode) question.parentNode.removeChild(question);
      question = null;
      questionButtons = [];
      bar.style.display = '';
      if (refocus) delBtn.focus();
    }

    function doRestart() {
      if (busy) return;
      busy = true;
      setDisabled([restartBtn, delBtn].concat(questionButtons), true);
      clearNote();
      call(ctx, API_PATH + encodeURIComponent(id) + '/restart', 'POST', '{}').then(function (result) {
        if (result.ok && result.data && result.data.session_id) {
          // Die Strategie-Seite zeigt den laufenden Neustart. Der Knopf bleibt gesperrt, bis die Seite wechselt.
          ctx.navigate(ctx.pageUrl(result.data.session_id));
          return;
        }
        var m = restartMessage(result);
        closeQuestion(false);
        showNote(m.text);
        busy = false;
        delBtn.disabled = false;
        if (m.gone && restartBtn && restartBtn.parentNode) restartBtn.parentNode.removeChild(restartBtn);
        else if (restartBtn) restartBtn.disabled = !m.retry;
        if (!m.retry) busy = !m.gone && !!restartBtn; // nach Verbindungsabbruch kann der Neustart schon laufen
      });
    }

    function removeAndAnnounce() {
      var list = row.parentNode;
      var index = list ? Array.prototype.indexOf.call(list.children, row) : -1;
      var state = ctx.state;
      state.strategySessions = state.strategySessions.filter(function (s) { return s.id !== id; });
      if (typeof ctx.pageSize === 'number' && ctx.pageSize > 0) {
        state.strategyTotalPages = Math.max(1, Math.ceil(state.strategySessions.length / ctx.pageSize));
        if (state.strategyPage > state.strategyTotalPages) { state.strategyPage = state.strategyTotalPages; index = -1; }
      }
      ctx.rerender(state.strategyPage);
      announce(T.deleted);
      moveFocus(document.getElementById(LIST_ID), index);
    }

    function doDelete() {
      if (busy) return;
      busy = true;
      setDisabled([restartBtn, delBtn].concat(questionButtons), true);
      call(ctx, API_PATH + encodeURIComponent(id), 'DELETE').then(function (result) {
        // 404 heißt: der Eintrag ist schon weg. Für die Person ist das derselbe Erfolg.
        if (result.ok || result.status === 404) { removeAndAnnounce(); return; }
        busy = false;
        closeQuestion(false);
        setDisabled([restartBtn, delBtn], false);
        showNote(result.status === 409 ? T.cannotDelete : T.deleteFailed);
        delBtn.focus();
      });
    }

    function openQuestion() {
      if (busy || question) return;
      clearNote();
      bar.style.display = 'none';
      question = node('div', '', { 'class': 'cvz-akt', role: 'group', 'aria-label': T.del + ': ' + topic, 'data-cvz-aktion': 'rueckfrage' });
      question.appendChild(node('p', canRestart ? T.askRestart : T.askPlain));
      var restartQ = canRestart ? button(T.restartQ, T.restartBar + ': ' + topic) : null;
      var yes = button(T.delYes, T.delYes + ': ' + topic);
      var cancel = button(T.cancel);
      if (restartQ) { restartQ.addEventListener('click', doRestart); question.appendChild(restartQ); }
      yes.addEventListener('click', doDelete);
      cancel.addEventListener('click', function () { if (!busy) closeQuestion(true); });
      question.appendChild(yes);
      question.appendChild(cancel);
      question.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && !busy) { e.stopPropagation(); closeQuestion(true); }
      });
      questionButtons = [restartQ, yes, cancel];
      row.appendChild(question);
      cancel.focus(); // die ungefährliche Wahl
    }

    if (restartBtn) restartBtn.addEventListener('click', doRestart);
    delBtn.addEventListener('click', openQuestion);
    // Ein Klick in den Knöpfen soll nie als Klick auf die Zeile gelten.
    row.querySelectorAll('.cvz-akt').forEach(function (n) { n.addEventListener('click', function (e) { e.stopPropagation(); }); });
  }

  function mountStrategyRow(session, row, ctx) {
    try {
      if (!session || session.status !== 'error' || !row || !session.id) return;
      if (!ctx || !ctx.state || !Array.isArray(ctx.state.strategySessions)) return;
      if (typeof ctx.getToken !== 'function' || typeof ctx.rerender !== 'function' || typeof ctx.navigate !== 'function' || typeof ctx.pageUrl !== 'function') return;
      injectStyles();
      statusRegion();
      build(session, row, ctx);
    } catch (e) {
      console.warn('[CVZ] dashboard-aktionen:', e);
    }
  }

  window.CVZ_DASH_ACTIONS = { mountStrategyRow: mountStrategyRow };
})();
