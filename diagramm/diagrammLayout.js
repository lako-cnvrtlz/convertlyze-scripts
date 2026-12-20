/*
 * Diagramm-Modul, Teil 2: Anordnung und Ausschnitt (SPEC-066, AK-1 bis AK-5a, AK-14).
 * Zweck: Berechnet für jeden Knoten eine Position als Baum von oben nach unten und rechnet Zoom und Einpassen.
 * Einbindung: nach diagrammRules.js. Keine Webflow-Elemente nötig.
 * Reine Rechenlogik: kein Browser, kein Speicher, kein Zufall. Gleiche Eingabe ergibt immer gleiche Positionen.
 * Von Hand verschobene Knoten (x und y als Zahlen) behalten ihre Lage, alle anderen werden bei jedem Aufruf angeordnet.
 * Maße und Zoomgrenzen entsprechen dem Strategie-Diagramm, damit beide gleich aussehen (ADR-0022).
 */
(function () {
  'use strict';
  if (window.CVZ_DIAGRAMM_LAYOUT) return;

  var MASSE = { w: 210, h: 84, gapX: 36, gapY: 86 };
  var ZOOM = { min: 0.25, max: 2.5, einpassenMax: 1.2, rand: 32 };
  var PHASEN = { erforschung: 0, bewertung: 1, vergleich: 2, entscheidung: 3 };
  var OHNE_PHASE = 4;

  function istZahl(v) { return typeof v === 'number' && isFinite(v); }

  function phasenRang(knoten) {
    var r = PHASEN[knoten.phase];
    return r === undefined ? OHNE_PHASE : r;
  }

  // AK-1 bis AK-5: Baum von oben nach unten. Blätter stehen nebeneinander, Eltern über der Mitte ihrer Kinder.
  // Lose Seiten ohne übergeordnete Seite stehen als eigene Bäume rechts neben dem Topic.
  function ordneAn(daten) {
    var liste = (daten && daten.knoten) || [];
    var kantenListe = (daten && daten.kanten) || [];
    var nachId = {};
    var eltern = {};
    var kinder = {};
    var i;
    for (i = 0; i < liste.length; i++) { nachId[liste[i].id] = liste[i]; kinder[liste[i].id] = []; }
    for (i = 0; i < kantenListe.length; i++) {
      var k = kantenListe[i];
      if (k.art !== 'hierarchie' || !nachId[k.von] || !nachId[k.zu] || k.von === k.zu) continue;
      if (eltern[k.zu] !== undefined) continue; // nur die erste übergeordnete Seite zählt
      eltern[k.zu] = k.von;
      kinder[k.von].push(k.zu);
    }

    // AK-3: Phasen sortieren, gleiche Phasen behalten die Reihenfolge der Übergabe (stabil über den Index).
    var index = {};
    for (i = 0; i < liste.length; i++) index[liste[i].id] = i;
    function nachPhase(a, b) {
      var d = phasenRang(nachId[a]) - phasenRang(nachId[b]);
      return d !== 0 ? d : index[a] - index[b];
    }

    var wurzeln = [];
    for (i = 0; i < liste.length; i++) if (eltern[liste[i].id] === undefined) wurzeln.push(liste[i].id);
    wurzeln.sort(function (a, b) {
      var ta = nachId[a].art === 'topic' ? 0 : 1;
      var tb = nachId[b].art === 'topic' ? 0 : 1;
      return ta !== tb ? ta - tb : index[a] - index[b];
    });

    var schritt = MASSE.w + MASSE.gapX;
    var zeile = MASSE.h + MASSE.gapY;
    var auto = {};
    var naechstes = 0;
    var besucht = {};

    function platziere(id, tiefe) {
      if (besucht[id]) return;
      besucht[id] = true;
      var kids = kinder[id].slice().sort(nachPhase).filter(function (c) { return !besucht[c]; });
      var x;
      if (!kids.length) {
        x = naechstes * schritt;
        naechstes++;
      } else {
        for (var c = 0; c < kids.length; c++) platziere(kids[c], tiefe + 1);
        var erstes = auto[kids[0]];
        var letztes = auto[kids[kids.length - 1]];
        x = (erstes.x + letztes.x) / 2;
      }
      auto[id] = { x: x, y: tiefe * zeile };
    }
    for (i = 0; i < wurzeln.length; i++) platziere(wurzeln[i], 0);
    // Knoten in einer Schleife ohne Wurzel (kaputte Daten) werden trotzdem angeordnet.
    for (i = 0; i < liste.length; i++) if (!besucht[liste[i].id]) platziere(liste[i].id, 0);

    var pos = {};
    var minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    for (i = 0; i < liste.length; i++) {
      var n = liste[i];
      var fest = istZahl(n.x) && istZahl(n.y);
      var p = fest ? { x: n.x, y: n.y, fest: true } : { x: auto[n.id].x, y: auto[n.id].y, fest: false };
      pos[n.id] = p;
      if (p.x < minX) minX = p.x;
      if (p.y < minY) minY = p.y;
      if (p.x + MASSE.w > maxX) maxX = p.x + MASSE.w;
      if (p.y + MASSE.h > maxY) maxY = p.y + MASSE.h;
    }
    var box = liste.length ? { minX: minX, minY: minY, maxX: maxX, maxY: maxY } : null;
    return { pos: pos, box: box };
  }

  // AK-5a: "Alle neu anordnen" entfernt jede gespeicherte Lage. Die Eingabe bleibt unverändert.
  function ohneFesteLagen(daten) {
    var knoten = ((daten && daten.knoten) || []).map(function (n) {
      var kopie = {};
      for (var key in n) if (Object.prototype.hasOwnProperty.call(n, key) && key !== 'x' && key !== 'y') kopie[key] = n[key];
      return kopie;
    });
    var kanten = ((daten && daten.kanten) || []).map(function (e) { return { von: e.von, zu: e.zu, art: e.art }; });
    return { knoten: knoten, kanten: kanten };
  }

  // AK-14: Zoom zwischen 25 und 250 Prozent.
  function begrenzeZoom(k) {
    if (!istZahl(k)) return 1;
    return Math.max(ZOOM.min, Math.min(ZOOM.max, k));
  }

  // AK-14: "Alles zeigen" passt den Ausschnitt an alle Knoten an, aber nie über 120 Prozent.
  function einpassen(box, ansicht) {
    if (!box || !ansicht || !(ansicht.breite > 0) || !(ansicht.hoehe > 0)) return { k: 1, x: 0, y: 0 };
    var rand = ZOOM.rand;
    var w = box.maxX - box.minX;
    var h = box.maxY - box.minY;
    var k = Math.min((ansicht.breite - rand * 2) / w, (ansicht.hoehe - rand * 2) / h, ZOOM.einpassenMax);
    k = Math.max(ZOOM.min, k);
    return {
      k: k,
      x: rand + (ansicht.breite - rand * 2 - w * k) / 2 - box.minX * k,
      y: rand + (ansicht.hoehe - rand * 2 - h * k) / 2 - box.minY * k
    };
  }

  window.CVZ_DIAGRAMM_LAYOUT = {
    MASSE: MASSE,
    ZOOM: ZOOM,
    ordneAn: ordneAn,
    ohneFesteLagen: ohneFesteLagen,
    begrenzeZoom: begrenzeZoom,
    einpassen: einpassen
  };
})();
