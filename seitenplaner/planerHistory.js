/*
 * Seitenplaner, Scheibe 2: Rückgängig und Wiederholen (SPEC-065 AK-30a bis AK-30c).
 * Zweck: Hält je Topic bis zu 20 Schritte, nur im Arbeitsspeicher (nach dem Neuladen weg).
 * Ein Schritt ist die Sicherung des Aufbaus vor einer Änderung (übergeordnete Seiten, Lagen, Links) aus
 * planerLinks.js. Titel, Phasen, Typen und Briefings gehören nie dazu und bleiben bei Rückgängig stehen.
 * Einbindung: nach planerLinks.js. Kein Browser, keine Oberfläche.
 * Ablauf: Änderungen am Aufbau laufen über aendere(). Nur eine gelungene Änderung wird zum Schritt.
 * Wer Seiten anlegt oder löscht, importiert oder Typ oder Phase ändert, ruft zuruecksetzen() oder alleZuruecksetzen() auf.
 * Ergebnis: window.CVZ_PLANNER_HISTORY.
 */
(function () {
  'use strict';
  if (window._cvlyPlannerHistoryInit) return;
  var L = window.CVZ_PLANNER_LINKS;
  if (!L) return;
  window._cvlyPlannerHistoryInit = true;

  var MAX_SCHRITTE = 20;

  function fail(grund) { return { ok: false, grund: grund }; }

  function findTopic(stand, topicId) {
    var topics = (stand && stand.topics) || [];
    for (var i = 0; i < topics.length; i++) if (topics[i].id === topicId) return topics[i];
    return null;
  }

  function neu() { return { topics: {} }; }

  function eintrag(h, topicId) {
    if (!h.topics[topicId]) h.topics[topicId] = { zurueck: [], vor: [] };
    return h.topics[topicId];
  }

  // Führt die Änderung aus. Gelingt sie, wird der Aufbau von vorher zum neuen Schritt und "Wiederholen" ist vorbei.
  function aendere(h, stand, topicId, aenderung) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var vorher = L.snapshot(topic);
    var r = aenderung();
    if (r && r.ok) {
      var e = eintrag(h, topicId);
      e.zurueck.push(vorher);
      while (e.zurueck.length > MAX_SCHRITTE) e.zurueck.shift();
      e.vor = [];
    }
    return r;
  }

  // Tauscht den Aufbau gegen den obersten Schritt von "von" und legt den bisherigen Aufbau auf "nach".
  function tausche(h, stand, topicId, richtung) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var e = eintrag(h, topicId);
    var von = richtung === 'zurueck' ? e.zurueck : e.vor;
    var nach = richtung === 'zurueck' ? e.vor : e.zurueck;
    if (!von.length) return fail('leer');
    var jetzt = L.snapshot(topic);
    var ziel = von[von.length - 1];
    var r = L.restore(stand, topicId, ziel);
    if (!r.ok) return r;
    von.pop();
    nach.push(jetzt);
    while (nach.length > MAX_SCHRITTE) nach.shift();
    return { ok: true };
  }

  function rueckgaengig(h, stand, topicId) { return tausche(h, stand, topicId, 'zurueck'); }
  function wiederholen(h, stand, topicId) { return tausche(h, stand, topicId, 'vor'); }

  function kannRueckgaengig(h, topicId) { return !!(h.topics[topicId] && h.topics[topicId].zurueck.length); }
  function kannWiederholen(h, topicId) { return !!(h.topics[topicId] && h.topics[topicId].vor.length); }

  function anzahl(h, topicId) {
    var e = h.topics[topicId];
    return { rueckgaengig: e ? e.zurueck.length : 0, wiederholen: e ? e.vor.length : 0 };
  }

  function zuruecksetzen(h, topicId) { delete h.topics[topicId]; }
  function alleZuruecksetzen(h) { h.topics = {}; }

  window.CVZ_PLANNER_HISTORY = {
    MAX_SCHRITTE: MAX_SCHRITTE,
    neu: neu, aendere: aendere, rueckgaengig: rueckgaengig, wiederholen: wiederholen,
    kannRueckgaengig: kannRueckgaengig, kannWiederholen: kannWiederholen,
    anzahl: anzahl, zuruecksetzen: zuruecksetzen, alleZuruecksetzen: alleZuruecksetzen
  };
})();
