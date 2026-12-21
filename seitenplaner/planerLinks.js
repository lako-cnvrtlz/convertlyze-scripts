/*
 * Seitenplaner, Scheibe 2: Links, Aufbau und Lagen (SPEC-065 AK-23, AK-30, AK-30a bis AK-30c).
 * Zweck: Reine Rechenlogik für Links anlegen und entfernen, Seiten unter eine Pillar Page hängen oder lösen,
 * Lagen im Diagramm speichern und den Aufbau eines Topics sichern und wiederherstellen (für Rückgängig).
 * Einbindung: nach planerCore.js. Kein Browser, kein Speicher, keine Oberfläche.
 * Ergebnis: window.CVZ_PLANNER_LINKS. Jede Funktion verändert den übergebenen Stand und antwortet mit
 * { ok: true, ... } oder { ok: false, grund }. Bei einem Fehler bleibt der Stand unverändert.
 * Die Sicherung enthält nur den Aufbau (übergeordnete Seite, Lage, Links), nie Titel, Phasen, Typen oder Briefings.
 */
(function () {
  'use strict';
  if (window._cvlyPlannerLinksInit) return;
  var C = window.CVZ_PLANNER_CORE;
  if (!C) return;
  window._cvlyPlannerLinksInit = true;

  function fail(grund) { return { ok: false, grund: grund }; }
  function isStr(v) { return typeof v === 'string'; }
  function zahl(v) { return typeof v === 'number' && isFinite(v); }
  function uid() { return 'l' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function findTopic(stand, topicId) {
    var topics = (stand && stand.topics) || [];
    for (var i = 0; i < topics.length; i++) if (topics[i].id === topicId) return topics[i];
    return null;
  }

  function findPage(topic, pageId) {
    for (var i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === pageId) return topic.seiten[i];
    return null;
  }

  // AK-23: Ankertext und Grund sind Pflicht, kein Selbstlink, kein Duplikat, höchstens 150 Links je Topic.
  function addLink(stand, topicId, input) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var von = input && input.von, zu = input && input.zu;
    if (!findPage(topic, von) || !findPage(topic, zu)) return fail('seite');
    if (von === zu) return fail('selbst');
    var anker = isStr(input.ankertext) ? input.ankertext.trim() : '';
    var grund = isStr(input.grund) ? input.grund.trim() : '';
    if (!anker || !grund) return fail('text');
    if (topic.links.length >= C.LIMITS.linksPerTopic) return fail('limit_links');
    for (var i = 0; i < topic.links.length; i++) if (topic.links[i].von === von && topic.links[i].zu === zu) return fail('doppelt');
    var link = { id: uid(), von: von, zu: zu, ankertext: anker, grund: grund };
    topic.links.push(link);
    return { ok: true, link: link };
  }

  function removeLink(stand, topicId, linkId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    for (var i = 0; i < topic.links.length; i++) {
      if (topic.links[i].id === linkId) { topic.links.splice(i, 1); return { ok: true }; }
    }
    return fail('link');
  }

  // Ist kandidat eine Unterseite (auf beliebiger Ebene) von seite?
  function istNachfahre(topic, seite, kandidat) {
    var gesehen = 0;
    var cur = findPage(topic, kandidat);
    while (cur && cur.eltern_id) {
      if (cur.eltern_id === seite) return true;
      if (++gesehen > topic.seiten.length) return false;
      cur = findPage(topic, cur.eltern_id);
    }
    return false;
  }

  // AK-30: Nur Pillar Pages haben Unterseiten (Regel aus Scheibe 1). elternId null löst die Zuordnung (direkt unter dem Topic).
  function setParent(stand, topicId, pageId, elternId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var seite = findPage(topic, pageId);
    if (!seite) return fail('seite');
    var alt = seite.eltern_id || null;
    if (elternId === null || elternId === undefined) {
      if (alt === null) return fail('gleich');
      seite.eltern_id = null;
      return { ok: true, alt: alt };
    }
    var eltern = findPage(topic, elternId);
    if (!eltern) return fail('seite');
    if (elternId === pageId) return fail('schleife');
    if (eltern.typ !== 'pillar') return fail('eltern_typ');
    if (istNachfahre(topic, pageId, elternId)) return fail('schleife');
    if (alt === elternId) return fail('gleich');
    seite.eltern_id = elternId;
    return { ok: true, alt: alt };
  }

  // AK-5: Lage nur als endliche Zahlen.
  function setPosition(stand, topicId, pageId, x, y) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var seite = findPage(topic, pageId);
    if (!seite) return fail('seite');
    if (!zahl(x) || !zahl(y)) return fail('position');
    seite.x = x; seite.y = y;
    return { ok: true };
  }

  // AK-5a: entfernt alle gespeicherten Lagen und nennt, wie viele Seiten eine hatten.
  function clearPositions(stand, topicId) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    var anzahl = 0;
    topic.seiten.forEach(function (p) {
      if ('x' in p || 'y' in p) anzahl++;
      delete p.x; delete p.y;
    });
    return { ok: true, anzahl: anzahl };
  }

  // AK-30a: Sicherung des Aufbaus. Briefings, Titel, Phasen und Typen bleiben draußen.
  function snapshot(topic) {
    var seiten = {};
    topic.seiten.forEach(function (p) {
      var e = { eltern_id: p.eltern_id || null };
      if (zahl(p.x) && zahl(p.y)) { e.x = p.x; e.y = p.y; }
      seiten[p.id] = e;
    });
    return {
      seiten: seiten,
      links: topic.links.map(function (l) { return { id: l.id, von: l.von, zu: l.zu, ankertext: l.ankertext, grund: l.grund }; })
    };
  }

  // AK-30a, AK-30c: Stellt den Aufbau wieder her. Fehlende Seiten werden übersprungen, eine übergeordnete Seite,
  // die es nicht mehr gibt oder keine Pillar Page mehr ist, wird zu "direkt unter dem Topic".
  function restore(stand, topicId, snap) {
    var topic = findTopic(stand, topicId);
    if (!topic) return fail('topic');
    if (!snap || !snap.seiten || !Array.isArray(snap.links)) return fail('sicherung');
    topic.seiten.forEach(function (p) {
      var e = snap.seiten[p.id];
      if (!e) return;
      var eltern = e.eltern_id ? findPage(topic, e.eltern_id) : null;
      p.eltern_id = eltern && eltern.typ === 'pillar' && eltern.id !== p.id ? eltern.id : null;
      if (zahl(e.x) && zahl(e.y)) { p.x = e.x; p.y = e.y; } else { delete p.x; delete p.y; }
    });
    topic.links = snap.links.filter(function (l) { return findPage(topic, l.von) && findPage(topic, l.zu); }).map(function (l) {
      return { id: l.id, von: l.von, zu: l.zu, ankertext: l.ankertext, grund: l.grund };
    });
    return { ok: true };
  }

  window.CVZ_PLANNER_LINKS = {
    addLink: addLink, removeLink: removeLink, setParent: setParent,
    setPosition: setPosition, clearPositions: clearPositions, snapshot: snapshot, restore: restore
  };
})();
