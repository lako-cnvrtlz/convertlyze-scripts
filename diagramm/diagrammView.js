/*
 * Diagramm-Modul, Teil 4: Zeichnen (SPEC-066, AK-12 bis AK-16, AK-18, AK-18a, AK-26, AK-27).
 * Zweck: Zeichnet Knoten und Linien als SVG, zoomt, verschiebt den Ausschnitt, wählt aus und bedient sich per Tastatur.
 * Einbindung: nach diagrammStyle.js. Aufruf: window.CVZ_DIAGRAMM_VIEW.mount(container, handler, { groesse: {breite, hoehe} }).
 * Das Modul ist nur eine Ansicht. Es kennt keine Daten außer den übergebenen und meldet Wünsche über den handler.
 * Benötigtes Webflow-Element: ein leeres Element als container.
 * Alle Texte gehen über textContent oder setAttribute.
 */
(function () {
  'use strict';
  if (window.CVZ_DIAGRAMM_VIEW) return;

  var SVG_NS = 'http://www.w3.org/2000/svg';
  var ZOOM_SCHRITT_RAD = 1.12;
  var ZOOM_SCHRITT_KNOPF = 1.2;
  var ZEICHEN_JE_ZEILE = 26;
  var ZEILEN_MAX = 2;
  var ZIEH_SCHWELLE = 4;
  var TEXTE = {
    hinweis: 'Hier erscheinen deine Seiten, sobald du welche angelegt hast.',
    plus: 'Vergrößern', minus: 'Verkleinern', alles: 'Alles zeigen', vollbild: 'Vollbild', vollbildEnde: 'Vollbild beenden', briefing: 'Briefing',
    gruppe: 'Diagramm der Seitenstruktur',
    legende: { erforschung: 'Erforschung', bewertung: 'Bewertung', vergleich: 'Vergleich', entscheidung: 'Entscheidung', leer: 'Ohne Phase', hierarchie: 'Unterseite', link: 'Link' }
  };

  function teile() {
    return window.CVZ_DIAGRAMM_RULES && window.CVZ_DIAGRAMM_LAYOUT && window.CVZ_DIAGRAMM_STYLE
      && typeof window.CVZ_DIAGRAMM_RULES.pruefe === 'function'
      && typeof window.CVZ_DIAGRAMM_LAYOUT.ordneAn === 'function'
      && typeof window.CVZ_DIAGRAMM_STYLE.einfuegen === 'function';
  }

  // AK-27: Die Oberfläche fragt vor dem Einbauen, ob alle Teile da sind.
  function verfuegbar() { return !!teile(); }

  function svgEl(name, attrs) {
    var el = document.createElementNS(SVG_NS, name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    return el;
  }

  function htmlEl(name, attrs, text) {
    var el = document.createElement(name);
    for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) el.setAttribute(k, attrs[k]);
    if (text !== undefined) el.textContent = text;
    return el;
  }

  // AK-12: höchstens zwei Zeilen. Umbruch an Leerzeichen, was nicht passt, wird mit Auslassung gekürzt.
  function umbrechen(text) {
    var woerter = String(text).split(/\s+/).filter(Boolean);
    var zeilen = [];
    var aktuell = '';
    for (var i = 0; i < woerter.length; i++) {
      var kandidat = aktuell ? aktuell + ' ' + woerter[i] : woerter[i];
      if (kandidat.length <= ZEICHEN_JE_ZEILE || !aktuell) { aktuell = kandidat; continue; }
      zeilen.push(aktuell); aktuell = woerter[i];
    }
    if (aktuell) zeilen.push(aktuell);
    if (zeilen.length > ZEILEN_MAX) {
      zeilen = zeilen.slice(0, ZEILEN_MAX);
      zeilen[ZEILEN_MAX - 1] = zeilen[ZEILEN_MAX - 1] + '…';
    }
    return zeilen.map(function (z) { return z.length > ZEICHEN_JE_ZEILE ? z.slice(0, ZEICHEN_JE_ZEILE - 1) + '…' : z; });
  }

  function mount(container, handler, optionen) {
    if (!verfuegbar() || !container) return null;
    var R = window.CVZ_DIAGRAMM_RULES, L = window.CVZ_DIAGRAMM_LAYOUT, S = window.CVZ_DIAGRAMM_STYLE;
    var F = S.FARBEN, M = L.MASSE;
    var h = handler || {};
    S.einfuegen(document);

    var zustand = { daten: { knoten: [], kanten: [] }, ansicht: { k: 1, x: 0, y: 0 }, auswahl: null, linie: null, vollbild: false, hatteKnoten: false, ziehen: null, ziehenBewegt: false, angefasst: false, passMass: null };
    var groesse = (optionen && optionen.groesse) || { breite: 800, hoehe: 500 };

    var root = htmlEl('div', { 'class': 'cvz-dg', 'data-diagramm': '1', tabindex: '-1' });
    var svg = svgEl('svg', { 'data-role': 'flaeche', role: 'group', 'aria-label': TEXTE.gruppe });
    var ansichtG = svgEl('g', { 'data-role': 'ansicht' });
    var kantenG = svgEl('g', { 'data-role': 'linien' });
    var knotenG = svgEl('g', { 'data-role': 'knoten' });
    ansichtG.appendChild(kantenG); ansichtG.appendChild(knotenG); svg.appendChild(ansichtG);

    // Die Leiste hat zwei Gruppen: Ansicht (hier) und Bearbeiten (füllt diagrammEdit.js). Auf dem Handy steht jede in einer Zeile.
    var leiste = htmlEl('div', { 'data-role': 'leiste' });
    var gruppeAnsicht = htmlEl('div', { 'data-role': 'gruppe-ansicht' });
    leiste.appendChild(gruppeAnsicht);
    leiste.appendChild(htmlEl('div', { 'data-role': 'gruppe-bearbeiten' }));
    function knopf(aktion, text, label) {
      var b = htmlEl('button', { type: 'button', 'class': 'cvz-dg-btn', 'data-action': aktion, 'aria-label': label }, text);
      gruppeAnsicht.appendChild(b);
      return b;
    }
    knopf('zoom-in', '+', TEXTE.plus);
    knopf('zoom-out', '-', TEXTE.minus);
    knopf('alles-zeigen', TEXTE.alles, TEXTE.alles);
    var vollbildKnopf = knopf('vollbild', TEXTE.vollbild, TEXTE.vollbild);
    /* Der Knopf steht nur, solange eine Seite ausgewählt ist und der Planer den Wunsch entgegennimmt. */
    var briefingKnopf = null;
    function briefingKnopfAbgleichen() {
      var soll = typeof h.briefingWunsch === 'function' && !!zustand.auswahl;
      if (soll && !briefingKnopf) {
        briefingKnopf = htmlEl('button', { type: 'button', 'class': 'cvz-dg-btn', 'data-action': 'briefing', 'aria-label': TEXTE.briefing }, TEXTE.briefing);
        gruppeAnsicht.appendChild(briefingKnopf);
      } else if (!soll && briefingKnopf) {
        if (briefingKnopf.parentNode) briefingKnopf.parentNode.removeChild(briefingKnopf);
        briefingKnopf = null;
      }
    }
    var legendeEl = htmlEl('div', { 'data-role': 'legende' });
    var meldungEl = null;
    var hinweisEl = null;

    root.appendChild(svg); root.appendChild(leiste); root.appendChild(legendeEl);
    container.appendChild(root);

    function flaecheGroesse() {
      var r = svg.getBoundingClientRect ? svg.getBoundingClientRect() : null;
      if (r && r.width > 0 && r.height > 0) return { breite: r.width, hoehe: r.height };
      return groesse;
    }

    function ansichtAnwenden() {
      var a = zustand.ansicht;
      ansichtG.setAttribute('transform', 'translate(' + a.x + ',' + a.y + ') scale(' + a.k + ')');
    }

    function zoomUm(faktor, px, py) {
      zustand.angefasst = true;
      var a = zustand.ansicht;
      var nk = L.begrenzeZoom(a.k * faktor);
      var f = nk / a.k;
      a.x = px - (px - a.x) * f;
      a.y = py - (py - a.y) * f;
      a.k = nk;
      ansichtAnwenden();
    }

    function allesZeigen() {
      var layout = L.ordneAn(zustand.daten);
      var g = flaecheGroesse();
      zustand.ansicht = L.einpassen(layout.box, g);
      zustand.passMass = { breite: g.breite, hoehe: g.hoehe };
      zustand.angefasst = false;
      ansichtAnwenden();
    }

    // Die Fläche ist beim ersten Zeichnen oft noch nicht eingebaut oder ändert später ihre Breite (Drehen, Fenster, Vollbild).
    // Solange die Person den Ausschnitt nicht selbst verändert hat, wird er an die aktuelle Größe angepasst.
    function nachpassen() {
      if (!zustand.hatteKnoten || zustand.angefasst || !zustand.passMass) return;
      var g = flaecheGroesse();
      if (Math.abs(g.breite - zustand.passMass.breite) > 1 || Math.abs(g.hoehe - zustand.passMass.hoehe) > 1) allesZeigen();
    }

    function lokal(evt) {
      var r = svg.getBoundingClientRect ? svg.getBoundingClientRect() : { left: 0, top: 0 };
      return { x: (evt.clientX || 0) - (r.left || 0), y: (evt.clientY || 0) - (r.top || 0) };
    }

    function farbeVon(n) {
      if (n.art === 'topic') return F.topic;
      return F[n.phase] && n.phase !== 'topic' && n.phase !== 'conversion' ? F[n.phase] : F.leer;
    }

    function linienPfad(a, b) {
      var x1 = a.x + M.w / 2, y1 = a.y + M.h, x2 = b.x + M.w / 2, y2 = b.y;
      var d = Math.max(30, Math.abs(y2 - y1) / 2);
      return 'M' + x1 + ' ' + y1 + ' C' + x1 + ' ' + (y1 + d) + ' ' + x2 + ' ' + (y2 - d) + ' ' + x2 + ' ' + y2;
    }

    function zeichne() {
      var layout = L.ordneAn(zustand.daten);
      var pos = layout.pos;
      var nachId = {};
      zustand.daten.knoten.forEach(function (n) { nachId[n.id] = n; });
      while (kantenG.firstChild) kantenG.removeChild(kantenG.firstChild);
      while (knotenG.firstChild) knotenG.removeChild(knotenG.firstChild);

      zustand.daten.kanten.forEach(function (e) {
        var von = nachId[e.von], zu = nachId[e.zu];
        var istLink = e.art === 'link';
        var farbe = istLink ? F.link : F.hierarchie;
        var dash = istLink ? '6 4' : '';
        var label = istLink
          ? 'Link von ' + R.kurz(von.name) + ' nach ' + R.kurz(zu.name)
          : 'Unterseite von ' + R.kurz(von.name) + ' zu ' + R.kurz(zu.name);
        var g = svgEl('g', { 'data-edge': e.von + '>' + e.zu, 'data-art': e.art, tabindex: '0', role: 'button', 'aria-label': label, fill: 'none', stroke: farbe });
        if (dash) g.setAttribute('stroke-dasharray', dash);
        var d = linienPfad(pos[e.von], pos[e.zu]);
        var sichtbar = svgEl('path', { 'data-role': 'linie', d: d, 'stroke-width': '2', stroke: farbe });
        if (dash) sichtbar.setAttribute('stroke-dasharray', dash);
        var treffer = svgEl('path', { 'data-role': 'treffer', d: d, 'stroke-width': '24', stroke: 'transparent' });
        g.appendChild(treffer); g.appendChild(sichtbar);
        if (zustand.linie === e.von + '>' + e.zu) g.setAttribute('data-selected', '1');
        kantenG.appendChild(g);
      });

      zustand.daten.knoten.forEach(function (n) {
        var p = pos[n.id];
        var farbe = farbeVon(n);
        var typ = String(n.typ == null ? '' : n.typ);
        var label = R.kurz(n.name) + ', ' + typ + (n.phase ? ', ' + (TEXTE.legende[n.phase] || n.phase) : '');
        var g = svgEl('g', { 'data-node': n.id, tabindex: '0', role: 'button', 'aria-label': label, transform: 'translate(' + p.x + ',' + p.y + ')' });
        if (zustand.auswahl === n.id) g.setAttribute('data-selected', '1');
        g.appendChild(svgEl('rect', { 'data-role': 'node-rahmen', x: '0', y: '0', width: String(M.w), height: String(M.h), fill: F.hintergrund, stroke: farbe, 'stroke-width': '2' }));
        var zeilen = umbrechen(R.kurz(n.name));
        zeilen.forEach(function (z, i) {
          var t = svgEl('text', { 'data-role': 'node-name', x: '12', y: String(28 + i * 18), fill: F.text, 'font-size': '14', 'font-weight': '600' });
          t.textContent = z; g.appendChild(t);
        });
        var tt = svgEl('text', { 'data-role': 'node-typ', x: '12', y: String(M.h - 12), fill: F.gedaempft, 'font-size': '11' });
        tt.textContent = typ; g.appendChild(tt);
        knotenG.appendChild(g);
      });

      legendeAufbauen();
      hinweisAufbauen();
    }

    // AK-12: Die Legende nennt nur Farben und Linienarten, die im Diagramm vorkommen.
    function legendeAufbauen() {
      while (legendeEl.firstChild) legendeEl.removeChild(legendeEl.firstChild);
      var vorhanden = {};
      zustand.daten.knoten.forEach(function (n) {
        if (n.art === 'topic') return;
        vorhanden[F[n.phase] && TEXTE.legende[n.phase] && n.phase !== 'leer' ? n.phase : 'leer'] = true;
      });
      zustand.daten.kanten.forEach(function (e) { vorhanden[e.art] = true; });
      ['erforschung', 'bewertung', 'vergleich', 'entscheidung', 'leer', 'hierarchie', 'link'].forEach(function (schluessel) {
        if (!vorhanden[schluessel]) return;
        var punkt = htmlEl('span', { 'data-legende': schluessel });
        var strich = htmlEl('i', {});
        strich.style.borderTopColor = F[schluessel];
        if (schluessel === 'link') strich.style.borderTopStyle = 'dashed';
        punkt.appendChild(strich);
        punkt.appendChild(document.createTextNode(TEXTE.legende[schluessel]));
        legendeEl.appendChild(punkt);
      });
      legendeEl.style.display = legendeEl.firstChild ? '' : 'none';
    }

    // AK-18: leeres Diagramm oder nur das Topic zeigt einen Hinweis.
    function hinweisAufbauen() {
      if (hinweisEl && hinweisEl.parentNode) hinweisEl.parentNode.removeChild(hinweisEl);
      hinweisEl = null;
      if (zustand.daten.knoten.length > 1) return;
      hinweisEl = htmlEl('div', { 'data-role': 'hinweis' }, TEXTE.hinweis);
      root.appendChild(hinweisEl);
    }

    function waehle(id) {
      zustand.auswahl = id; zustand.linie = null;
      Array.prototype.forEach.call(knotenG.querySelectorAll('[data-node]'), function (el) {
        if (el.getAttribute('data-node') === id) el.setAttribute('data-selected', '1'); else el.removeAttribute('data-selected');
      });
      Array.prototype.forEach.call(kantenG.querySelectorAll('[data-edge]'), function (el) { el.removeAttribute('data-selected'); });
      briefingKnopfAbgleichen();
      if (typeof h.auswahl === 'function') h.auswahl(id);
    }

    function waehleLinie(el) {
      var teile2 = el.getAttribute('data-edge').split('>');
      zustand.auswahl = null; zustand.linie = el.getAttribute('data-edge');
      briefingKnopfAbgleichen();
      Array.prototype.forEach.call(knotenG.querySelectorAll('[data-node]'), function (n) { n.removeAttribute('data-selected'); });
      Array.prototype.forEach.call(kantenG.querySelectorAll('[data-edge]'), function (k) {
        if (k === el) k.setAttribute('data-selected', '1'); else k.removeAttribute('data-selected');
      });
      if (typeof h.linieAuswahl === 'function') h.linieAuswahl({ von: teile2[0], zu: teile2[1], art: el.getAttribute('data-art') });
    }

    function vollbildUmschalten(an) {
      zustand.vollbild = an;
      if (an) root.setAttribute('data-vollbild', '1'); else root.removeAttribute('data-vollbild');
      vollbildKnopf.textContent = an ? TEXTE.vollbildEnde : TEXTE.vollbild;
      vollbildKnopf.setAttribute('aria-label', an ? TEXTE.vollbildEnde : TEXTE.vollbild);
      if (!an) vollbildKnopf.focus();
      nachpassen();
    }

    /* Erst das Vollbild beenden, dann melden: Sonst liegt das Briefing noch unter der Vollbildfläche. */
    function briefingOeffnen() {
      var id = zustand.auswahl;
      if (!id || typeof h.briefingWunsch !== 'function') return;
      if (zustand.vollbild) vollbildUmschalten(false);
      h.briefingWunsch(id);
    }

    function onWheel(evt) {
      if (!(evt.ctrlKey || evt.metaKey) && !zustand.vollbild) return;
      evt.preventDefault();
      var p = lokal(evt);
      zoomUm(evt.deltaY < 0 ? ZOOM_SCHRITT_RAD : 1 / ZOOM_SCHRITT_RAD, p.x, p.y);
    }

    function onPointerDown(evt) {
      if (evt.button) return;
      if (evt.target.closest && evt.target.closest('[data-node],[data-edge]')) return;
      zustand.ziehen = { x: evt.clientX, y: evt.clientY, ax: zustand.ansicht.x, ay: zustand.ansicht.y };
      zustand.ziehenBewegt = false;
      try { if (evt.pointerId !== undefined && svg.setPointerCapture) svg.setPointerCapture(evt.pointerId); } catch (e) { /* nicht überall verfügbar */ }
    }

    function onPointerMove(evt) {
      var z = zustand.ziehen;
      if (!z) return;
      var dx = evt.clientX - z.x, dy = evt.clientY - z.y;
      if (Math.abs(dx) + Math.abs(dy) > ZIEH_SCHWELLE) zustand.ziehenBewegt = true;
      if (zustand.ziehenBewegt) zustand.angefasst = true;
      zustand.ansicht.x = z.ax + dx; zustand.ansicht.y = z.ay + dy;
      ansichtAnwenden();
    }

    function onPointerUp() { zustand.ziehen = null; }

    function onClick(evt) {
      var t = evt.target;
      var knoten = t.closest ? t.closest('[data-node]') : null;
      if (knoten) { waehle(knoten.getAttribute('data-node')); return; }
      var linie = t.closest ? t.closest('[data-edge]') : null;
      if (linie) { waehleLinie(linie); return; }
      if (zustand.ziehenBewegt) { zustand.ziehenBewegt = false; return; }
      waehle(null);
    }

    function onKeyDown(evt) {
      if (evt.key === 'Escape' && zustand.vollbild) { evt.preventDefault(); vollbildUmschalten(false); return; }
      if (evt.key !== 'Enter' && evt.key !== ' ') return;
      var t = evt.target;
      var knoten = t.closest ? t.closest('[data-node]') : null;
      if (knoten) { evt.preventDefault(); waehle(knoten.getAttribute('data-node')); return; }
      var linie = t.closest ? t.closest('[data-edge]') : null;
      if (linie) { evt.preventDefault(); waehleLinie(linie); }
    }

    svg.addEventListener('wheel', onWheel, { passive: false });
    svg.addEventListener('pointerdown', onPointerDown);
    svg.addEventListener('pointermove', onPointerMove);
    svg.addEventListener('pointerup', onPointerUp);
    svg.addEventListener('pointercancel', onPointerUp);
    svg.addEventListener('click', onClick);
    svg.addEventListener('keydown', onKeyDown);
    root.addEventListener('keydown', function (evt) { if (evt.key === 'Escape' && zustand.vollbild && evt.target === root) { vollbildUmschalten(false); } });
    leiste.addEventListener('click', function (evt) {
      var b = evt.target.closest ? evt.target.closest('[data-action]') : null;
      if (!b) return;
      var a = b.getAttribute('data-action');
      var m = flaecheGroesse();
      if (a === 'zoom-in') zoomUm(ZOOM_SCHRITT_KNOPF, m.breite / 2, m.hoehe / 2);
      else if (a === 'zoom-out') zoomUm(1 / ZOOM_SCHRITT_KNOPF, m.breite / 2, m.hoehe / 2);
      else if (a === 'alles-zeigen') allesZeigen();
      else if (a === 'vollbild') vollbildUmschalten(!zustand.vollbild);
      else if (a === 'briefing') briefingOeffnen();
    });

    function setzeMeldung(text) {
      if (meldungEl && meldungEl.parentNode) meldungEl.parentNode.removeChild(meldungEl);
      meldungEl = null;
      if (!text) return;
      meldungEl = htmlEl('div', { 'data-role': 'meldung', role: 'status' }, text);
      root.appendChild(meldungEl);
    }

    // AK-6: Fehler in den Daten werden genannt, der Rest wird gezeichnet.
    function setzeDaten(daten) {
      var geprueft = R.pruefe(daten);
      zustand.daten = { knoten: geprueft.knoten, kanten: geprueft.kanten };
      var ids = {};
      geprueft.knoten.forEach(function (n) { ids[n.id] = true; });
      if (zustand.auswahl && !ids[zustand.auswahl]) zustand.auswahl = null;
      briefingKnopfAbgleichen();
      var linienIds = {};
      geprueft.kanten.forEach(function (e) { linienIds[e.von + '>' + e.zu] = true; });
      if (zustand.linie && !linienIds[zustand.linie]) zustand.linie = null;
      zeichne();
      setzeMeldung(geprueft.fehler.length ? geprueft.fehler[0].text : '');
      if (!zustand.hatteKnoten && geprueft.knoten.length > 0) { zustand.hatteKnoten = true; allesZeigen(); } else { nachpassen(); ansichtAnwenden(); }
    }

    function zeigeHinweis(text) { setzeMeldung(text ? String(text) : ''); }
    function getAnsicht() { return { k: zustand.ansicht.k, x: zustand.ansicht.x, y: zustand.ansicht.y }; }
    function zerstoeren() {
      window.removeEventListener('resize', nachpassen);
      window.removeEventListener('orientationchange', nachpassen);
      if (root.parentNode) root.parentNode.removeChild(root);
    }

    window.addEventListener('resize', nachpassen);
    window.addEventListener('orientationchange', nachpassen);

    ansichtAnwenden();
    return { setzeDaten: setzeDaten, zeigeHinweis: zeigeHinweis, getAnsicht: getAnsicht, zerstoeren: zerstoeren, wurzel: root };
  }

  window.CVZ_DIAGRAMM_VIEW = { verfuegbar: verfuegbar, mount: mount };
})();
