/*
 * Seitenplaner, Scheibe 2: Diagramm-Ansicht (SPEC-065 AK-30 bis AK-31, AK-5a, SPEC-066, ADR-0022).
 * Zweck: Bindet das Diagramm-Modul (CVZ_DIAGRAMM) in den Planer ein. Das Modul ist nur eine Ansicht: Es meldet Wünsche
 * (verschieben, Link, Unterseite, entfernen, rückgängig, wiederholen), der Planer prüft sie, ändert den Stand über
 * planerLinks.js und planerHistory.js und liefert dem Modul danach die neuen Daten.
 * Das Modul bleibt je Topic bestehen, solange der Planer offen ist, damit Zoom und Ausschnitt beim Neuzeichnen nicht verloren gehen.
 * Fehlt das Modul oder meldet es "nicht verfügbar", gibt es keinen Umschalter und der Baum bleibt voll nutzbar (AK-31).
 * Einbindung: nach planerGraph.js und planerLinksUi.js, vor planerUi.js.
 * Ergebnis: window.CVZ_PLANNER_DIAGRAM_UI
 */
(function () {
  'use strict';
  if (window._cvlyPlannerDiagramUiInit) return;
  var K = window.CVZ_PLANNER_LINKS;
  var H = window.CVZ_PLANNER_HISTORY;
  var G = window.CVZ_PLANNER_GRAPH;
  var LU = window.CVZ_PLANNER_LINKS_UI;
  if (!K || !H || !G || !LU) return;
  window._cvlyPlannerDiagramUiInit = true;

  var GROESSE = { breite: 900, hoehe: 520 };
  var TEXTE = {
    keinTopicVerschieben: 'Das Topic bleibt an seinem Platz.',
    keinLinkAnsTopic: 'Links vom oder zum Topic gibt es nicht. Verlinke Seiten untereinander.',
    schonUnterTopic: 'Diese Seite hängt schon direkt unter dem Topic. Die Linie lässt sich nicht entfernen.',
    keinLink: 'Diesen Link gibt es nicht mehr.',
    nichtsZurueck: 'Es gibt nichts zum Zurücknehmen.',
    nichtsWieder: 'Es gibt nichts zu wiederholen.',
    verschieben: 'Die Seite konnte nicht verschoben werden.',
    nichtDa: 'Das Diagramm ist gerade nicht verfügbar.',
    fehler: 'Das Diagramm konnte nicht aufgebaut werden. Du siehst stattdessen den Baum. Fehlermeldung: '
  };

  function verfuegbar() {
    var M = window.CVZ_DIAGRAMM;
    return !!(M && typeof M.verfuegbar === 'function' && M.verfuegbar() && typeof M.mount === 'function');
  }

  function findTopic(stand, id) {
    for (var i = 0; i < stand.topics.length; i++) if (stand.topics[i].id === id) return stand.topics[i];
    return null;
  }
  function findPage(topic, id) {
    for (var i = 0; i < topic.seiten.length; i++) if (topic.seiten[i].id === id) return topic.seiten[i];
    return null;
  }
  function titel(topic, id) { var p = findPage(topic, id); return p ? p.titel : 'Unbekannte Seite'; }
  function grundText(r) { return LU.MESSAGES[r.grund] || LU.MESSAGES.sonst; }

  function aktiv(ctx, topic) {
    return verfuegbar() && !!ctx.ui.ansicht && ctx.ui.ansicht[topic.id] === 'diagramm';
  }

  // Liefert dem Modul den aktuellen Stand dieses Topics samt den Flags für Rückgängig und Wiederholen.
  function liefere(e, ctx) {
    var topic = findTopic(ctx.stand(), e.topicId);
    if (!topic || !e.api) return;
    var d = G.zuDiagramm(topic, ctx.stand());
    d.rueckgaengig = H.kannRueckgaengig(ctx.hist, topic.id);
    d.wiederholen = H.kannWiederholen(ctx.hist, topic.id);
    e.api.setzeDaten(d);
  }

  function handlerFuer(e) {
    function lage() {
      var ctx = e.ctx;
      return { ctx: ctx, topic: findTopic(ctx.stand(), e.topicId) };
    }
    return {
      auswahl: function (id) {
        var l = lage();
        if (!l.topic || !findPage(l.topic, id)) return { ok: true };
        l.ctx.ui.selected = { topicId: l.topic.id, pageId: id };
        l.ctx.render();
        return { ok: true };
      },
      /* Das Briefing liegt unter dem Diagramm. Das Diagramm hat das Vollbild vorher beendet, sonst bliebe es verdeckt. */
      briefingWunsch: function (id) {
        var l = lage();
        if (!l.topic || !findPage(l.topic, id)) return { ok: true };
        var host = document.querySelector('[data-role=briefing-host]');
        if (host && typeof host.scrollIntoView === 'function') host.scrollIntoView({ block: 'start' });
        return { ok: true };
      },
      verschoben: function (w) {
        var l = lage();
        if (!l.topic) return { ok: false, grund: TEXTE.verschieben };
        if (w.id === l.topic.id) return { ok: false, grund: TEXTE.keinTopicVerschieben };
        var r = LU.aendere(l.ctx, l.topic, function () { return K.setPosition(l.ctx.stand(), l.topic.id, w.id, w.x, w.y); });
        if (!r.ok) return { ok: false, grund: TEXTE.verschieben };
        l.ctx.render();
        return { ok: true };
      },
      linkWunsch: function (w) {
        var l = lage();
        if (!l.topic) return { ok: false, grund: TEXTE.verschieben };
        if (w.von === l.topic.id || w.zu === l.topic.id) return { ok: false, grund: TEXTE.keinLinkAnsTopic };
        LU.openLinkForm(l.ctx, l.topic, w.von, w.zu);
        return { ok: true };
      },
      unterseiteWunsch: function (w) {
        var l = lage();
        if (!l.topic) return { ok: false, grund: TEXTE.verschieben };
        var eltern = w.eltern === l.topic.id ? null : w.eltern;
        var r = LU.aendere(l.ctx, l.topic, function () { return K.setParent(l.ctx.stand(), l.topic.id, w.id, eltern); });
        if (!r.ok) return { ok: false, grund: grundText(r) };
        l.ctx.render();
        return { ok: true };
      },
      entfernenWunsch: function (w) {
        var l = lage();
        if (!l.topic) return { ok: false, grund: TEXTE.verschieben };
        var ctx = l.ctx, topic = l.topic;
        if (w.art === 'link') {
          var link = null;
          topic.links.forEach(function (x) { if (x.von === w.von && x.zu === w.zu) link = x; });
          if (!link) return { ok: false, grund: TEXTE.keinLink };
          ctx.ask('Den Link "' + link.ankertext + '" von "' + titel(topic, w.von) + '" zu "' + titel(topic, w.zu) + '" entfernen? Du kannst das mit Rückgängig zurücknehmen.', function () {
            LU.aendere(ctx, topic, function () { return K.removeLink(ctx.stand(), topic.id, link.id); });
          });
          return { ok: true };
        }
        if (w.von === topic.id) return { ok: false, grund: TEXTE.schonUnterTopic };
        ctx.ask('Die Zuordnung von "' + titel(topic, w.zu) + '" zu "' + titel(topic, w.von) + '" aufheben? Die Seite hängt danach direkt unter dem Topic.', function () {
          LU.aendere(ctx, topic, function () { return K.setParent(ctx.stand(), topic.id, w.zu, null); });
        });
        return { ok: true };
      },
      rueckgaengigWunsch: function () { return schritt(lage(), 'rueckgaengig', TEXTE.nichtsZurueck); },
      wiederholenWunsch: function () { return schritt(lage(), 'wiederholen', TEXTE.nichtsWieder); }
    };
  }

  function schritt(l, name, leerText) {
    if (!l.topic) return { ok: false, grund: leerText };
    var r = H[name](l.ctx.hist, l.ctx.stand(), l.topic.id);
    if (!r.ok) return { ok: false, grund: leerText };
    l.ctx.persist();
    l.ctx.render();
    return { ok: true };
  }

  function eintrag(ctx, topic) {
    var map = ctx.ui.diagramme = ctx.ui.diagramme || {};
    var ids = {};
    ctx.stand().topics.forEach(function (t) { ids[t.id] = true; });
    Object.keys(map).forEach(function (id) {
      if (ids[id]) return;
      if (map[id].api) map[id].api.zerstoeren();
      delete map[id];
    });
    var e = map[topic.id];
    if (!e) {
      e = map[topic.id] = { topicId: topic.id, ctx: ctx, host: ctx.el('div', { 'data-role': 'diagram-host' }), api: null };
      e.api = window.CVZ_DIAGRAMM.mount(e.host, handlerFuer(e), { groesse: GROESSE });
    }
    e.ctx = ctx;
    return e;
  }

  // Die gewählte Ansicht im Umschalter ist gefüllt, damit man auf dem Handy sieht, was gerade aktiv ist.
  var STIL_ID = 'cvz-planner-diagram-style';
  function stilEinfuegen(ctx) {
    if (document.getElementById(STIL_ID)) return;
    var css = '.cvz-pl [data-role=view-switch] button[aria-pressed="true"]{background:var(--cvz-pl-accent);color:var(--cvz-pl-bg);}';
    document.head.appendChild(ctx.el('style', { id: STIL_ID, text: css }));
  }

  // Umschalter Baum und Diagramm. Ohne verfügbares Modul gibt es ihn nicht.
  function umschalter(ctx, topic) {
    if (!verfuegbar()) return null;
    stilEinfuegen(ctx);
    var an = aktiv(ctx, topic);
    function wahl(text, aktion, ziel) {
      var b = ctx.button(text, aktion, function () {
        ctx.ui.ansicht = ctx.ui.ansicht || {};
        ctx.ui.ansicht[topic.id] = ziel;
        ctx.render();
      });
      b.setAttribute('aria-pressed', (ziel === 'diagramm') === an ? 'true' : 'false');
      return b;
    }
    return ctx.el('div', { role: 'group', 'aria-label': 'Ansicht', 'data-role': 'view-switch' }, [wahl('Baum', 'view-tree', 'baum'), wahl('Diagramm', 'view-diagram', 'diagramm')]);
  }

  // Ein Fehler beim Aufbau oder beim Befüllen zeigt einen Hinweis mit der Meldung und den Baum (baum liefert ihn),
  // statt eine leere Fläche zu hinterlassen. Die Ansicht steht danach auf "Baum".
  function fehlerAnsicht(ctx, topic, err, baum) {
    ctx.ui.ansicht = ctx.ui.ansicht || {};
    ctx.ui.ansicht[topic.id] = 'baum';
    var meldung = err && err.message ? String(err.message) : 'unbekannt';
    var kinder = [ctx.el('p', { 'data-role': 'diagram-error', role: 'alert', class: 'cvz-pl-error', text: TEXTE.fehler + meldung })];
    var b = baum ? baum() : null;
    if (b) kinder.push(b);
    return ctx.el('div', { 'data-role': 'diagram-fallback' }, kinder);
  }

  function panel(ctx, topic, baum) {
    var e;
    try {
      e = eintrag(ctx, topic);
      if (!e.api) return ctx.el('p', { class: 'cvz-pl-muted', text: TEXTE.nichtDa });
      liefere(e, ctx);
    } catch (err) {
      if (e && e.api && e.api.zerstoeren) { try { e.api.zerstoeren(); } catch (ignore) { /* schon kaputt */ } }
      if (ctx.ui.diagramme) delete ctx.ui.diagramme[topic.id];
      return fehlerAnsicht(ctx, topic, err, baum);
    }
    var mitLage = topic.seiten.filter(function (p) { return typeof p.x === 'number' && typeof p.y === 'number'; }).length;
    var neu = ctx.button('Alle neu anordnen', 'reset-layout', function () {
      var t = findTopic(ctx.stand(), topic.id);
      var n = t ? t.seiten.filter(function (p) { return typeof p.x === 'number' && typeof p.y === 'number'; }).length : 0;
      ctx.ask('Alle eigenen Positionen löschen? ' + ctx.plural(n, 'Seite hat', 'Seiten haben') + ' eine eigene Lage. Das Diagramm ordnet sich danach neu an. Du kannst das mit Rückgängig zurücknehmen.', function () {
        LU.aendere(ctx, topic, function () { return K.clearPositions(ctx.stand(), topic.id); });
      });
    });
    neu.disabled = mitLage === 0;
    return ctx.el('div', { 'data-role': 'diagram-panel' }, [e.host, neu]);
  }

  window.CVZ_PLANNER_DIAGRAM_UI = { verfuegbar: verfuegbar, aktiv: aktiv, umschalter: umschalter, panel: panel };
})();
