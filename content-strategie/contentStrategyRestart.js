(function () {
  'use strict';
  // Knopf "Mit gleichen Eingaben neu starten" bei einer fehlgeschlagenen Strategie, plus die Hinweise "Neu gestartet" und "abgelaufen".
  // Was angezeigt wird, entscheidet der Server (session.can_restart, session.restart_hint, session.restarted_as). Das Skript rechnet
  // nichts nach. Der Neustart selbst läuft über POST /api/content-strategy/:id/restart, Kontingent und Rechte prüft der Server.
  // Das Hauptskript ruft window.CVZ_CS_RESTART.mount(session, root, ctx) mit ctx = { apiFetch, renderProcessing, pollSession } auf.
  // Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, fehlt nur der Knopf.
  var STYLE_ID = 'cvz-cs-restart-styles';
  var BUTTON_TEXT = 'Mit gleichen Eingaben neu starten';
  var EXPIRED_TEXT = 'Die Eingaben sind abgelaufen, bitte füll das Formular neu aus.';
  var NO_QUOTA_TEXT = 'Kein Strategie-Kontingent verfügbar. Bitte Plan upgraden oder ein Credit-Paket nachkaufen.';
  var RUNNING_TEXT = 'Der Neustart läuft schon oder ist erfolgt. Bitte lade die Seite neu.';
  var NETWORK_TEXT = 'Die Verbindung wurde unterbrochen. Möglicherweise läuft der Neustart schon. ' +
    'Bitte schau in ein paar Minuten in deinen gespeicherten Strategien nach, bevor du es noch einmal versuchst.';

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var css = [
      '.cvz-cs-restart{margin:16px 0;}',
      '.cvz-cs-restart p{margin:8px 0;overflow-wrap:anywhere;}',
      '.cvz-cs-restart-btn{min-height:44px;box-sizing:border-box;}',
      '.cvz-cs-restart-btn[disabled]{cursor:not-allowed;opacity:.6;}',
    ].join('');
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = css;
    document.head.appendChild(style);
  }

  function text(tag, value, attrs) {
    var node = document.createElement(tag);
    node.textContent = value;
    Object.keys(attrs || {}).forEach(function (k) { node.setAttribute(k, attrs[k]); });
    return node;
  }

  // Dieselbe Adresse wie jetzt, nur mit der Sitzung, auf die es ankommt. So bleibt die Seite beim Neuladen bei der richtigen Strategie.
  function urlFor(sessionId) {
    var url = new URL(window.location.href);
    url.searchParams.set('session_id', sessionId);
    return url;
  }

  function messageFor(err) {
    if (err && err.network) return { text: NETWORK_TEXT, retry: false };
    var status = err && err.status;
    if (status === 402) return { text: NO_QUOTA_TEXT, retry: true };
    if (status === 410) return { text: EXPIRED_TEXT, retry: false, gone: true };
    if (status === 409) return { text: RUNNING_TEXT, retry: false };
    return { text: 'Der Neustart ist fehlgeschlagen: ' + ((err && err.message) || 'unbekannter Fehler'), retry: true };
  }

  function build(session, ctx) {
    var block = document.createElement('div');
    block.className = 'cvz-cs-restart';
    if (session.restarted_as) {
      var link = text('a', 'Zur neuen Strategie', { href: urlFor(session.restarted_as).toString() });
      var p = text('p', 'Neu gestartet. ');
      p.appendChild(link);
      block.appendChild(p);
      return block;
    }
    if (!session.can_restart) {
      if (session.restart_hint !== 'abgelaufen') return null;
      block.appendChild(text('p', EXPIRED_TEXT, { class: 'cvz-cs-hint' }));
      return block;
    }
    var button = text('button', BUTTON_TEXT, { type: 'button', class: 'cvz-cs-retry-btn cvz-cs-restart-btn' });
    var note = null;
    function show(message) {
      if (note && note.parentNode) note.parentNode.removeChild(note);
      note = text('p', message, { class: 'cvz-cs-hint', role: 'alert' });
      block.appendChild(note);
    }
    button.addEventListener('click', function () {
      if (button.disabled) return;
      button.disabled = true; // gegen Doppelklick, auch bevor die Antwort da ist
      if (note && note.parentNode) note.parentNode.removeChild(note);
      ctx.apiFetch('/api/content-strategy/' + encodeURIComponent(session.id) + '/restart', { method: 'POST', body: '{}' })
        .then(function (res) {
          window.history.replaceState(null, '', urlFor(res.session_id).toString());
          ctx.renderProcessing(session.seed_topic);
          ctx.pollSession(res.session_id);
        })
        .catch(function (err) {
          var m = messageFor(err);
          show(m.text);
          if (m.gone && button.parentNode) button.parentNode.removeChild(button);
          else button.disabled = !m.retry; // nach Abbruch der Verbindung bleibt er gesperrt: der Neustart kann schon laufen
        });
    });
    block.appendChild(button);
    return block;
  }

  // Hängt den Block vor "Zurück zum Formular" bzw. "Neue Strategie erstellen" ein (wichtigste Handlung zuerst), sonst ans Ende.
  function mount(session, root, ctx) {
    if (!session || session.status !== 'error' || !root) return;
    injectStyles();
    var old = root.querySelector('.cvz-cs-restart');
    if (old && old.parentNode) old.parentNode.removeChild(old);
    var block = build(session, ctx);
    if (!block) return;
    var anchor = root.querySelector('.cvz-cs-retry-btn');
    if (anchor && anchor.parentNode) anchor.parentNode.insertBefore(block, anchor);
    else root.appendChild(block);
  }

  window.CVZ_CS_RESTART = { mount: mount };
})();
