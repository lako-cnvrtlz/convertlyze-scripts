/**
 * Convertlyze: Vergleich mit den Wettbewerbern im Analyse-Report
 *
 * Zeigt im Abschnitt Differenzierung oben die Schlussfolgerungen (was sagen alle, was nur du, was zeigen
 * andere, was sagt niemand) und darunter zugeklappt die Tabelle mit der Textstelle zu jeder Aussage.
 * Die Daten liefert die API geprüft im Feld wettbewerb_vergleich der Analyse. Fehlt es, erscheint nichts.
 *
 * Einbinden (Webflow, Report-Seite, vor </body>, NACH report.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT>/analyse/wettbewerb-vergleich.js"></script>
 *
 * Benötigte Elemente: keine eigenen. Das Script hängt sich an den Abschnitt
 * .section-deep-dive-differenzierung, den report.js aufbaut, und wartet auf cvz:report-ready.
 */
(function () {
  'use strict';
  if (window._cvlyComparisonInit) return;
  window._cvlyComparisonInit = true;

  // ── Konfiguration ──────────────────────────────────────────────────────────
  var TARGET = '.section-deep-dive-differenzierung .cvz-cards';
  var GRUPPEN = [
    ['alle', 'Das sagen alle'],
    ['beide', 'Das sagt ihr beide'],
    ['nur_du', 'Das sagst nur du'],
    ['andere', 'Das zeigen andere, du nicht'],
    ['niemand', 'Das sagt niemand']
  ];
  var TEXTE = {
    titel: 'Dein Vergleich',
    gelesen: ' (auf den gelesenen Seiten)',
    ohneSchluss: 'Auf den verglichenen Seiten haben wir keinen klaren Unterschied gefunden. Die Einzelheiten stehen in der Tabelle.',
    vorschlag: 'Vorschlag: ',
    tabelle: 'Vergleich im Einzelnen',
    kriterium: 'Kriterium',
    eigene: 'Deine Seite',
    leer: 'Auf der Seite nicht gefunden',
    unbelegt: 'Nicht eindeutig erkannt',
    beleg: 'Textstelle',
    anderes: 'Anderes Angebot: ',
    grundlage: 'Verglichen wurden nur die eingetragenen Seiten, nicht die Produkte dahinter. Was wir auf einer Seite nicht gefunden haben, kann es trotzdem geben.'
  };
  var CSS =
    '.cvz-vgl{padding:18px 20px;border:1px solid rgba(255,255,255,.07);background:rgba(255,255,255,.03);color:#EDF3F1;font-size:14px;line-height:1.6;overflow-wrap:anywhere}' +
    '.cvz-vgl h3{margin:0 0 12px;font-size:16px;line-height:1.3;color:#EDF3F1}' +
    '.cvz-vgl h4{margin:0 0 6px;font-size:14px;line-height:1.4;color:#A9C9C4}' +
    '.cvz-vgl p{margin:0}' +
    '.cvz-vgl-gruppe{margin:0 0 16px}' +
    '.cvz-vgl-punkt{padding:0 0 0 12px;border-left:3px solid rgba(255,255,255,.12)}' +
    '.cvz-vgl-punkt + .cvz-vgl-punkt{margin-top:10px}' +
    '.cvz-vgl-vorschlag{margin-top:4px;color:#EDF3F1}' +
    '.cvz-vgl-vorschlag b{font-weight:600}' +
    '.cvz-vgl-tabelle > summary{color:#EDF3F1;font-weight:600}' +
    '.cvz-vgl table{width:100%;margin-top:12px;border-collapse:collapse;table-layout:fixed}' +
    '.cvz-vgl th,.cvz-vgl td{padding:10px;border:1px solid rgba(255,255,255,.08);text-align:left;vertical-align:top}' +
    '.cvz-vgl th{color:#EDF3F1;font-weight:600}' +
    '.cvz-vgl th a{color:#A9C9C4}' +
    '.cvz-vgl-klein{display:block;margin-top:2px;font-size:12px;font-weight:400;color:#B7CAC6}' +
    '.cvz-vgl-leer{color:#B7CAC6}' +
    '.cvz-vgl td details{margin-top:6px;font-size:12px;color:#B7CAC6}' +
    '.cvz-vgl-grundlage{margin-top:12px!important;font-size:12px;color:#B7CAC6}' +
    // Am Smartphone ein Block je Kriterium, damit niemand seitlich scrollen muss
    '@media(max-width:767px){' +
    '.cvz-vgl{padding:14px}' +
    '.cvz-vgl table,.cvz-vgl tbody,.cvz-vgl tr,.cvz-vgl tbody th,.cvz-vgl td{display:block;width:auto}' +
    '.cvz-vgl thead{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}' +
    '.cvz-vgl tr{margin-top:12px;border:1px solid rgba(255,255,255,.08)}' +
    '.cvz-vgl tbody th,.cvz-vgl td{border:0;border-bottom:1px solid rgba(255,255,255,.08)}' +
    '.cvz-vgl td::before{content:attr(data-seite);display:block;font-size:12px;color:#A9C9C4}' +
    '}';

  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    // textContent, weil die Texte von fremden Websites und aus der KI stammen
    if (text) e.textContent = text;
    return e;
  }
  function anhaengen(eltern, kinder) { kinder.forEach(function (k) { if (k) eltern.appendChild(k); }); return eltern; }
  function klappe(klasse, titel) {
    // cvz-fold: Pfeil, Tastaturfokus und Aufklappen beim Drucken kommen aus report.js
    var d = el('details', 'cvz-fold ' + klasse);
    d.appendChild(el('summary', '', titel));
    return d;
  }
  function seitenName(s) { return s.eigene ? TEXTE.eigene : s.name; }

  function schluesse(v) {
    var alle = Array.isArray(v.schluesse) ? v.schluesse : [];
    var lueckenhaft = Array.isArray(v.nicht_gelesen) && v.nicht_gelesen.length > 0;
    var gruppen = GRUPPEN.map(function (g) {
      var punkte = alle.filter(function (s) { return s && s.art === g[0] && s.text; });
      if (!punkte.length) return null;
      var box = el('div', 'cvz-vgl-gruppe');
      box.appendChild(el('h4', '', g[1] + (g[0] === 'nur_du' && lueckenhaft ? TEXTE.gelesen : '')));
      punkte.forEach(function (s) {
        var vorschlag = el('p', 'cvz-vgl-vorschlag');
        anhaengen(vorschlag, [el('b', '', TEXTE.vorschlag), document.createTextNode(s.vorschlag || '')]);
        box.appendChild(anhaengen(el('div', 'cvz-vgl-punkt'), [el('p', '', s.text), s.vorschlag ? vorschlag : null]));
      });
      return box;
    }).filter(Boolean);
    return gruppen.length ? gruppen : [el('p', 'cvz-vgl-gruppe', TEXTE.ohneSchluss)];
  }

  function kopfzelle(s) {
    var th = el('th');
    th.scope = 'col';
    if (/^https?:\/\//i.test(s.adresse || '')) {
      var a = el('a', '', seitenName(s));
      a.href = s.adresse; a.target = '_blank'; a.rel = 'noopener nofollow';
      th.appendChild(a);
    } else th.appendChild(el('span', '', seitenName(s)));
    if (!s.eigene && s.vergleichbar === false) th.appendChild(el('span', 'cvz-vgl-klein', TEXTE.anderes + (s.angebot || '')));
    return th;
  }

  function datenzelle(z, s) {
    var td = el('td');
    td.setAttribute('data-seite', seitenName(s) + (!s.eigene && s.vergleichbar === false ? ' (anderes Angebot)' : ''));
    if (!z || !z.text) { td.appendChild(el('span', 'cvz-vgl-leer', z === 'unbelegt' ? TEXTE.unbelegt : TEXTE.leer)); return td; }
    td.appendChild(el('span', '', z.text));
    if (z.beleg) {
      var d = klappe('', TEXTE.beleg);
      d.appendChild(el('span', '', '„' + z.beleg + '“'));
      td.appendChild(d);
    }
    return td;
  }

  function tabelle(v) {
    var t = el('table'), kopf = el('tr'), rumpf = el('tbody');
    kopf.appendChild(el('th', '', TEXTE.kriterium)).scope = 'col';
    v.seiten.forEach(function (s) { kopf.appendChild(kopfzelle(s)); });
    v.zeilen.forEach(function (z) {
      var tr = el('tr');
      tr.appendChild(el('th', '', z.label)).scope = 'row';
      v.seiten.forEach(function (s, i) { tr.appendChild(datenzelle((z.zellen || [])[i], s)); });
      rumpf.appendChild(tr);
    });
    return anhaengen(t, [anhaengen(el('thead'), [kopf]), rumpf]);
  }

  function render() {
    var report = window.CVZ_REPORT;
    var v = report && report.analysis && report.analysis.wettbewerb_vergleich;
    if (!v || !Array.isArray(v.seiten) || !Array.isArray(v.zeilen) || v.seiten.length < 2 || !v.zeilen.length) return;
    var target = document.querySelector(TARGET);
    if (!target || target.querySelector('.cvz-vgl')) return;
    if (!document.getElementById('cvz-vgl-css')) {
      var style = el('style', '', CSS);
      style.id = 'cvz-vgl-css';
      document.head.appendChild(style);
    }
    var box = el('div', 'cvz-vgl');
    var einzeln = klappe('cvz-vgl-tabelle', TEXTE.tabelle);
    anhaengen(einzeln, [tabelle(v), el('p', 'cvz-vgl-grundlage', TEXTE.grundlage)]);
    anhaengen(box, [el('h3', '', TEXTE.titel)].concat(schluesse(v), [einzeln]));
    // Der Satz "Verglichen mit" aus wettbewerb-hinweis.js bleibt oben, egal welches Script zuerst läuft
    var satz = target.querySelector('.cvz-comp-note');
    target.insertBefore(box, satz ? satz.nextSibling : target.firstChild);
  }

  document.addEventListener('cvz:report-ready', render);
  // Falls das Ereignis schon vor dem Laden dieses Scripts kam
  if (window.CVZ_REPORT) render();
})();
