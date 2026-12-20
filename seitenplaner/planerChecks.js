/*
 * Seitenplaner, Scheibe 2: Prüfliste (SPEC-065 AK-25 bis AK-29).
 * Zweck: Prüft den Aufbau eines Topics mit vier Regeln und liefert eine Liste von Einträgen.
 * Einbindung: nach planerCore.js. Reine Rechenlogik: kein Browser, keine anderen Planer-Module, keine Änderung am Stand.
 * Ergebnis: window.CVZ_PLANNER_CHECKS.pruefe(topic) liefert { eintraege: [{ regel, seite_id, text }] }.
 * Regeln: ohne_anschluss (kein Link rein oder raus, die Hierarchie zählt nicht), ohne_weg (kein Weg über Links in
 * Pfeilrichtung zu einer Conversion-Seite), ohne_pillar_link (Unterseite ohne Link zu ihrer Pillar Page),
 * keine_conversion (Hinweis auf Topic-Ebene, seite_id ist dann null).
 */
(function () {
  'use strict';
  if (window._cvlyPlannerChecksInit) return;
  window._cvlyPlannerChecksInit = true;

  var TEXTE = {
    ohne_anschluss: 'Ohne Anschluss: Die Seite hat weder einen eingehenden noch einen ausgehenden Link.',
    ohne_weg: 'Ohne Weg zur Conversion-Seite: Von dieser Seite führt kein Weg über Links zu einer Conversion-Seite.',
    ohne_pillar_link: 'Ohne Link zur Pillar Page: Die Unterseite verlinkt nicht auf ihre Pillar Page.',
    keine_conversion: 'Dieses Topic hat noch keine Conversion-Seite. Lege eine an, damit Links ein Ziel haben.'
  };

  function pruefe(topic) {
    var eintraege = [];
    if (!topic || !Array.isArray(topic.seiten) || topic.seiten.length === 0) return { eintraege: eintraege };
    var seiten = topic.seiten;
    var links = Array.isArray(topic.links) ? topic.links : [];
    var bekannt = {}, i;
    seiten.forEach(function (p) { bekannt[p.id] = p; });

    // Nur Links zwischen bekannten Seiten zählen.
    var gueltig = links.filter(function (l) { return l && bekannt[l.von] && bekannt[l.zu]; });
    var verbunden = {}, rueckwaerts = {};
    gueltig.forEach(function (l) {
      verbunden[l.von] = true; verbunden[l.zu] = true;
      (rueckwaerts[l.zu] = rueckwaerts[l.zu] || []).push(l.von);
    });

    function eintrag(regel, seiteId) { eintraege.push({ regel: regel, seite_id: seiteId, text: TEXTE[regel] }); }

    var conversion = seiten.filter(function (p) { return p.typ === 'conversion'; });

    // Seiten, von denen aus eine Conversion-Seite erreichbar ist: Suche rückwärts über die Links, ohne Endlosschleife.
    var erreicht = {};
    var offen = conversion.map(function (p) { return p.id; });
    conversion.forEach(function (p) { erreicht[p.id] = true; });
    while (offen.length) {
      var ziel = offen.pop();
      (rueckwaerts[ziel] || []).forEach(function (von) {
        if (!erreicht[von]) { erreicht[von] = true; offen.push(von); }
      });
    }

    for (i = 0; i < seiten.length; i++) if (!verbunden[seiten[i].id]) eintrag('ohne_anschluss', seiten[i].id);

    if (conversion.length) {
      for (i = 0; i < seiten.length; i++) if (!erreicht[seiten[i].id]) eintrag('ohne_weg', seiten[i].id);
    }

    for (i = 0; i < seiten.length; i++) {
      var p = seiten[i];
      var eltern = p.eltern_id ? bekannt[p.eltern_id] : null;
      if (!eltern || eltern.typ !== 'pillar') continue;
      var hatLink = gueltig.some(function (l) { return l.von === p.id && l.zu === eltern.id; });
      if (!hatLink) eintrag('ohne_pillar_link', p.id);
    }

    if (!conversion.length) eintrag('keine_conversion', null);
    return { eintraege: eintraege };
  }

  window.CVZ_PLANNER_CHECKS = { pruefe: pruefe, TEXTE: TEXTE };
})();
