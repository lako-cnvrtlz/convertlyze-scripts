/*
 * Diagramm-Modul, Teil 3: Farben und Stile (SPEC-066, AK-12, AK-17a, AK-26).
 * Zweck: Hält die Farbtabelle und das Stylesheet des Diagramms. Die Farben stammen aus bestehenden Projektfarben,
 * die Phasenfarben aus dem Strategie-Diagramm (ADR-0022). Das ist die einzige Stelle mit Farbwerten im Modul.
 * Einbindung: nach diagrammLayout.js, vor diagrammView.js. Keine Webflow-Elemente nötig.
 * Das Stylesheet wird beim ersten Zeichnen genau einmal in den Kopf der Seite gesetzt.
 */
(function () {
  'use strict';
  if (window.CVZ_DIAGRAMM_STYLE) return;

  var FARBEN = {
    hintergrund: '#0d1117',
    text: '#e6edf3',
    gedaempft: '#8b98a5',
    akzent: '#4fd1c5',
    topic: '#e6edf3',
    conversion: '#4fd1c5',
    erforschung: '#3b82f6',
    bewertung: '#f59e0b',
    vergleich: '#a78bfa',
    entscheidung: '#34d399',
    leer: '#6e7681',
    hierarchie: '#8b98a5',
    link: '#4fd1c5'
  };

  var CSS = [
    '.cvz-dg{position:relative;display:flex;flex-direction:column;box-sizing:border-box;height:520px;background:' + FARBEN.hintergrund + ';color:' + FARBEN.text + ';border:1px solid ' + FARBEN.leer + ';font-family:Geist,sans-serif;font-size:14px;overflow:hidden}',
    '.cvz-dg[data-vollbild="1"]{position:fixed;top:0;right:0;bottom:0;left:0;z-index:9999;height:auto;border:0}',
    '.cvz-dg *{box-sizing:border-box}',
    '.cvz-dg [data-role=flaeche]{display:block;flex:1 1 0;width:100%;min-height:0;touch-action:none;cursor:grab}',
    '.cvz-dg [data-role=leiste]{order:-1;flex:0 0 auto;display:flex;flex-wrap:wrap;gap:4px;padding:8px;border-bottom:1px solid ' + FARBEN.leer + ';z-index:2}',
    '.cvz-dg [data-role=gruppe-ansicht],.cvz-dg [data-role=gruppe-bearbeiten]{display:flex;flex-wrap:wrap;gap:4px}',
    // Die Regeln für Knöpfe beginnen mit .cvz-dg, damit das Stylesheet des Planers (.cvz-pl button) sie nicht überstimmt.
    '.cvz-dg .cvz-dg-btn{min-width:44px;min-height:44px;margin:0;padding:0 12px;background:' + FARBEN.hintergrund + ';color:' + FARBEN.text + ';border:1px solid ' + FARBEN.gedaempft + ';font:inherit;cursor:pointer}',
    '.cvz-dg .cvz-dg-btn:hover{border-color:' + FARBEN.akzent + '}',
    '.cvz-dg .cvz-dg-btn:focus-visible{outline:3px solid ' + FARBEN.akzent + ';outline-offset:2px}',
    '.cvz-dg .cvz-dg-btn[aria-pressed="true"]{background:' + FARBEN.akzent + ';color:' + FARBEN.hintergrund + ';border-color:' + FARBEN.akzent + '}',
    '.cvz-dg [data-role=modus-hinweis]{order:-1;flex:0 0 auto;padding:8px 12px;background:' + FARBEN.hintergrund + ';color:' + FARBEN.text + ';border-bottom:1px solid ' + FARBEN.akzent + '}',
    '.cvz-dg [data-node]{cursor:pointer}',
    '.cvz-dg [data-node]:focus{outline:none}',
    '.cvz-dg [data-node]:focus-visible [data-role=node-rahmen]{stroke-width:4;stroke:' + FARBEN.akzent + '}',
    '.cvz-dg [data-node][data-selected="1"] [data-role=node-rahmen]{stroke-width:4}',
    '.cvz-dg [data-node][data-quelle="1"] [data-role=node-rahmen]{stroke-width:6;stroke:' + FARBEN.akzent + '}',
    '.cvz-dg [data-node][data-gesperrt="1"]{opacity:0.35}',
    '.cvz-dg [data-edge]{cursor:pointer}',
    '.cvz-dg [data-edge]:focus{outline:none}',
    '.cvz-dg [data-edge]:focus-visible [data-role=linie],.cvz-dg [data-edge][data-selected="1"] [data-role=linie]{stroke-width:4;stroke:' + FARBEN.akzent + '}',
    '.cvz-dg [data-role=legende]{position:absolute;left:8px;bottom:8px;display:flex;flex-wrap:wrap;gap:12px;max-width:calc(100% - 16px);padding:6px 10px;background:' + FARBEN.hintergrund + ';border:1px solid ' + FARBEN.leer + ';font-size:12px;color:' + FARBEN.gedaempft + ';z-index:2}',
    '.cvz-dg [data-legende]{display:inline-flex;align-items:center;gap:6px}',
    '.cvz-dg [data-legende] i{display:inline-block;width:14px;height:0;border-top:3px solid ' + FARBEN.leer + '}',
    '.cvz-dg [data-role=hinweis]{position:absolute;top:50%;left:50%;transform:translate(-50%,-50%);max-width:80%;text-align:center;color:' + FARBEN.gedaempft + ';pointer-events:none}',
    '.cvz-dg [data-role=meldung]{position:absolute;top:8px;right:8px;max-width:60%;padding:8px 12px;background:' + FARBEN.hintergrund + ';border:1px solid ' + FARBEN.akzent + ';color:' + FARBEN.text + ';z-index:3}',
    // Auf dem Handy steht jede Gruppe in einer Zeile. Die Bearbeiten-Knöpfe tragen dort ihre Kurzbeschriftung (data-kurz), der volle Name bleibt als aria-label.
    '@media (max-width:480px){.cvz-dg{height:600px}.cvz-dg .cvz-dg-btn{padding:0 8px}' +
      '.cvz-dg [data-role=gruppe-ansicht]{flex:1 1 100%;flex-wrap:wrap}.cvz-dg [data-role=gruppe-bearbeiten]{flex:1 1 100%;flex-wrap:nowrap}' +
      '.cvz-dg .cvz-dg-btn[data-kurz]{flex:1 1 auto;font-size:0}' +
      '.cvz-dg .cvz-dg-btn[data-kurz]::after{content:attr(data-kurz);font-size:14px}' +
      '.cvz-dg [data-role=legende]{font-size:11px;gap:8px}}'
  ].join('\n');

  function einfuegen(doc) {
    if (!doc || !doc.head) return;
    if (doc.querySelector('style[data-cvz-diagramm]')) return;
    var el = doc.createElement('style');
    el.setAttribute('data-cvz-diagramm', '1');
    el.textContent = CSS;
    doc.head.appendChild(el);
  }

  window.CVZ_DIAGRAMM_STYLE = { FARBEN: FARBEN, einfuegen: einfuegen };
})();
