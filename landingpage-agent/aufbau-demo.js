/*
 * Rundgang "Seiten-Aufbau" in vier Schritten (statisch, Beispieldaten).
 * Einbindung: Webflow-Embed mit <div id="cvz-aufbau-demo"></div> und diesem Skript.
 * Mit data-typ="pillar" am Container zeigt der Rundgang den Weg zur Pillar Page.
 */
(function () {
  'use strict';
  if (window._cvlyAufbauDemoInit) return;
  window._cvlyAufbauDemoInit = true;

  var ROOT_ID = 'cvz-aufbau-demo';

  var CSS = [
    '.cvad{max-width:920px;margin:0 auto;color:#EDF3F1;font-family:Geist,system-ui,sans-serif;text-align:left;line-height:1.5;border-radius:0}',
    '.cvad *{box-sizing:border-box;margin:0;padding:0}',
    '.cvad-tabs{display:grid;grid-template-columns:repeat(4,1fr);border:1px solid #35565C;border-bottom:0}',
    '.cvad .cvad-tab{background:#0B1F22;color:#B7CAC6;border:0;border-right:1px solid #35565C;border-bottom:2px solid transparent;border-radius:0;padding:12px 8px;font:inherit;font-size:14px;cursor:pointer}',
    '.cvad .cvad-tab:last-child{border-right:0}',
    '.cvad .cvad-tab[aria-selected="true"]{background:#17343A;color:#EDF3F1;border-bottom-color:#A9C9C4}',
    '.cvad .cvad-tab:focus-visible{outline:2px solid #A9C9C4;outline-offset:-3px}',
    '.cvad-win{background:#17343A;border:1px solid #35565C}',
    '.cvad-bar{display:flex;justify-content:space-between;gap:12px;padding:8px 16px;border-bottom:1px solid #35565C;font-size:12px;color:#B7CAC6}',
    '.cvad-panel{padding:24px}',
    '.cvad-panel[hidden]{display:none}',
    '.cvad h3{font-family:Syne,Geist,sans-serif;font-size:21px;line-height:1.3;color:#EDF3F1;margin-bottom:16px}',
    '.cvad-grid{display:grid;grid-template-columns:1fr 1fr;gap:10px}',
    '.cvad-box{background:#0B1F22;border:1px solid #35565C;padding:12px 14px;font-size:14px;overflow-wrap:anywhere}',
    '.cvad-box.on{border-color:#A9C9C4}',
    '.cvad-box b{display:block;margin-bottom:4px}',
    '.cvad-box span{display:block;font-size:13px;color:#B7CAC6}',
    '.cvad-label{display:block;font-size:12px;color:#A9C9C4;margin-bottom:4px}',
    '.cvad-wide{grid-column:1/-1}',
    '.cvad-note{margin-top:16px;font-size:14px;color:#B7CAC6}',
    '.cvad-chat{display:flex;flex-direction:column;gap:8px;margin-bottom:12px}',
    '.cvad-msg{max-width:85%;background:#0B1F22;border:1px solid #35565C;padding:10px 12px;font-size:14px}',
    '.cvad-msg.me{align-self:flex-end;border-color:#A9C9C4}',
    '.cvad-page{background:#EDF3F1;color:#0B1F22;padding:22px}',
    '.cvad-page strong{display:block;font-size:21px;line-height:1.25;margin-bottom:8px}',
    '.cvad-page p{color:#0B1F22;font-size:14px}',
    '.cvad-cta{display:inline-block;margin:14px 0;padding:9px 16px;background:#0B1F22;color:#EDF3F1;font-size:13px;font-weight:600}',
    '.cvad-gap{border:1px dashed #17343A;padding:8px 10px;font-size:13px}',
    '.cvad-actions{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}',
    '.cvad-actions span{border:1px solid #A9C9C4;color:#A9C9C4;padding:6px 12px;font-size:13px}',
    '@media (max-width:600px){.cvad-tabs{grid-template-columns:1fr 1fr}.cvad .cvad-tab{border-bottom-width:2px;border-top:1px solid #35565C}.cvad-grid{grid-template-columns:1fr}.cvad-panel{padding:16px}}'
  ].join('');

  function box(title, text, cls) {
    return '<div class="cvad-box ' + (cls || '') + '"><b>' + title + '</b><span>' + text + '</span></div>';
  }
  function field(label, value, cls) {
    return '<div class="cvad-box ' + (cls || '') + '"><span class="cvad-label">' + label + '</span>' + value + '</div>';
  }

  var STEPS = [
    {
      tab: '1 · Seitentyp',
      title: 'Was möchtest du aufbauen?',
      body: '<div class="cvad-grid">' +
        box('Landingpage', 'Eine Seite mit einem Conversion-Ziel, etwa Demo oder Angebot.', 'on') +
        box('Pillar Page', 'Die zentrale Ratgeberseite zu einem Thema.') +
        box('Ratgeber oder Wissensartikel', 'Ein Artikel zu genau einer Frage.') +
        box('Vergleichsseite', 'Vergleicht nüchtern, was sich objektiv bewerten lässt.') +
        '</div>',
      note: 'Du wählst, welche Seite du brauchst.'
    },
    {
      tab: '2 · Briefing',
      title: 'Was weiß nur dein Team?',
      body: '<div class="cvad-grid">' +
        field('Thema / Ziel-Keyword', 'Intelligente Dokumentenverarbeitung') +
        field('Conversion-Ziel', 'Kostenlose Testversion (Trial)') +
        field('Woher kommen die meisten Besucher?', 'Google-Suche, Empfehlung oder direkter Aufruf<span>Bei „Über Anzeigen“ folgt der Schritt „Anzeige“. Die Seite greift dann deren Worte und Angebot auf.</span>', 'cvad-wide') +
        field('Was macht euch aus?', 'Kein IT-Projekt nötig, Hosting in der EU') +
        field('Eigene Inhalte als Quelle', 'beispielfirma.example/referenzprojekt') +
        '</div>',
      note: 'Dein Wissen macht die Seite unverwechselbar.'
    },
    {
      tab: '3 · Wettbewerber',
      title: 'Wettbewerber bestätigen',
      body: '<div class="cvad-grid">' +
        box('✓ DocMind: Belegverarbeitung', 'docmind-beispiel.de/loesungen', 'on') +
        box('✓ SmartIntake', 'smartintake-beispiel.de/document-processing', 'on') +
        box('BelegAI Plattform', 'beleg-ai-beispiel.de/plattform') +
        box('Eigenen ergänzen', 'URL eines Wettbewerbers') +
        '</div>',
      note: 'Bei der Landingpage bestätigst du, womit verglichen wird.'
    },
    {
      tab: '4 · Fertige Seite',
      title: 'Vorschau',
      body: '<div class="cvad-chat">' +
        '<div class="cvad-msg"><span class="cvad-label">Assistent fragt nach</span>Welches Kundenergebnis kannst du belegen?</div>' +
        '<div class="cvad-msg me"><span class="cvad-label">Du</span>Ein Kunde prüft Rechnungen jetzt in 2 statt 9 Tagen.</div></div>' +
        '<div class="cvad-page"><strong>Belege erfassen, ohne abzutippen</strong>' +
        '<p>Für Buchhaltung und Verwaltung, die Dokumente bearbeiten statt abtippen wollen. Rechnungen geprüft in 2 statt 9 Tagen.</p>' +
        '<span class="cvad-cta">Kostenlos testen</span>' +
        '<div class="cvad-gap">Offener Punkt: Wer entscheidet neben der Buchhaltung mit?</div></div>' +
        '<div class="cvad-actions"><span>Als HTML herunterladen</span><span>Als PDF</span></div>',
      note: 'Der Assistent fragt, was fehlt, und baut deine Antwort ein.'
    }
  ];

  var PILLAR_STEPS = [
    {
      tab: STEPS[0].tab,
      title: STEPS[0].title,
      body: '<div class="cvad-grid">' +
        box('Landingpage', 'Eine Seite mit einem Conversion-Ziel, etwa Demo oder Angebot.') +
        box('Pillar Page', 'Die zentrale Ratgeberseite zu einem Thema.', 'on') +
        box('Ratgeber oder Wissensartikel', 'Ein Artikel zu genau einer Frage.') +
        box('Vergleichsseite', 'Vergleicht nüchtern, was sich objektiv bewerten lässt.') +
        '</div>',
      note: STEPS[0].note
    },
    {
      tab: '2 · Briefing',
      title: 'Was weiß nur dein Team?',
      body: '<div class="cvad-grid">' +
        field('Thema / Ziel-Keyword', 'Intelligente Dokumentenverarbeitung', 'cvad-wide') +
        field('Bereits vorhandene Unterseiten', 'Belege automatisch erfassen | beispielfirma.example/belege<br>E-Rechnung prüfen | beispielfirma.example/e-rechnung', 'cvad-wide') +
        '</div>',
      note: 'Die Pillar Page verlinkt nur Seiten, die es schon gibt.'
    },
    {
      tab: '3 · Interview',
      title: 'Fragen an deine Fachleute',
      body: '<div class="cvad-chat">' +
        '<div class="cvad-msg"><span class="cvad-label">Assistent fragt nach</span>Woran scheitert die Einführung in euren Projekten am häufigsten?</div>' +
        '<div class="cvad-msg me"><span class="cvad-label">Du</span>An uneinheitlichen Lieferantenrechnungen. Deshalb starten wir mit den zehn größten Lieferanten.</div></div>',
      note: 'Die Fragen kannst du als Liste exportieren und im Team weitergeben.'
    },
    {
      tab: '4 · Seite',
      title: 'Vorschau',
      body: '<div class="cvad-page"><strong>Intelligente Dokumentenverarbeitung: der Überblick</strong>' +
        '<p>Woran die Einführung oft scheitert: uneinheitliche Lieferantenrechnungen. Wir starten deshalb mit den zehn größten Lieferanten.</p>' +
        '<span class="cvad-cta">Antworten in die Seite einarbeiten</span>' +
        '<div class="cvad-gap">Offene Frage: Wie lange dauert die Einführung bei euren Kunden?</div></div>',
      note: 'Deine Antworten werden Teil der Seite.'
    }
  ];

  function init() {
    var root = document.getElementById(ROOT_ID);
    if (!root) return;
    var steps = root.getAttribute('data-typ') === 'pillar' ? PILLAR_STEPS : STEPS;

    var style = document.createElement('style');
    style.textContent = CSS;
    document.head.appendChild(style);

    root.innerHTML = '<div class="cvad"><div class="cvad-tabs" role="tablist" aria-label="Seiten-Aufbau in vier Schritten">' +
      steps.map(function (s, i) {
        return '<button type="button" class="cvad-tab" role="tab" id="cvad-t' + i + '" aria-controls="cvad-p' + i + '">' + s.tab + '</button>';
      }).join('') +
      '</div><div class="cvad-win"><div class="cvad-bar"><span>Seiten-Aufbau</span><span>Beispieldaten</span></div>' +
      steps.map(function (s, i) {
        return '<div class="cvad-panel" role="tabpanel" id="cvad-p' + i + '" aria-labelledby="cvad-t' + i + '"><h3>' + s.title + '</h3>' + s.body + '<p class="cvad-note">' + s.note + '</p></div>';
      }).join('') +
      '</div></div>';

    var tabs = root.querySelectorAll('.cvad-tab');
    var panels = root.querySelectorAll('.cvad-panel');

    function show(index) {
      for (var i = 0; i < tabs.length; i++) {
        tabs[i].setAttribute('aria-selected', String(i === index));
        tabs[i].tabIndex = i === index ? 0 : -1;
        panels[i].hidden = i !== index;
      }
    }

    Array.prototype.forEach.call(tabs, function (tab, i) {
      tab.addEventListener('click', function () { show(i); });
      tab.addEventListener('keydown', function (event) {
        if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
        event.preventDefault();
        var next = (i + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length;
        show(next);
        tabs[next].focus();
      });
    });
    show(0);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
