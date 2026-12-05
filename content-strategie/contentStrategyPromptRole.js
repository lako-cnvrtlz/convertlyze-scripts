(function () {
  'use strict';
  if (window.CVZ_CS_PROMPTROLE) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Rolle einer Frage im Schritt "Fragen auswählen" ändern. Das Hauptskript ruft control() je Frage auf und selection() beim Start der
  // Messung. Die Rollen kommen aus der bestätigten Zielgruppe (plan.audience.rollen), der Server prüft sie erneut. Steigt die gewählte
  // Rolle erst nach der Phase der Frage ein, fragt das Skript vor dem Vorziehen des Einstiegs nach. Eine Rolle lässt sich wechseln,
  // aber nicht entfernen. Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, bleibt die Rolle als Text stehen.

  var STYLE_ID = 'cvz-cs-prompt-role-styles';
  var PHASE_ORDER = ['exploration', 'evaluation', 'comparison', 'decision'];
  var PHASE_LABELS = { exploration: 'Erforschung', evaluation: 'Bewertung', comparison: 'Vergleich', decision: 'Entscheidung' };
  var PLACEHOLDER = 'Rolle wählen';
  var MOVE_HINT = 'Einstieg der Rolle wird vorgezogen';
  var counter = 0;

  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = [
      '.cvz-cs-prompt-role{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin:6px 0 0;}',
      '.cvz-cs-prompt-role select{min-height:44px;max-width:100%;box-sizing:border-box;padding:6px 34px 6px 10px;font:inherit;font-size:14px;color:inherit;background-color:var(--cvz-surface);border:1px solid var(--cvz-border-strong);border-radius:0;-webkit-appearance:none;appearance:none;background-image:linear-gradient(45deg,transparent 50%,currentColor 50%),linear-gradient(135deg,currentColor 50%,transparent 50%);background-position:calc(100% - 19px) 50%,calc(100% - 14px) 50%;background-size:5px 5px,5px 5px;background-repeat:no-repeat;}',
      '.cvz-cs-prompt-role select:focus-visible{outline:2px solid var(--cvz-teal);outline-offset:2px;}',
      '.cvz-cs-prompt-role-move{font-size:13px;overflow-wrap:anywhere;}',
    ].join('');
    document.head.appendChild(style);
  }

  function phaseIndex(phase) { return PHASE_ORDER.indexOf(phase); }

  function rolesOf(audience) {
    var list = audience && Array.isArray(audience.rollen) ? audience.rollen : [];
    return list.filter(function (r) { return r && typeof r.rolle === 'string' && r.rolle; });
  }

  // Muss der Einstieg der Rolle vorgezogen werden, damit sie diese Frage bekommen kann? Gibt { name, entry } zurück oder null.
  function entryMoveInfo(roles, name, phase) {
    var role = roles.filter(function (r) { return r.rolle === name; })[0];
    if (!role) return null;
    if (phaseIndex(role.einstiegsphase) > phaseIndex(phase)) return { name: role.rolle, entry: role.einstiegsphase };
    return null;
  }

  function moveText(info, phase) {
    return 'Die Rolle „' + info.name + '“ steigt bisher erst in der Phase ' + (PHASE_LABELS[info.entry] || info.entry) + ' ein. ' +
      'Mit dieser Frage wird ihr Einstieg auf ' + (PHASE_LABELS[phase] || phase) + ' vorgezogen. Das ändert die Matrix im Bericht. ' +
      'Möchtest du das?';
  }

  // Auswahlfeld für die Rolle einer Frage. entry ist der Eintrag des Hauptskripts (role, origRole und move legt dieses Skript an), audience
  // die bestätigte Zielgruppe, phase die Phase der Frage. Gibt null zurück, wenn es keine Rollen gibt (dann zeigt das Hauptskript den Text).
  function control(entry, audience, phase, onChange) {
    var roles = rolesOf(audience);
    if (!entry || roles.length === 0) return null;
    if (!Object.prototype.hasOwnProperty.call(entry, 'origRole')) { entry.origRole = entry.role || null; entry.move = false; }
    ensureStyles();
    counter += 1;
    var id = 'cvz-cs-prompt-role-' + counter;
    var wrap = document.createElement('p');
    wrap.className = 'cvz-cs-prompt-role cvz-cs-hint';
    var label = document.createElement('label');
    label.setAttribute('for', id);
    label.textContent = 'Rolle dieser Frage';
    var select = document.createElement('select');
    select.id = id;
    if (!entry.origRole) {
      var none = document.createElement('option');
      none.value = '';
      none.textContent = PLACEHOLDER;
      select.appendChild(none);
    }
    roles.forEach(function (r) {
      var o = document.createElement('option');
      o.value = r.rolle;
      o.textContent = r.rolle;
      select.appendChild(o);
    });
    select.value = entry.role || '';
    var hint = document.createElement('span');
    hint.className = 'cvz-cs-prompt-role-move';
    hint.setAttribute('role', 'status');
    function paintHint() { hint.textContent = entry.move ? MOVE_HINT : ''; }
    paintHint();
    select.addEventListener('change', function () {
      var value = select.value;
      if (!value) {
        entry.role = entry.origRole;
        entry.move = false;
      } else {
        var info = entryMoveInfo(roles, value, phase);
        if (info && !window.confirm(moveText(info, phase))) { select.value = entry.role || ''; return; }
        entry.role = value;
        entry.move = !!info;
      }
      paintHint();
      if (typeof onChange === 'function') onChange(entry);
    });
    wrap.appendChild(label);
    wrap.appendChild(select);
    wrap.appendChild(hint);
    return wrap;
  }

  // Eintrag für selected_prompts. Unverändert bleibt es der Originaltext, sonst ein Objekt. Die Rolle geht nur mit, wenn sie sich geändert hat.
  function selection(entry) {
    var reworded = entry.text !== entry.prompt;
    var roleChanged = Object.prototype.hasOwnProperty.call(entry, 'origRole') && (entry.role || null) !== (entry.origRole || null);
    if (!reworded && !roleChanged) return entry.prompt;
    var out = { original: entry.prompt, prompt: entry.text };
    if (roleChanged) { out.role = entry.role; out.move_entry_phase = !!entry.move; }
    return out;
  }

  window.CVZ_CS_PROMPTROLE = { control: control, selection: selection, entryMoveInfo: entryMoveInfo };
})();
