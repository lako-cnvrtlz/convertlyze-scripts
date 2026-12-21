/*
 * Seitenplaner: Übernahme aus der Content-Strategie (Anzeige)
 *
 * Zweck: Zeigt die Schaltfläche "Aus Content-Strategie übernehmen", die Liste der fertigen
 * Berichte des Teams, den Hinweis nach der Übernahme und die Fehler. Alle Texte werden als Text
 * gesetzt, nie als Markup. Escape und "Abbrechen" schließen die Liste, ohne den Stand zu ändern.
 * Einbindung: nach planerBriefing.js und planerImport.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_IMPORT_UI
 */
(function () {
  'use strict';
  if (window._cvlyPlannerImportUiInit) return;
  var B = window.CVZ_PLANNER_BRIEFING;
  var I = window.CVZ_PLANNER_IMPORT;
  if (!B || !B.el || !I) return;
  window._cvlyPlannerImportUiInit = true;

  var el = B.el;

  var TEXTS = {
    oeffnen: 'Aus Content-Strategie übernehmen',
    hinweis: 'Legt aus einem fertigen Bericht ein neues Topic an. Bestehende Topics bleiben unverändert.',
    laedt: 'Die Berichte werden geladen.',
    uebernimmt: 'Der Bericht wird übernommen.',
    liste: 'Bericht für die Übernahme wählen',
    kopie: 'Die Übernahme ist eine Kopie: Spätere Änderungen am Bericht oder im Planer wirken nicht aufeinander.',
    leer: 'Es gibt noch keine fertigen Berichte in deinem Team. Erstelle zuerst eine Content-Strategie.',
    abbrechen: 'Abbrechen',
    schliessen: 'Schließen',
    erneut: 'Erneut versuchen',
    anderer: 'Anderen Bericht wählen',
    weiterer: 'Weiteren Bericht übernehmen',
    keineLinks: 'Der Bericht enthält keine gültigen Links, deshalb hat das Topic keine Links. Du kannst sie im Planer selbst anlegen.',
    nicht_erreichbar: 'Die Berichte sind gerade nicht erreichbar. Dein Stand wurde nicht verändert.',
    nicht_gefunden: 'Dieser Bericht ist für dich nicht mehr verfügbar. Dein Stand wurde nicht verändert.',
    nicht_fertig: 'Dieser Bericht ist noch nicht fertig. Dein Stand wurde nicht verändert.',
    keine_seiten: 'Der Bericht enthält keine geplanten Seiten, deshalb wurde kein Topic angelegt.',
    limit: 'Der Bericht ist zu groß für ein Topic: Es sind höchstens 60 Seiten und 150 Links möglich. Dein Stand wurde nicht verändert.',
    zu_gross: 'Mit dieser Übernahme wäre dein Stand größer als 1 MB. Entferne vorher Inhalte oder exportiere ihn. Dein Stand wurde nicht verändert.',
    format: 'Der Bericht konnte nicht übernommen werden. Dein Stand wurde nicht verändert.'
  };

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function label(r) {
    var parts = [typeof r.thema === 'string' && r.thema ? r.thema : 'Ohne Thema'];
    if (typeof r.domain === 'string' && r.domain) parts.push(r.domain);
    var d = I.dateText(r.erstellt_am);
    if (d) parts.push(d);
    return parts.join(', ');
  }

  function doneBox(result, ctl, ctx) {
    var kids = [el('p', { text: 'Neues Topic "' + result.name + '" angelegt: ' + plural(result.seiten, 'Seite', 'Seiten') + ', ' + plural(result.links, 'Link', 'Links') + '.' })];
    if (result.links === 0) kids.push(el('p', { text: TEXTS.keineLinks }));
    if (result.ausgelassen > 0) kids.push(el('p', { text: result.ausgelassen === 1 ? '1 Link wurde nicht übernommen (ungültig, doppelt oder ohne Text).' : result.ausgelassen + ' Links wurden nicht übernommen (ungültig, doppelt oder ohne Text).' }));
    kids.push(ctx.button(TEXTS.weiterer, 'import-open', function () { ctl.open(); }));
    return el('div', { 'data-role': 'import-done', role: 'status', class: 'cvz-pl-muted' }, kids);
  }

  function render(box, ctl, ctx) {
    var st = ctl.state();
    var previous = box.getAttribute('data-phase');
    box.textContent = '';
    box.setAttribute('data-phase', st.phase);
    if (!box.getAttribute('data-esc')) {
      box.setAttribute('data-esc', '1');
      box.addEventListener('keydown', function (e) {
        var p = ctl.state().phase;
        if (e.key === 'Escape' && (p === 'liste' || p === 'leer' || p === 'fehler')) ctl.close();
      });
    }
    var kids = [];
    if (st.phase === 'zu') {
      kids.push(ctx.button(TEXTS.oeffnen, 'import-open', function () { ctl.open(); }));
      kids.push(el('p', { class: 'cvz-pl-muted', text: TEXTS.hinweis }));
    } else if (st.phase === 'laedt' || st.phase === 'uebernimmt') {
      kids.push(el('p', { role: 'status', class: 'cvz-pl-muted', text: st.phase === 'laedt' ? TEXTS.laedt : TEXTS.uebernimmt }));
    } else if (st.phase === 'liste') {
      var items = st.reports.map(function (r) {
        var b = ctx.button(label(r), 'import-choose', function () { ctl.choose(r.id); });
        b.setAttribute('data-report-id', r.id);
        return b;
      });
      kids.push(el('div', { 'data-role': 'import-list', role: 'group', 'aria-label': TEXTS.liste }, [
        el('p', { class: 'cvz-pl-muted', text: TEXTS.kopie })
      ].concat(items).concat([ctx.button(TEXTS.abbrechen, 'import-close', function () { ctl.close(); })])));
    } else if (st.phase === 'leer') {
      kids.push(el('div', { 'data-role': 'import-empty', role: 'status', class: 'cvz-pl-muted' }, [
        el('p', { text: TEXTS.leer }),
        ctx.button(TEXTS.schliessen, 'import-close', function () { ctl.close(); })
      ]));
    } else if (st.phase === 'fehler') {
      kids.push(el('p', { 'data-role': 'import-error', role: 'alert', class: 'cvz-pl-error', text: TEXTS[st.error] || TEXTS.format }));
      kids.push(ctx.button(st.error === 'nicht_erreichbar' ? TEXTS.erneut : TEXTS.anderer, 'import-open', function () { ctl.open(); }));
      kids.push(ctx.button(TEXTS.schliessen, 'import-close', function () { ctl.close(); }));
    } else if (st.phase === 'fertig' && st.result) {
      kids.push(doneBox(st.result, ctl, ctx));
    }
    for (var i = 0; i < kids.length; i++) box.appendChild(kids[i]);

    /* Fokus folgt der Bedienung: in die Liste hinein, beim Schließen zurück zur Schaltfläche. */
    if (st.phase === 'liste' && previous !== 'liste') {
      var first = box.querySelector('[data-action="import-choose"]');
      if (first) first.focus();
    } else if (st.phase === 'zu' && (previous === 'liste' || previous === 'leer' || previous === 'fehler')) {
      var open = box.querySelector('[data-action="import-open"]');
      if (open) open.focus();
    }
  }

  window.CVZ_PLANNER_IMPORT_UI = { render: render };
})();
