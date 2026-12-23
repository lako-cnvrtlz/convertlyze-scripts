/*
 * Seitenplaner: Seite ist live
 *
 * Zweck: Abschnitt "Veröffentlichung" im Briefing: Haken "Diese Seite ist live" und die Adresse
 * der Seite (nur http und https). Status und Adresse liegen an der Seite und damit im Stand.
 * Einbindung: nach planerCore.js und vor planerBriefing.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_LIVE
 */
(function () {
  'use strict';
  if (window.CVZ_PLANNER_LIVE) return;

  /* el() kommt aus planerBriefing.js, changed(kind) meldet eine gespeicherte Änderung:
     'type' zeichnet neu, 'live' aktualisiert nur den Status, damit der Fokus bleibt. */
  function section(stand, topicId, page, el, changed) {
    var C = window.CVZ_PLANNER_CORE;
    var box = el('fieldset', {}, [el('legend', { text: 'Veröffentlichung' })]);
    var error = el('p', { 'data-role': 'live-error', role: 'alert', class: 'cvz-pl-error' });

    var toggle = el('input', { type: 'checkbox', 'data-role': 'live-toggle' });
    toggle.checked = page.status_live === true;
    box.appendChild(el('label', {}, [toggle, ' Diese Seite ist live']));
    toggle.addEventListener('change', function () {
      var r = C.setLive(stand, topicId, page.id, { live: toggle.checked });
      if (!r.ok) return;
      changed('type');
      var again = document.querySelector('[data-role="live-toggle"]');
      if (again) again.focus();
    });

    if (page.status_live === true) {
      var id = 'cvz-pl-url-' + page.id;
      var input = el('input', { type: 'url', id: id, 'data-role': 'live-url', placeholder: 'https://deine-website.de/seite' });
      input.value = page.adresse || '';
      var link = el('a', { 'data-role': 'live-link', target: '_blank', rel: 'noopener noreferrer', text: 'Seite öffnen' });
      var showLink = function () {
        if (page.adresse) {
          link.setAttribute('href', page.adresse);
          if (!link.parentNode) box.insertBefore(link, error);
        } else if (link.parentNode) link.parentNode.removeChild(link);
      };
      input.addEventListener('change', function () {
        var r = C.setLive(stand, topicId, page.id, { adresse: input.value });
        error.textContent = r.ok ? '' : (r.grund === 'adresse' ? 'Die Adresse muss mit http:// oder https:// beginnen und darf keine Leerzeichen enthalten.' : 'Die Adresse konnte nicht gespeichert werden.');
        if (!r.ok) return;
        showLink();
        changed('live');
      });
      box.appendChild(el('label', { for: id, text: 'Adresse der Seite' }));
      box.appendChild(input);
      box.appendChild(error);
      showLink();
      return box;
    }
    box.appendChild(error);
    return box;
  }

  window.CVZ_PLANNER_LIVE = { section: section };
})();
