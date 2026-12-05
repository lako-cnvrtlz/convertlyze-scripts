(function () {
  'use strict';
  if (window.CVZ_CS_FINDINGS) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Zeigt in der Vergleichskarte einer eigenen Seite, was der Server an der Seite gemessen hat: Abruf ohne und mit JavaScript, Inhalte nur
  // per JavaScript, Aufbau (Gliederung, Tabellen, FAQ, Schema, Links) und Hinweise. Die Bewertung (was fehlt, was zu allgemein ist) steht
  // darüber in der Vergleichskarte des Hauptskripts. Das Hauptskript übergibt el (Baustein für Elemente) und den Bericht. Texte gehen nur
  // als Textknoten in die Seite, nie als HTML. Rechnet nichts nach: Stufe, Prozentwert und Zahlen kommen vom Server. Fehlt dieses Skript
  // oder der Befund, fällt in der Strategie nichts aus.

  var REASON_TEXT = {
    zeitueberschreitung: 'Zeitüberschreitung, die Seite hat nicht rechtzeitig geantwortet',
    http_fehler: 'Fehler beim Abruf der Seite',
    geblockt: 'Zugriff abgewiesen',
    zu_wenig_text: 'Zu wenig Text auf der Seite gefunden',
    url_nicht_erlaubt: 'Adresse nicht erlaubt',
    abruf_nicht_eingerichtet: 'Browserabruf nicht eingerichtet',
    anbieter_fehler: 'Fehler beim Abrufdienst',
    credit_grenze: 'Übersprungen, Abruflimit dieses Laufs erreicht'
  };
  var TYPE_TEXT = { ueberschrift: 'Überschrift', absatz: 'Absatz', tabelle: 'Tabelle', faq: 'FAQ-Frage', schema: 'Schema-Typ' };
  var STAGE_TEXT = { keine: 'keine', einzelne: 'einzelne', mehrere: 'mehrere' };

  function injectStyles() {
    if (document.getElementById('cvz-pf-styles')) return;
    var st = document.createElement('style');
    st.id = 'cvz-pf-styles';
    st.textContent = [
      '.cvz-pf{margin-top:16px;display:flex;flex-direction:column;gap:14px;}',
      '.cvz-pf-h{margin:0;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--cvz-text);opacity:.78;}',
      '.cvz-pf-row{display:flex;flex-wrap:wrap;gap:10px;}',
      '.cvz-pf-box{flex:1 1 220px;min-width:0;border:1px solid var(--cvz-border);padding:10px 12px;display:flex;flex-direction:column;gap:2px;}',
      '.cvz-pf-label{font-size:13px;color:var(--cvz-text);opacity:.78;}',
      '.cvz-pf-ok{font-weight:600;color:var(--cvz-teal);}',
      '.cvz-pf-bad{font-weight:600;color:var(--cvz-red);}',
      '.cvz-pf-stage{display:inline-block;font-weight:600;color:var(--cvz-blue);border:1px solid var(--cvz-blue);padding:2px 10px;}',
      '.cvz-pf-badge{font-size:11px;font-weight:700;color:var(--cvz-blue);border:1px solid var(--cvz-blue);padding:0 6px;margin-left:6px;}',
      '.cvz-pf-note{margin:0;font-size:13px;color:var(--cvz-text);opacity:.78;}',
      '.cvz-pf-list{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:8px;}',
      '.cvz-pf-list li{border:1px solid var(--cvz-border);padding:10px 12px;display:flex;flex-direction:column;gap:2px;}',
      '.cvz-pf-bul{margin:0;padding-left:18px;display:flex;flex-direction:column;gap:4px;font-size:14px;}',
      '.cvz-pf-det{border:1px solid var(--cvz-border);}',
      '.cvz-pf-det summary{cursor:pointer;padding:10px 12px;font-weight:600;}',
      '.cvz-pf-det summary:focus-visible{outline:2px solid var(--cvz-teal);outline-offset:2px;}',
      '.cvz-pf-out{margin:0;padding:4px 12px 12px;list-style:none;display:flex;flex-direction:column;gap:4px;font-size:14px;}'
    ].join('');
    document.head.appendChild(st);
  }

  function num(n) { return String(Math.round(Number(n) || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); }
  function arr(x) { return Array.isArray(x) ? x : []; }
  function section(el, title, children) { return el('section', { class: 'cvz-pf-sec' }, [el('h5', { class: 'cvz-pf-h' }, [title])].concat(children)); }

  function findingOf(result, ref) {
    var list = result && Array.isArray(result.page_findings) ? result.page_findings : null;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].ref === ref) return list[i];
    return null;
  }

  function fetchBox(el, label, p) {
    p = p || {};
    var ok = p.status === 'ok';
    var state = ok ? 'ok' + (p.http_status ? ', HTTP ' + p.http_status : '') : (REASON_TEXT[p.status] || 'Nicht abgerufen') + (p.http_status ? ' (HTTP ' + p.http_status + ')' : '');
    var kids = [el('span', { class: 'cvz-pf-label' }, [label]), el('span', { class: ok ? 'cvz-pf-ok' : 'cvz-pf-bad' }, [state])];
    if (ok && p.woerter != null) kids.push(el('span', {}, [num(p.woerter) + ' Wörter']));
    return el('div', { class: 'cvz-pf-box' }, kids);
  }

  var JS_INFO = 'Google führt JavaScript in der Regel aus und sieht diese Inhalte meist. KI-Dienste wie ChatGPT, Claude und Perplexity lesen nach bisherigen Messungen in der Regel nur das HTML, das der Server ausliefert. Inhalte nur per JavaScript sind für sie oft unsichtbar. Wichtige Aussagen sollten deshalb im HTML stehen.';

  function whyLine(el, f, meta, ohneVergleich) {
    var grund = f.auswahl === 'impressionen' ? 'Die Seite hat in der Search Console viele Impressionen.' : 'Die Seite wird mit den Top-Seiten zu ihrem Suchbegriff verglichen.';
    var limit = meta && Number(meta.seiten_max) > 0 && meta.seiten != null ? ' Pro Lauf prüfen wir höchstens ' + Number(meta.seiten_max) + ' Seiten, in diesem Lauf sind ' + Number(meta.seiten) + ' geprüft. Weitere Seiten der Strategie bleiben ohne Befund.' : '';
    var kids = [el('p', { class: 'cvz-pf-note' }, [el('strong', {}, ['Warum geprüft: ']), grund + limit])];
    if (ohneVergleich) kids.push(el('p', { class: 'cvz-pf-box' }, ['Für diese Seite gibt es noch keinen Vergleich mit den Top-Seiten, deshalb auch keine Bewertung. Hier steht, was wir an der Seite gemessen haben.']));
    return kids;
  }

  function jsSection(el, f) {
    if (f.js_stufe === undefined) return null; // älterer Befund ohne Vergleichsfelder: Abschnitt entfällt
    if (f.js_stufe === null) return section(el, 'Inhalte nur per JavaScript', [el('p', { class: 'cvz-pf-note' }, ['Ein Vergleich beider Texte ist nicht möglich, weil nur ein Abruf Text geliefert hat.'])]);
    var count = Number(f.js_elemente_anzahl) || 0;
    var kids = [
      el('div', {}, [el('span', { class: 'cvz-pf-stage' }, ['Stufe: ' + (STAGE_TEXT[f.js_stufe] || f.js_stufe) + ' (' + count + (count === 1 ? ' Element' : ' Elemente') + ')'])]),
      el('p', { class: 'cvz-pf-note' }, ['Unterschied im Text: ' + num(f.js_anteil_prozent) + ' Prozent. Nur zur Einordnung, keine Wertung.'])
    ];
    if (f.js_stufe !== 'keine') kids.push(el('p', { class: 'cvz-pf-box' }, [el('strong', {}, ['Warum das wichtig ist: ']), JS_INFO]));
    var items = arr(f.nur_per_javascript);
    if (items.length) {
      var ul = el('ul', { class: 'cvz-pf-list' });
      items.forEach(function (e) { if (e) ul.appendChild(el('li', {}, [el('span', { class: 'cvz-pf-label' }, [TYPE_TEXT[e.typ] || 'Element']), el('span', {}, [String(e.text || '')])])); });
      kids.push(ul);
      if (count > items.length) kids.push(el('p', { class: 'cvz-pf-note' }, ['Gezeigt werden die ersten ' + items.length + ' von ' + count + ' Elementen.']));
    }
    return section(el, 'Inhalte nur per JavaScript', kids);
  }

  function hiddenSection(el, f) {
    var g = arr(f.versteckt_bis_klick);
    if (!g.length) return null;
    var ul = el('ul', { class: 'cvz-pf-bul' });
    g.forEach(function (x) { if (x) ul.appendChild(el('li', {}, [num(x.anzahl) + ' Inhalte hinter einem Klick, Gruppe „' + String(x.gruppe || 'Seite') + '“'])); });
    return section(el, 'Erst nach einem Klick sichtbar', [ul, el('p', { class: 'cvz-pf-note' }, ['Der Text steht im HTML und zählt als vorhanden.'])]);
  }

  function structureSection(el, f) {
    if (!Array.isArray(f.gliederung)) return null;
    var tabs = arr(f.tabellen);
    var faq = arr(f.faq);
    var facts = [
      ['Tabellen', tabs.length ? tabs.length + ' (' + tabs.map(function (t) { return arr(t && t.spalten).join(', ') || 'ohne Kopfzeile'; }).join('; ') + ')' : 'keine'],
      ['Listen', String(f.listen != null ? f.listen : 0)],
      ['FAQ-Fragen', String(faq.length)],
      ['Schema-Typen', arr(f.schema_typen).join(', ') || 'keine'],
      ['Links', num(f.links_intern) + ' intern, ' + num(f.links_extern) + ' extern'],
      ['Wörter im Haupttext', num(f.woerter)]
    ];
    var row = el('div', { class: 'cvz-pf-row' }, facts.map(function (x) { return el('div', { class: 'cvz-pf-box' }, [el('span', { class: 'cvz-pf-label' }, [x[0]]), el('span', {}, [x[1]])]); }));
    var out = el('ol', { class: 'cvz-pf-out' });
    f.gliederung.forEach(function (g) {
      if (!g) return;
      var li = el('li', {}, [el('span', { class: 'cvz-pf-label' }, ['H' + g.ebene + ' ']), String(g.text || '')]);
      li.style.paddingLeft = (Math.max(0, (Number(g.ebene) || 1) - 1) * 16) + 'px';
      if (g.nur_per_javascript) li.appendChild(el('span', { class: 'cvz-pf-badge' }, ['nur per JavaScript']));
      out.appendChild(li);
    });
    var det = el('details', { class: 'cvz-pf-det' }, [el('summary', {}, ['Gliederung anzeigen (' + f.gliederung.length + ' Überschriften)']), out]);
    return section(el, 'Aufbau der Seite', [row, det]);
  }

  function notesSection(el, f) {
    var h = arr(f.hinweise);
    if (!h.length) return null;
    var ul = el('ul', { class: 'cvz-pf-bul' });
    h.forEach(function (t) { ul.appendChild(el('li', {}, [String(t)])); });
    return section(el, 'Hinweise', [ul]);
  }

  // Karte zum Befund einer Seite (ref -1 ist die Conversion-Seite). Ohne Befund null.
  function card(el, result, ref, opts) {
    var f = findingOf(result, ref);
    if (!f) return null;
    injectStyles();
    var kids = whyLine(el, f, result.page_findings_meta, !!(opts && opts.ohneVergleich)).concat([
      section(el, 'Gemessen an der Seite: Abruf', [el('div', { class: 'cvz-pf-row' }, [fetchBox(el, 'Rohabruf (ohne JavaScript)', f.abruf_roh), fetchBox(el, 'Browserabruf (mit JavaScript)', f.abruf_browser)])]),
      jsSection(el, f), hiddenSection(el, f), structureSection(el, f), notesSection(el, f)
    ]).filter(Boolean);
    return el('div', { class: 'cvz-pf' }, kids);
  }

  window.CVZ_CS_FINDINGS = { card: card };
})();
