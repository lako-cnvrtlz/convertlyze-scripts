/*
 * Seitenplaner, Scheibe 2: Abbildung eines Topics aufs Diagramm-Modul (SPEC-065 AK-30, SPEC-066).
 * Zweck: Macht aus Topic, Seiten, Hierarchie und Links die Knoten und Linien, die das Diagramm-Modul zeichnet.
 * Der Stand wird nur gelesen, nie verändert. Reine Rechnung: kein Browser, kein Speicher.
 * Einbindung: nach planerFields.js. Ergebnis: window.CVZ_PLANNER_GRAPH.zuDiagramm(topic, stand) liefert { knoten, kanten }.
 * Knoten: das Topic (art topic), je Seite art conversion, pillar oder seite, mit Typname und Phase (leer, wenn keine) und
 * den gespeicherten Lagen x und y, sofern vorhanden. Linien: art hierarchie (Topic zu Seiten ohne übergeordnete Seite,
 * Pillar Page zu ihren Unterseiten) und art link (in Pfeilrichtung).
 */
(function () {
  'use strict';
  if (window._cvlyPlannerGraphInit) return;
  var F = window.CVZ_PLANNER_FIELDS;
  if (!F) return;
  window._cvlyPlannerGraphInit = true;

  function typName(stand, id) {
    var i;
    for (i = 0; i < F.types.length; i++) if (F.types[i].id === id) return F.types[i].label;
    var eigene = (stand && stand.eigene_typen) || [];
    for (i = 0; i < eigene.length; i++) if (eigene[i].id === id) return eigene[i].name;
    return 'Unbekannter Typ';
  }

  function art(p) { return p.typ === 'conversion' ? 'conversion' : (p.typ === 'pillar' ? 'pillar' : 'seite'); }

  function zuDiagramm(topic, stand) {
    var knoten = [{ id: topic.id, name: topic.name, art: 'topic' }];
    var kanten = [];
    var bekannt = {};
    topic.seiten.forEach(function (p) { bekannt[p.id] = true; });
    topic.seiten.forEach(function (p) {
      var k = { id: p.id, name: p.titel, art: art(p), typ: (p.status_live ? '✓ Live · ' : '') + typName(stand, p.typ), phase: p.phase || '' };
      if (typeof p.x === 'number' && isFinite(p.x) && typeof p.y === 'number' && isFinite(p.y)) { k.x = p.x; k.y = p.y; }
      knoten.push(k);
      var eltern = p.eltern_id && bekannt[p.eltern_id] ? p.eltern_id : topic.id;
      kanten.push({ von: eltern, zu: p.id, art: 'hierarchie' });
    });
    topic.links.forEach(function (l) {
      if (bekannt[l.von] && bekannt[l.zu]) kanten.push({ von: l.von, zu: l.zu, art: 'link' });
    });
    return { knoten: knoten, kanten: kanten };
  }

  window.CVZ_PLANNER_GRAPH = { zuDiagramm: zuDiagramm };
})();
