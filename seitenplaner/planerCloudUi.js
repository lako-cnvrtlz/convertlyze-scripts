/*
 * Seitenplaner: Speichern im Konto (Anzeige)
 *
 * Zweck: Zeigt unter dem Speicherstand, was mit dem Konto los ist: Im Konto gespeichert mit
 * Zeit, den Hinweis für Konten ohne Plan, die Rückfrage zur Übernahme des lokalen Stands, die
 * Auswahl bei zwei verschiedenen Ständen, den Hinweis bei beendetem Plan und Fehler. Alle
 * Texte werden als Text gesetzt, nie als Markup.
 * Einbindung: nach planerBriefing.js und planerCloud.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_CLOUD_UI
 */
(function () {
  'use strict';
  if (window._cvlyPlannerCloudUiInit) return;
  var B = window.CVZ_PLANNER_BRIEFING;
  if (!B || !B.el) return;
  window._cvlyPlannerCloudUiInit = true;

  var PRICING_HREF = '/preise';
  var el = B.el;

  var TEXTS = {
    frei: 'Dein Stand wird in diesem Browser gespeichert. Das Speichern im Konto, zum Beispiel für den Wechsel zwischen Geräten und im Team, gibt es ab dem Starter-Plan oder sobald dein Team eine Content-Strategie hat.',
    preise: 'Zu den Preisen',
    beendet: 'Ohne Plan und ohne fertige Content-Strategie bleibt der Stand im Konto lesbar und exportierbar, wird aber nicht mehr überschrieben. Änderungen werden nur in diesem Browser gespeichert.',
    uebernahme: 'Im Konto liegt noch kein Stand, in diesem Browser aber schon. Soll dein Stand ins Konto übernommen werden? Ohne Zustimmung bleibt er nur in diesem Browser.',
    ja: 'Ja, ins Konto übernehmen',
    nein: 'Nein, nur in diesem Browser lassen',
    abgelehnt: 'Dein Stand wird nur in diesem Browser gespeichert.',
    doch: 'Doch ins Konto übernehmen',
    konflikt: 'Im Konto liegt ein anderer Stand als in diesem Browser. Es wird nichts überschrieben, bis du wählst. Exportiere vorher den Stand, den du nicht behältst.',
    konto: 'Stand im Konto',
    browser: 'Stand in diesem Browser',
    nutzeKonto: 'Stand aus dem Konto übernehmen',
    nutzeMeinen: 'Meinen Stand ins Konto schreiben',
    export: 'Als JSON exportieren',
    exportKonto: 'Konto-Stand als JSON exportieren',
    ohneName: 'Ohne Namen',
    gespeichert: 'Im Konto gespeichert',
    zu_gross: 'Der Stand ist größer als 1 MB und wurde nicht im Konto gespeichert. In diesem Browser ist er gespeichert. Entferne Inhalte oder exportiere ihn.',
    speichern: 'Das Speichern im Konto hat nicht geklappt. Dein Stand ist in diesem Browser gespeichert. Mit der nächsten Änderung wird es erneut versucht.',
    offline: 'Der Konto-Speicher ist gerade nicht erreichbar. Dein Stand wird in diesem Browser gespeichert.',
    erneut: 'Erneut verbinden'
  };

  function plural(n, one, many) { return n + ' ' + (n === 1 ? one : many); }

  function counts(stand) {
    var topics = stand && Array.isArray(stand.topics) ? stand.topics : [];
    var pages = 0;
    for (var i = 0; i < topics.length; i++) pages += Array.isArray(topics[i].seiten) ? topics[i].seiten.length : 0;
    return plural(topics.length, 'Topic', 'Topics') + ', ' + plural(pages, 'Seite', 'Seiten');
  }

  function when(iso) {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }) + ' um ' + d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr';
  }

  function nameOf(stand) {
    var list = stand && Array.isArray(stand.unternehmen) ? stand.unternehmen : [];
    var names = list.map(function (c) { return String(c.name || c.domain || '').trim(); }).filter(Boolean);
    return names.join(' und ') || TEXTS.ohneName;
  }

  function pricingLink() { return el('a', { href: PRICING_HREF, text: TEXTS.preise }); }

  function block(ctx, title, stand, extra, action, exportText) {
    return el('div', { class: 'cvz-pl-muted' }, [
      el('strong', { text: title }),
      el('p', { text: nameOf(stand) + ', ' + counts(stand) + ', ' + extra }),
      ctx.button(exportText, action, function () { ctx.exportStand(stand, action === 'cloud-export-account' ? 'konto' : 'browser'); })
    ]);
  }

  function render(box, ctl, ctx) {
    var st = ctl.state();
    box.textContent = '';
    var kids = [];
    if (st.phase === 'frei') {
      kids.push(el('div', { 'data-role': 'cloud-free-hint', class: 'cvz-pl-muted' }, [el('p', { text: TEXTS.frei }), pricingLink()]));
    } else if (st.phase === 'beendet') {
      kids.push(el('div', { 'data-role': 'cloud-ended', role: 'status', class: 'cvz-pl-muted' }, [
        el('p', { text: TEXTS.beendet }),
        st.accountStand ? ctx.button(TEXTS.exportKonto, 'cloud-export-account', function () { ctx.exportStand(st.accountStand, 'konto'); }) : null,
        pricingLink()
      ]));
    } else if (st.phase === 'uebernahme') {
      kids.push(el('div', { 'data-role': 'cloud-takeover', role: 'group', 'aria-label': 'Stand ins Konto übernehmen' }, [
        el('p', { text: TEXTS.uebernahme }),
        ctx.button(TEXTS.ja, 'cloud-takeover-yes', function () { ctl.acceptTakeover(); }, { primary: true }),
        ctx.button(TEXTS.nein, 'cloud-takeover-no', function () { ctl.declineTakeover(); })
      ]));
    } else if (st.phase === 'abgelehnt') {
      kids.push(el('div', { 'data-role': 'cloud-declined', class: 'cvz-pl-muted' }, [
        el('p', { text: TEXTS.abgelehnt }),
        ctx.button(TEXTS.doch, 'cloud-takeover-later', function () { ctl.acceptTakeover(); })
      ]));
    } else if (st.phase === 'konflikt') {
      kids.push(el('div', { 'data-role': 'cloud-conflict', role: 'group', 'aria-label': 'Zwei verschiedene Stände' }, [
        el('p', { role: 'alert', text: TEXTS.konflikt }),
        block(ctx, TEXTS.konto, st.accountStand, 'gespeichert am ' + when(st.accountAt), 'cloud-export-account', TEXTS.export),
        block(ctx, TEXTS.browser, ctl.localStand(), 'nicht im Konto', 'cloud-export-mine', TEXTS.export),
        ctx.button(TEXTS.nutzeKonto, 'cloud-use-account', function () { ctl.useAccount(); }),
        ctx.button(TEXTS.nutzeMeinen, 'cloud-use-mine', function () { ctl.useMine(); })
      ]));
    } else if (st.phase === 'bereit' && st.savedAt && !st.error) {
      kids.push(el('p', { 'data-role': 'cloud-saved', 'data-saved-at': st.savedAt, class: 'cvz-pl-muted', text: TEXTS.gespeichert + ', zuletzt ' + when(st.savedAt) }));
    }
    if (st.error && TEXTS[st.error]) {
      kids.push(el('p', { 'data-role': 'cloud-error', role: 'alert', class: 'cvz-pl-error', text: TEXTS[st.error] }));
      if (st.error === 'offline') kids.push(ctx.button(TEXTS.erneut, 'cloud-retry', function () { ctl.start(); }));
    }
    for (var i = 0; i < kids.length; i++) if (kids[i]) box.appendChild(kids[i]);
  }

  window.CVZ_PLANNER_CLOUD_UI = { render: render };
})();
