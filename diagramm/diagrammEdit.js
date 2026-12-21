/*
 * Diagramm-Modul, Teil 5: Bearbeiten und Gesamtschnittstelle (SPEC-066, AK-17a, AK-19 bis AK-25c).
 * Zweck: Setzt auf diagrammView.js auf und fügt Verschieben, Link anlegen, Unterseite zuordnen, Entfernen,
 * Rückgängig und Wiederholen hinzu. Das Modul ändert keine Daten selbst. Es meldet Wünsche an den handler und
 * zeichnet erst neu, wenn die Oberfläche neue Daten übergibt (api.setzeDaten).
 * Einbindung: als letztes der fünf Diagramm-Skripte. Aufruf: window.CVZ_DIAGRAMM.mount(container, handler, optionen).
 * handler: auswahl(id), linieAuswahl({von,zu,art}), verschoben({id,x,y}), linkWunsch({von,zu}),
 *   unterseiteWunsch({id,eltern,umhaengen,alt}), entfernenWunsch({von,zu,art}), rueckgaengigWunsch(), wiederholenWunsch(),
 *   briefingWunsch(id) (optional: ohne diese Funktion gibt es keinen Knopf "Briefing").
 *   Jede Wunsch-Funktion antwortet { ok: true } oder { ok: false, grund }. Fehlt eine Funktion, gilt der Wunsch als bestätigt.
 * Daten für api.setzeDaten: { knoten, kanten, rueckgaengig: boolean, wiederholen: boolean } (siehe diagrammRules.js).
 */
