(function () {
  'use strict';
  if (window.CVZ_CS_STEPSCROLL) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie vor dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Zweck: Beim Wechsel zwischen den Schritten des Formulars soll der Anfang des Schritts sichtbar sein (Fortschrittsleiste), nicht das Ende.
  // Ursache des alten Verhaltens: Das Hauptskript leert beim Schrittwechsel den Container. Die Seite wird kurz sehr niedrig, der Browser
  // setzt die Scrollposition ans Seitenende, und der neue Schritt erscheint erst danach. Man sieht dann nur den leeren unteren Rand.
  //   hold(root, offset): Wird vor dem Leeren aufgerufen. Merkt sich die Zielposition (Oberkante des Containers abzüglich offset für eine
  //     feste Seitennavigation) und gibt der Seite Mindesthöhe. Liefert eine Funktion, die nach dem Leeren aufgerufen wird.
  // Gescrollt wird nur nach oben und nur, wenn die Oberkante des Containers über dem Sichtbereich liegt. Das Skript rechnet nichts nach und
  // ändert keine Inhalte. Fehlt es, verhält sich das Hauptskript wie bisher.

  function hold(root, offset) {
    if (!root || typeof root.getBoundingClientRect !== 'function') return function () {};
    var target = Math.max(0, Math.round(root.getBoundingClientRect().top + window.scrollY - (offset || 0)));
    // Mindesthöhe, damit die Seite beim Leeren nicht unter die Höhe fällt, die für die Zielposition nötig ist. Sonst begrenzt der Browser
    // die Scrollposition schon vor dem Aufbau des neuen Schritts.
    root.style.minHeight = Math.max(0, window.innerHeight - (offset || 0)) + 'px';
    return function () {
      if (window.scrollY > target) window.scrollTo({ top: target, left: 0, behavior: 'instant' });
    };
  }

  window.CVZ_CS_STEPSCROLL = { hold: hold };
})();
