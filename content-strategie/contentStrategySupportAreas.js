(function () {
  'use strict';
  if (window.CVZ_CS_SUPPORT) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie vor oder nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Schritt "Hilfeseiten" im Startformular (SPEC-034): Der Nutzer gibt an, welche Verzeichnisse oder Seiten seiner Domain das Produkt erklären
  // (Anleitungen, Hilfe, Dokumentation). Der Server wertet sie aus, dieses Skript prüft nur die Eingabe und merkt sie in state.support.
  // Er läuft zwischen Produktprofil und Zielgruppe und gehört im Stepper zu "Produkt bestätigen". Das Hauptskript ruft
  // window.CVZ_CS_SUPPORT.ask(host, next) in continueAfterProfile auf. Fehlt dieses Skript, geht es ohne die Frage weiter.
  // Die Grenzen entsprechen dem Server (normalizeSupportAreas): höchstens 20 Einträge, je höchstens 200 Zeichen, nur Adressen der eigenen Domain.
  // Der Server prüft immer selbst. Texte gehen nur als Textknoten oder als value in die Seite.

  var API_PATH = '/api/content-strategy/support-areas';
  var MAX_AREAS = 20;
  var MAX_LENGTH = 200;

  function short(s) { s = String(s); return s.length > 40 ? s.slice(0, 40) + '…' : s; }

  // text: ein Eintrag pro Zeile. Gibt { list, error } zurück, error ist leer, wenn alles passt.
  function parse(text, domain) {
    var seen = {};
    var list = [];
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i++) {
      var e = lines[i].trim();
      if (!e) continue;
      if (e.length > MAX_LENGTH) return { list: list, error: 'Ein Eintrag ist zu lang (höchstens ' + MAX_LENGTH + ' Zeichen): „' + short(e) + '“.' };
      if (/\s/.test(e)) return { list: list, error: '„' + short(e) + '“ enthält Leerzeichen. Bitte ein Verzeichnis (zum Beispiel /anleitungen/) oder eine Adresse pro Zeile angeben.' };
      var s = e.toLowerCase().split('#')[0].split('?')[0];
      if (s.charAt(0) === '/') {
        if (/^\/+$/.test(s)) return { list: list, error: 'Ein einzelner Schrägstrich meint die ganze Domain. Bitte ein Verzeichnis angeben, zum Beispiel /anleitungen/.' };
      } else {
        var host = s.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
        if (host.indexOf('.') < 0) return { list: list, error: '„' + short(e) + '“ ist weder ein Pfad mit / am Anfang noch eine Adresse.' };
        if (host !== domain && host.slice(-(domain.length + 1)) !== '.' + domain) return { list: list, error: 'Die Adresse muss zu ' + domain + ' gehören: „' + short(e) + '“.' };
        if (host === domain && s.replace(/^https?:\/\//, '').replace(/^www\./, '').replace(/\/+$/, '') === domain) return { list: list, error: 'Die Startseite meint die ganze Domain. Bitte ein Verzeichnis oder eine einzelne Seite angeben.' };
      }
      if (seen[s]) continue;
      seen[s] = true;
      list.push(e);
    }
    if (list.length > MAX_AREAS) return { list: list, error: 'Du kannst höchstens ' + MAX_AREAS + ' Einträge angeben, aktuell sind es ' + list.length + '.' };
    return { list: list, error: '' };
  }

  function render(h, stored) {
    var el = h.el;
    h.state.wizardActive = true;
    h.clear(h.state.root);
    var wrap = el('div', { class: 'cvz-cs-topic-check' });
    wrap.appendChild(h.renderStepper(h.steps, h.stepIndex, true));
    wrap.appendChild(el('h3', {}, ['Welche Seiten erklären dein Produkt?']));
    wrap.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Das sind Anleitungen, Hilfe oder Dokumentation. Diese Seiten werden in der Strategie nicht umgebaut, nicht weitergeleitet und nicht nach Suchvolumen bewertet. Sie bleiben als Ziel für interne Links erhalten.']));

    var area = el('textarea', { class: 'cvz-cs-autogrow', rows: '4', name: 'support_areas', placeholder: '/anleitungen/\nhttps://' + h.host + '/hilfe/start' });
    area.value = (stored.areas || []).join('\n');
    var field = el('label', { class: 'cvz-cs-field' }, [el('span', { class: 'cvz-cs-field-label' }, ['Verzeichnisse oder Adressen, eine pro Zeile']), area]);
    wrap.appendChild(field);
    wrap.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Beispiele: /anleitungen/ für ein ganzes Verzeichnis, https://' + h.host + '/hilfe/start für eine einzelne Seite. Mit einem Schrägstrich am Ende zählen auch alle Seiten darunter.']));

    var none = el('input', { type: 'checkbox', name: 'support_areas_none' });
    none.checked = !!stored.none;
    area.disabled = none.checked;
    none.addEventListener('change', function () { area.disabled = none.checked; });
    wrap.appendChild(el('label', { class: 'cvz-cs-field' }, [none, ' Es gibt keine Hilfe- oder Anleitungsseiten']));

    var errorLine = el('p', { class: 'cvz-cs-quota-empty', role: 'alert' });
    wrap.appendChild(errorLine);

    var backBtn = el('button', { type: 'button', class: 'cvz-cs-retry-btn' }, ['Zurück zum Produktprofil']);
    backBtn.addEventListener('click', function () { h.back(); });
    var goBtn = el('button', { type: 'button', class: 'cvz-cs-submit-btn' }, [h.nextLabel]);
    goBtn.addEventListener('click', function () {
      if (none.checked) { errorLine.textContent = ''; h.state.support = { areas: [], none: true }; h.next(); return; }
      var res = parse(area.value, h.host);
      if (res.error) { errorLine.textContent = res.error; return; }
      if (res.list.length === 0) { errorLine.textContent = 'Trage mindestens einen Eintrag ein oder wähle „Es gibt keine Hilfe- oder Anleitungsseiten“.'; return; }
      errorLine.textContent = '';
      h.state.support = { areas: res.list, none: false };
      h.next();
    });
    wrap.appendChild(el('div', { class: 'cvz-cs-topic-check-actions' }, [backBtn, goBtn]));
    h.state.root.appendChild(h.renderQuotaBanner());
    h.state.root.appendChild(wrap);
  }

  // h: Hilfen des Hauptskripts (state, el, clear, apiFetch, renderStepper, renderQuotaBanner, busy, steps, stepIndex, host, nextLabel, back).
  // Ohne Domain gibt es nichts zu fragen (auch keine Search Console), dann geht es sofort weiter.
  function ask(h, next) {
    if (!h.host) { next(); return; }
    h.next = next;
    if (h.state.support) { render(h, h.state.support); return; }
    h.busy('Ich suche deine gespeicherte Angabe zu Hilfeseiten …');
    h.apiFetch(API_PATH + '?domain=' + encodeURIComponent(h.host))
      .then(function (res) { render(h, { areas: Array.isArray(res && res.areas) ? res.areas : [], none: !!(res && res.none) }); })
      .catch(function () { render(h, { areas: [], none: false }); });
  }

  // Bericht (SPEC-034 AK-8, AK-9): Block "Produkt-Hilfe, nicht Teil der Strategie" und Prüfhinweis je Kannibalisierungs-Fall.
  // Der Server liefert support_areas, support_page_count und help_note, hier wird nur angezeigt. Ohne diese Felder (älterer Bericht) bleibt die
  // Ansicht unverändert: decorate gibt dann den übergebenen Knoten zurück.
  function block(el, result) {
    var areas = result && result.support_areas;
    if (!Array.isArray(areas) || areas.length === 0) return null;
    var n = Number(result.support_page_count) || 0;
    var count = n === 0 ? 'Dazu gab es in der Search Console keine Seiten mit Suchanfragen zu deinem Thema.' : (n === 1 ? '1 Seite' : n + ' Seiten') + ' aus der Search Console gehören dazu.';
    var wrap = el('div', { class: 'cvz-cs-build-block' });
    wrap.appendChild(el('p', { class: 'cvz-cs-build-group-title' }, ['Produkt-Hilfe, nicht Teil der Strategie']));
    wrap.appendChild(el('p', { class: 'cvz-cs-hint' }, ['Angegeben: ' + areas.join(', ') + '. ' + count + ' Diese Seiten werden nicht nach Suchvolumen bewertet, umgebaut oder weitergeleitet.']));
    return wrap;
  }
  function decorate(el, result, node) {
    var items = result && result.cannibalization && result.cannibalization.items;
    if (node && Array.isArray(items)) {
      var boxes = node.querySelectorAll('.cvz-cs-cannibal');
      for (var i = 0; i < boxes.length && i < items.length; i++) {
        if (!items[i] || !items[i].help_note) continue;
        boxes[i].insertBefore(el('p', { class: 'cvz-cs-hint' }, [items[i].help_note]), boxes[i].children[2] || null);
      }
    }
    var b = block(el, result);
    if (!b) return node;
    if (!node) return b;
    node.insertBefore(b, node.firstChild);
    return node;
  }

  window.CVZ_CS_SUPPORT = { ask: ask, parse: parse, decorate: decorate };
})();