(function () {
  'use strict';
  if (window.CVZ_DIAGRAMM) return;

  var SCHRITT_TASTE = 16;
  var ZIEH_SCHWELLE = 4;
  var KLICK_NACH_ZIEHEN_MS = 400;
  var TEXTE = {
    link: 'Link anlegen', unterseite: 'Unterseite zuordnen', entfernen: 'Entfernen', rueckgaengig: 'Rückgängig', wiederholen: 'Wiederholen',
    waehleLinie: 'Wähle zuerst eine Linie aus.', keinGrund: 'Das geht so nicht.'
  };
  // Kurzbeschriftungen für schmale Bildschirme (das Stylesheet zeigt sie bis 480 Pixel Breite, der volle Name bleibt als aria-label).
  var KURZ = { 'link-anlegen': 'Link', unterseite: 'Unterseite', entfernen: 'Entfernen', rueckgaengig: '\u21B6', wiederholen: '\u21B7' };
  // Hinweis je Modus und Schritt: erst die Quelle, dann das Ziel.
  var MODUS_HINWEIS = {
    link: ['Tippe die Seite, von der der Link ausgehen soll.', 'Tippe jetzt die Seite, auf die der Link zeigt.'],
    unterseite: ['Tippe die Seite, die du unterordnen willst.', 'Tippe jetzt die Seite, unter die sie kommt.']
  };

  function verfuegbar() {
    var V = window.CVZ_DIAGRAMM_VIEW;
    return !!(V && typeof V.verfuegbar === 'function' && V.verfuegbar() && window.CVZ_DIAGRAMM_RULES && window.CVZ_DIAGRAMM_LAYOUT);
  }

  function mount(container, handler, optionen) {
    if (!verfuegbar() || !container) return null;
    var R = window.CVZ_DIAGRAMM_RULES, L = window.CVZ_DIAGRAMM_LAYOUT;
    var h = handler || {};
    var s = { daten: { knoten: [], kanten: [] }, auswahl: null, linie: null, modus: null, quelle: null, drag: null, klickSperre: null, rueck: false, wieder: false };

    function weiter(name, arg) {
      if (typeof h[name] !== 'function') return { ok: true };
      var r = h[name](arg);
      return r && r.ok === false ? r : { ok: true };
    }

    var ansichtHandler = {
      auswahl: function (id) { s.auswahl = id; s.linie = null; return weiter('auswahl', id); },
      linieAuswahl: function (l) { s.linie = l; s.auswahl = null; return weiter('linieAuswahl', l); }
    };
    /* Der Knopf "Briefing" erscheint in der Ansicht nur, wenn der Handler den Wunsch kennt. */
    if (typeof h.briefingWunsch === 'function') ansichtHandler.briefingWunsch = function (id) { return weiter('briefingWunsch', id); };
    var view = window.CVZ_DIAGRAMM_VIEW.mount(container, ansichtHandler, optionen);
    if (!view) return null;
    var root = view.wurzel;
    var leiste = root.querySelector('[data-role=leiste]');

    var gruppe = root.querySelector('[data-role=gruppe-bearbeiten]') || leiste;
    function neuerKnopf(aktion, text) {
      var b = document.createElement('button');
      b.setAttribute('type', 'button'); b.setAttribute('class', 'cvz-dg-btn'); b.setAttribute('data-action', aktion);
      b.setAttribute('aria-label', text); b.setAttribute('data-kurz', KURZ[aktion]); b.textContent = text;
      gruppe.appendChild(b);
      return b;
    }
    var knopfLink = neuerKnopf('link-anlegen', TEXTE.link);
    var knopfUnter = neuerKnopf('unterseite', TEXTE.unterseite);
    var knopfWeg = neuerKnopf('entfernen', TEXTE.entfernen);
    var knopfRueck = neuerKnopf('rueckgaengig', TEXTE.rueckgaengig);
    var knopfWieder = neuerKnopf('wiederholen', TEXTE.wiederholen);

    function zeigeGrund(r) { view.zeigeHinweis(r && r.grund ? r.grund : TEXTE.keinGrund); }

    function knotenEl(id) {
      var liste = root.querySelectorAll('[data-node]');
      for (var i = 0; i < liste.length; i++) if (liste[i].getAttribute('data-node') === id) return liste[i];
      return null;
    }

    function aktuellePosition(el) {
      var m = /translate\(([-\d.e]+)[ ,]+([-\d.e]+)\)/.exec(el.getAttribute('transform') || '');
      return m ? { x: parseFloat(m[1]), y: parseFloat(m[2]) } : { x: 0, y: 0 };
    }

    function setzePosition(el, p) { el.setAttribute('transform', 'translate(' + p.x + ',' + p.y + ')'); }

    // AK-21: markiert die Quelle und alle Ziele, die nicht möglich sind.
    function markiere() {
      var liste = root.querySelectorAll('[data-node]');
      for (var i = 0; i < liste.length; i++) {
        var el = liste[i], id = el.getAttribute('data-node');
        el.removeAttribute('data-quelle'); el.removeAttribute('data-gesperrt');
        if (!s.quelle) continue;
        if (id === s.quelle) el.setAttribute('data-quelle', '1');
        var r = s.modus === 'link' ? R.pruefeLink(s.daten, s.quelle, id) : R.pruefeUnterseite(s.daten, s.quelle, id);
        if (!r.ok) el.setAttribute('data-gesperrt', '1');
      }
    }

    // Zeigt, was als Nächstes zu tippen ist. Der Hinweis steht unter der Leiste und verdeckt keinen Knopf.
    var modusHinweisEl = null;
    function zeigeModusHinweis(text) {
      if (!text) {
        if (modusHinweisEl && modusHinweisEl.parentNode) modusHinweisEl.parentNode.removeChild(modusHinweisEl);
        modusHinweisEl = null;
        return;
      }
      if (!modusHinweisEl) {
        modusHinweisEl = document.createElement('div');
        modusHinweisEl.setAttribute('data-role', 'modus-hinweis'); modusHinweisEl.setAttribute('role', 'status');
        root.insertBefore(modusHinweisEl, leiste.nextSibling);
      }
      modusHinweisEl.textContent = text;
    }

    function setzeModus(modus) {
      s.modus = modus; s.quelle = null;
      knopfLink.setAttribute('aria-pressed', modus === 'link' ? 'true' : 'false');
      knopfUnter.setAttribute('aria-pressed', modus === 'unterseite' ? 'true' : 'false');
      zeigeModusHinweis(modus ? MODUS_HINWEIS[modus][0] : '');
      markiere();
    }

    function modusKlick(id) {
      if (!s.quelle) {
        if (s.modus === 'unterseite') {
          var k = R.pruefeUnterseite(s.daten, id, id);
          var istTopic = false;
          for (var i = 0; i < s.daten.knoten.length; i++) if (s.daten.knoten[i].id === id && s.daten.knoten[i].art === 'topic') istTopic = true;
          if (istTopic && !k.ok) { zeigeGrund(k); return; }
        }
        view.zeigeHinweis('');
        s.quelle = id; markiere();
        zeigeModusHinweis(MODUS_HINWEIS[s.modus][1]);
        return;
      }
      var pruef = s.modus === 'link' ? R.pruefeLink(s.daten, s.quelle, id) : R.pruefeUnterseite(s.daten, s.quelle, id);
      if (!pruef.ok) { zeigeGrund(pruef); return; }
      var antwort = s.modus === 'link'
        ? weiter('linkWunsch', { von: s.quelle, zu: id })
        : weiter('unterseiteWunsch', { id: s.quelle, eltern: id, umhaengen: !!pruef.umhaengen, alt: pruef.alt === undefined ? null : pruef.alt });
      if (antwort.ok === false) zeigeGrund(antwort); else view.zeigeHinweis('');
      setzeModus(null);
    }

    function verschiebe(id, ziel) {
      var antwort = weiter('verschoben', { id: id, x: ziel.x, y: ziel.y });
      return antwort;
    }

    function entfernen() {
      if (!s.linie) { view.zeigeHinweis(TEXTE.waehleLinie); return; }
      var antwort = weiter('entfernenWunsch', { von: s.linie.von, zu: s.linie.zu, art: s.linie.art });
      if (antwort.ok === false) zeigeGrund(antwort); else view.zeigeHinweis('');
    }

    function rueckgaengig() {
      if (!s.rueck) return;
      var a = weiter('rueckgaengigWunsch');
      if (a.ok === false) zeigeGrund(a);
    }

    function wiederholen() {
      if (!s.wieder) return;
      var a = weiter('wiederholenWunsch');
      if (a.ok === false) zeigeGrund(a);
    }

    function knotenVon(evt) { return evt.target && evt.target.closest ? evt.target.closest('[data-node]') : null; }

    // Im Modus zählen Klicks auf Knoten als Wahl des Ziels und erreichen die Auswahl nicht. Nach einem Ziehen entfällt der Klick.
    root.addEventListener('click', function (evt) {
      var el = knotenVon(evt);
      if (el && s.klickSperre && s.klickSperre.id === el.getAttribute('data-node') && Date.now() < s.klickSperre.bis) {
        s.klickSperre = null; evt.stopPropagation(); return;
      }
      if (!s.modus || !el) return;
      evt.stopPropagation();
      modusKlick(el.getAttribute('data-node'));
    }, true);

    leiste.addEventListener('click', function (evt) {
      var b = evt.target.closest ? evt.target.closest('[data-action]') : null;
      if (!b) return;
      var a = b.getAttribute('data-action');
      if (a === 'link-anlegen') setzeModus(s.modus === 'link' ? null : 'link');
      else if (a === 'unterseite') setzeModus(s.modus === 'unterseite' ? null : 'unterseite');
      else if (a === 'entfernen') entfernen();
      else if (a === 'rueckgaengig') rueckgaengig();
      else if (a === 'wiederholen') wiederholen();
    });

    // AK-19: Ziehen. Erst nach einer kleinen Schwelle, damit ein Antippen ein Antippen bleibt.
    root.addEventListener('pointerdown', function (evt) {
      if (evt.button || s.modus) return;
      var el = knotenVon(evt);
      if (!el) return;
      var id = el.getAttribute('data-node');
      s.drag = { id: id, el: el, x: evt.clientX, y: evt.clientY, start: aktuellePosition(el), bewegt: false };
    });

    root.addEventListener('pointermove', function (evt) {
      var d = s.drag;
      if (!d) return;
      var dx = evt.clientX - d.x, dy = evt.clientY - d.y;
      if (!d.bewegt) {
        if (Math.abs(dx) + Math.abs(dy) <= ZIEH_SCHWELLE) return;
        var ok = R.pruefeVerschieben(s.daten, d.id);
        if (!ok.ok) { zeigeGrund(ok); s.drag = null; return; }
        d.bewegt = true;
      }
      var k = view.getAnsicht().k || 1;
      setzePosition(d.el, { x: d.start.x + dx / k, y: d.start.y + dy / k });
    });

    root.addEventListener('pointerup', function () {
      var d = s.drag;
      s.drag = null;
      if (!d || !d.bewegt) return;
      var ziel = aktuellePosition(d.el);
      var sperre = { id: d.id, bis: Date.now() + KLICK_NACH_ZIEHEN_MS };
      s.klickSperre = sperre;
      setTimeout(function () { if (s.klickSperre === sperre) s.klickSperre = null; }, KLICK_NACH_ZIEHEN_MS);
      var antwort = verschiebe(d.id, ziel);
      if (antwort.ok === false) { setzePosition(d.el, d.start); zeigeGrund(antwort); } else view.zeigeHinweis('');
    });

    root.addEventListener('pointercancel', function () {
      var d = s.drag; s.drag = null;
      if (d && d.bewegt) setzePosition(d.el, d.start);
    });

    // AK-25: Escape bricht Ziehen und Modus ab, ohne etwas zu melden. Es beendet dann nicht zugleich das Vollbild.
    root.addEventListener('keydown', function (evt) {
      if (evt.key !== 'Escape') return;
      if (!s.drag && !s.modus) return;
      if (s.drag && s.drag.bewegt) setzePosition(s.drag.el, s.drag.start);
      s.drag = null;
      if (s.modus) setzeModus(null);
      evt.stopPropagation(); evt.preventDefault();
    }, true);

    root.addEventListener('keydown', function (evt) {
      var key = evt.key || '';
      var strg = evt.ctrlKey || evt.metaKey;
      if (strg && key.toLowerCase() === 'z') { evt.preventDefault(); if (evt.shiftKey) wiederholen(); else rueckgaengig(); return; }
      if (strg && key.toLowerCase() === 'y') { evt.preventDefault(); wiederholen(); return; }
      if (key === 'Delete') { if (s.linie) { evt.preventDefault(); entfernen(); } return; }
      if (key.indexOf('Arrow') !== 0) return;
      var el = knotenVon(evt);
      var id = el ? el.getAttribute('data-node') : s.auswahl;
      if (!id) return;
      var knoten = knotenEl(id);
      if (!knoten) return;
      evt.preventDefault();
      var ok = R.pruefeVerschieben(s.daten, id);
      if (!ok.ok) { zeigeGrund(ok); return; }
      var von = aktuellePosition(knoten);
      var nach = { x: von.x + (key === 'ArrowRight' ? SCHRITT_TASTE : key === 'ArrowLeft' ? -SCHRITT_TASTE : 0), y: von.y + (key === 'ArrowDown' ? SCHRITT_TASTE : key === 'ArrowUp' ? -SCHRITT_TASTE : 0) };
      setzePosition(knoten, nach);
      var antwort = verschiebe(id, nach);
      if (antwort.ok === false) { setzePosition(knoten, von); zeigeGrund(antwort); }
    });

    function schalte(knopf, an) {
      if (an) { knopf.removeAttribute('disabled'); knopf.setAttribute('aria-disabled', 'false'); }
      else { knopf.setAttribute('disabled', 'disabled'); knopf.setAttribute('aria-disabled', 'true'); }
    }

    // AK-24, AK-25b: neue Daten übernehmen. Zoom, Ausschnitt und Auswahl behält die Ansicht.
    function setzeDaten(daten) {
      var d = daten || {};
      s.daten = { knoten: d.knoten || [], kanten: d.kanten || [] };
      s.rueck = !!d.rueckgaengig; s.wieder = !!d.wiederholen;
      view.setzeDaten(d);
      if (s.auswahl && !knotenEl(s.auswahl)) s.auswahl = null;
      if (s.linie) {
        var noch = false;
        var kanten = root.querySelectorAll('[data-edge]');
        for (var i = 0; i < kanten.length; i++) if (kanten[i].getAttribute('data-edge') === s.linie.von + '>' + s.linie.zu) noch = true;
        if (!noch) s.linie = null;
      }
      if (s.quelle && !knotenEl(s.quelle)) setzeModus(null); else markiere();
      schalte(knopfRueck, s.rueck); schalte(knopfWieder, s.wieder);
    }

    schalte(knopfRueck, false); schalte(knopfWieder, false);
    setzeModus(null);
    return { setzeDaten: setzeDaten, zeigeHinweis: view.zeigeHinweis, getAnsicht: view.getAnsicht, zerstoeren: view.zerstoeren, wurzel: root };
  }

  window.CVZ_DIAGRAMM = { verfuegbar: verfuegbar, mount: mount };
})();
