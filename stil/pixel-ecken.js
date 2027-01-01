/* Pixel-Ecken: Jede sichtbare Box (Karte, Button, Feld, Label) bekommt gestufte Ecken.
 * Einbindung: Website, Fußbereich, als registriertes Skript. Benötigte Webflow-Elemente: keine.
 * Läuft vorerst nur auf der Testadresse (webflow.io).
 * Es werden nur die vier Eckquadrate ausgeschnitten. Alles, was über eine Box hinausragt
 * (Menüs, Hinweise, Marken, Fokusrahmen), bleibt sichtbar.
 */
(function () {
  'use strict';
  if (window._cvzPixelInit) return;
  window._cvzPixelInit = true;
  if (!/\.webflow\.io$/.test(window.location.hostname)) return;

  var AUSSEN = '-999px';
  var NIE = /^(HTML|BODY|TABLE|THEAD|TBODY|TFOOT|TR|TD|TH|BR|HR|SCRIPT|STYLE|SVG|IFRAME|VIDEO|CANVAS|OPTION)$/;

  function weg(x) { return x ? 'calc(100% - ' + x + 'px)' : '100%'; }

  /* Fläche weit um die Box herum, mit vier Löchern an den Ecken. */
  function form(loch) {
    var start = AUSSEN + ' ' + AUSSEN;
    var weit = 'calc(100% + 999px)';
    var punkte = [start, weit + ' ' + AUSSEN, weit + ' ' + weit, AUSSEN + ' ' + weit, start];
    [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(function (ecke) {
      var teil = loch.map(function (p) {
        /* Punkte auf der Außenkante 1px nach außen, sonst bleibt eine feine Linie stehen. */
        var x = p[0] ? (ecke[0] ? weg(p[0]) : p[0] + 'px') : (ecke[0] ? 'calc(100% + 1px)' : '-1px');
        var y = p[1] ? (ecke[1] ? weg(p[1]) : p[1] + 'px') : (ecke[1] ? 'calc(100% + 1px)' : '-1px');
        return x + ' ' + y;
      });
      punkte = punkte.concat(teil, [teil[0], start]);
    });
    return 'polygon(evenodd,' + punkte.join(',') + ')';
  }

  /* Rahmenstücke entlang der Stufen, damit ein Rahmen an den Ecken nicht unterbrochen ist. */
  function rahmen(stuecke) {
    var bilder = [], lagen = [], groessen = [];
    ['left top', 'right top', 'right bottom', 'left bottom'].forEach(function (ecke) {
      var s = ecke.split(' ');
      stuecke.forEach(function (t) {
        bilder.push('linear-gradient(var(--pix-c),var(--pix-c))');
        lagen.push(s[0] + ' ' + t[0] + 'px ' + s[1] + ' ' + t[1] + 'px');
        groessen.push(t[2] + ' ' + t[3]);
      });
    });
    return 'background-image:' + bilder.join(',') + '!important;background-position:' + lagen.join(',') +
      '!important;background-size:' + groessen.join(',') + '!important;background-repeat:no-repeat!important;' +
      'background-origin:border-box!important';
  }

  var w = 'var(--pix-w)';
  var css =
    '*:not([type="radio"]){border-radius:0!important}' +
    /* Zusammenhängende Tab-Leisten werden zu einzelnen Buttons, sonst stoßen gerade und gestufte Kanten aufeinander. */
    '.cvad .cvad-tabs{border:0!important;gap:6px!important;margin-bottom:6px!important}' +
    '.cvad .cvad-tab{border:1px solid #35565C!important}' +
    '.cvad .cvad-tab[aria-selected="true"]{border-color:#A9C9C4!important}' +
    '.cvbt-tabs{gap:6px!important}' +
    '.cvbt-tabs label+label{border-left-width:1px!important;border-left-style:solid!important}' +
    '[data-pix="gross"]{clip-path:' + form([[0, 0], [12, 0], [12, 4], [4, 4], [4, 12], [0, 12]]) + '}' +
    '[data-pix="klein"]{clip-path:' + form([[0, 0], [3, 0], [3, 3], [0, 3]]) + '}' +
    '[data-pix="gross"][data-pix-rand]{' + rahmen([
      [12, 0, w, '4px'], [4, 4, 'calc(8px + ' + w + ')', w], [4, 4, w, 'calc(8px + ' + w + ')'], [0, 12, 'calc(4px + ' + w + ')', w]
    ]) + '}' +
    '[data-pix="klein"][data-pix-rand]{' + rahmen([[3, 0, w, '3px'], [0, 3, 'calc(3px + ' + w + ')', w]]) + '}';
  var style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  function sichtbareFarbe(farbe) {
    return farbe !== 'transparent' && !/^rgba\(.*, 0\)$/.test(farbe);
  }

  function hintergrundDahinter(el) {
    for (var p = el.parentElement; p; p = p.parentElement) {
      var farbe = getComputedStyle(p).backgroundColor;
      if (sichtbareFarbe(farbe)) return farbe;
    }
    return '';
  }

  /* Entscheidet nur nach dem Aussehen, nicht nach Klassennamen. */
  function pruefen(el) {
    if (NIE.test(el.tagName.toUpperCase()) || el.ownerSVGElement) return null;
    if (el.type === 'radio' || el.type === 'checkbox' || el.type === 'range') return null;
    var breite = el.offsetWidth, hoehe = el.offsetHeight;
    if (breite < 24 || hoehe < 18) return null;
    if (breite >= document.documentElement.clientWidth - 2) return null;
    var s = getComputedStyle(el);
    if (s.display === 'inline' || s.clipPath !== 'none') return null;
    var dicke = [s.borderTopWidth, s.borderRightWidth, s.borderBottomWidth, s.borderLeftWidth].map(parseFloat);
    var umrandet = dicke.every(function (d) { return d > 0; }) && sichtbareFarbe(s.borderTopColor);
    var flaeche = (sichtbareFarbe(s.backgroundColor) && s.backgroundColor !== hintergrundDahinter(el)) ||
      s.backgroundImage.indexOf('gradient') > -1;
    var bild = el.tagName === 'IMG' && breite >= 200;
    if (!umrandet && !flaeche && !bild) return null;
    return {
      art: hoehe >= 160 && breite >= 240 ? 'gross' : 'klein',
      rand: umrandet && s.backgroundImage === 'none' ? [s.borderTopColor, dicke[0] + 'px'] : null
    };
  }

  function setzen(el, name, wert) {
    if (el.style.getPropertyValue(name) !== wert) el.style.setProperty(name, wert);
  }

  function anwenden(wurzeln) {
    var alle = new Set();
    wurzeln.forEach(function (wurzel) {
      if (!wurzel.isConnected) return;
      alle.add(wurzel);
      wurzel.querySelectorAll('*').forEach(function (el) { alle.add(el); });
    });
    /* Erst alles zurücksetzen, dann messen, dann setzen: so wird das ursprüngliche Aussehen bewertet. */
    alle.forEach(function (el) {
      el.removeAttribute('data-pix');
      el.removeAttribute('data-pix-rand');
    });
    var ergebnisse = [];
    alle.forEach(function (el) {
      var e = pruefen(el);
      if (e) ergebnisse.push([el, e]);
    });
    ergebnisse.forEach(function (paar) {
      var el = paar[0], e = paar[1];
      el.setAttribute('data-pix', e.art);
      if (!e.rand) return;
      el.setAttribute('data-pix-rand', '');
      setzen(el, '--pix-c', e.rand[0]);
      setzen(el, '--pix-w', e.rand[1]);
    });
  }

  var offen = new Set(), geplant;
  function planen(el) {
    offen.add(el);
    if (geplant) return;
    geplant = setTimeout(function () {
      var wurzeln = Array.from(offen);
      offen.clear();
      geplant = 0;
      anwenden(wurzeln);
    }, 120);
  }

  function ohneBewegung(stil) {
    return (stil || '').replace(/(--pix-[cw]|transform|opacity|transition[a-z-]*|will-change)\s*:[^;]*;?/g, '').trim();
  }

  function start() {
    anwenden([document.body]);
    new MutationObserver(function (liste) {
      liste.forEach(function (m) {
        if (m.target.nodeType !== 1) return;
        /* Eigene Rahmenwerte und reine Bewegungen ändern nichts daran, was eine Box ist. */
        if (m.attributeName === 'style' && ohneBewegung(m.oldValue) === ohneBewegung(m.target.getAttribute('style'))) return;
        planen(m.target);
      });
    }).observe(document.body, {
      childList: true, subtree: true, attributes: true, attributeOldValue: true,
      attributeFilter: ['class', 'style', 'open', 'hidden', 'aria-selected', 'aria-expanded']
    });
    /* Manche Rundgänge schalten nur per Auswahlknopf und CSS um, ohne dass sich im Aufbau etwas ändert. */
    document.addEventListener('change', function (e) {
      if (e.target.parentElement) planen(e.target.parentElement);
    });
    var neu = function () { planen(document.body); };
    window.addEventListener('load', neu);
    window.addEventListener('resize', neu);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start);
  else start();
})();
