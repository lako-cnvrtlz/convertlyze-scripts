/*
 * Seitenplaner: Übergabe an den Aufbau
 *
 * Zweck: Zeigt im Briefing den Knopf "Im Aufbau vorbereiten", ordnet die Angaben den Feldern
 * des Aufbaus zu und legt sie kurz im Speicher des Browser-Tabs ab. Der Aufbau liest sie einmal
 * und löscht sie (landingpage-agent/prefill.js). Inhalte stehen nicht in der Adresse.
 * Es wird nichts gestartet.
 * Einbindung: nach planerCore.js und vor planerBriefing.js; planerApp.js ruft init() auf.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_HANDOVER
 */
(function () {
  'use strict';
  if (window.CVZ_PLANNER_HANDOVER) return;

  var KEY = 'cvz_planer_uebergabe';
  var BUILDER = '/member/landingpage-assistant';
  var OPTIONS_PATH = '/api/page-agent/form-options';
  var TYPES = { conversion: 'landingpage', pillar: 'pillar', ratgeber: 'ratgeber', vergleich: 'vergleich' };
  var PHASES = { erforschung: 'exploration', bewertung: 'evaluation', vergleich: 'comparison', entscheidung: 'decision' };
  // Planer-Feld zu Feld der Seitentypen "Ratgeber" und "Vergleichsseite" im Aufbau.
  var ARTICLE = {
    ratgeber: { frage: 'question', these: 'thesis', gegenargument: 'counterargument', folgefrage: 'followup' },
    vergleich: { these: 'thesis', empfehlung: 'recommendation', nicht_geeignet: 'not_for', kriterien: 'criteria' }
  };

  var cfg = null;
  var types = null;

  function init(options) {
    cfg = options;
    types = null;
  }

  // Die freigeschalteten Seitentypen werden einmal je Seitenaufruf geladen.
  function loadTypes() {
    if (!types) {
      types = Promise.resolve(cfg.getToken()).then(function (token) {
        return cfg.fetchImpl(cfg.apiBase + OPTIONS_PATH, { headers: { Authorization: 'Bearer ' + token } });
      }).then(function (res) {
        if (!res.ok) throw new Error('form-options');
        return res.json();
      }).then(function (data) {
        return (data.page_types || []).map(function (t) { return t.key; });
      });
      types.catch(function () { types = null; });
    }
    return types;
  }

  function text(v) { return typeof v === 'string' ? v.trim() : ''; }

  function labelOf(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i].label;
    return '';
  }

  /* Ordnet das Briefing zu. Was im Aufbau kein eigenes Feld hat, kommt unter "Weitere Infos". */
  function build(stand, topic, page) {
    var C = window.CVZ_PLANNER_CORE, F = window.CVZ_PLANNER_FIELDS;
    var type = TYPES[page.typ];
    var b = page.briefing || {};
    var data = { keyword: text(page.titel), fields: {} };
    var used = {};
    var further = [];
    function take(id) { used[id] = true; return text(b[id]); }

    if (text(b.zielrolle)) data.fields.target_audience = take('zielrolle');

    var phase = PHASES[page.phase];
    if (type === 'landingpage' && phase) data.fields.funnel_stage = phase;
    else if (type === 'pillar' && phase && phase !== 'decision') data.pillar_phase = phase;
    else if (phase) further.push('Journey-Phase: ' + labelOf(F.phases, page.phase));

    if (type === 'pillar') {
      if (text(b.autor)) data.fields.sender_name = take('autor');
      var next = take('naechster_schritt');
      if (next) {
        data.fields.conversion_target_kind = /^https?:\/\//i.test(next) ? 'url' : 'text';
        data.fields.conversion_target_value = next;
      }
    }

    if (ARTICLE[type]) {
      var article = {};
      Object.keys(ARTICLE[type]).forEach(function (id) {
        var value = take(id);
        if (value) article[ARTICLE[type][id]] = value;
      });
      var proof = take('asset');
      var kind = take('asset_art');
      if (proof || kind) article.asset = { kind: kind, text: proof };
      data.article = article;
    }

    F.coreFields.concat(C.fieldsFor(stand, page)).forEach(function (f) {
      if (f.type === 'phase' || used[f.id] || !text(b[f.id])) return;
      var art = f.type === 'asset' ? labelOf(F.assetKinds, b.asset_art) : '';
      further.push(f.label + (art ? ' (' + art + ')' : '') + ': ' + text(b[f.id]));
    });
    if (further.length) data.further_info = further.join('\n');

    var url = BUILDER + '?new=1&page_type=' + type + '&from=planer';
    // Seiten aus einer Strategie: der Aufbau ergänzt Keyword, Zielgruppe und Hinweise aus dem Bericht.
    // Im Planer ist die Conversion-Seite die Nummer 0, im Aufbau -1.
    if (topic.strategie_id && typeof page.bericht_ref === 'number') {
      url += '&strategy=' + encodeURIComponent(topic.strategie_id) + '&page=' + (page.bericht_ref - 1);
    }
    return { type: type, url: url, data: data };
  }

  function node(tag, className, content) {
    var n = document.createElement(tag);
    if (className) n.className = className;
    if (content) n.textContent = content;
    return n;
  }

  function start(stand, topic, page, errorLine) {
    var handover = build(stand, topic, page);
    try {
      (cfg.storage || window.sessionStorage).setItem(KEY, JSON.stringify({
        v: 1, member: cfg.memberId, at: cfg.now ? cfg.now() : Date.now(), type: handover.type, data: handover.data
      }));
    } catch (e) {
      errorLine.textContent = 'Dein Browser lässt die Übergabe nicht zu. Exportiere das Topic und übertrage die Angaben von Hand.';
      return;
    }
    if (cfg.go) cfg.go(handover.url);
    else window.location.assign(handover.url);
  }

  /* Abschnitt am Ende des Briefings. missing() liefert die Namen der leeren Pflichtfelder. */
  function section(stand, topic, page, missing) {
    if (!cfg || !TYPES[page.typ]) return null;
    var box = node('div', 'cvz-pl-field');
    box.setAttribute('data-role', 'to-builder-section');
    var hint = node('p', 'cvz-pl-muted');
    hint.setAttribute('data-role', 'builder-missing');

    function update() {
      var open = missing();
      hint.textContent = open.length
        ? 'Du kannst trotzdem in den Aufbau. Hier fehlt noch: ' + open.join(', ') + '. Weitere Angaben fragt der Aufbau selbst ab.'
        : 'Weitere Angaben fragt der Aufbau selbst ab. Es wird noch nichts gestartet oder verbraucht.';
    }

    if (page.status_live) {
      box.appendChild(node('p', 'cvz-pl-muted', 'Diese Seite ist live. Einen neuen Aufbau bietet der Planer dafür nicht an.'));
      return { element: box, update: function () {} };
    }
    if (page.bestand) {
      box.appendChild(node('p', 'cvz-pl-muted', 'Laut Strategie gibt es diese Seite schon. Optimiere sie besser im Chat deiner Strategie, statt eine neue aufzubauen.'));
      return { element: box, update: function () {} };
    }

    loadTypes().then(function (keys) {
      if (keys.indexOf(TYPES[page.typ]) < 0) return;
      var errorLine = node('p', 'cvz-pl-error');
      errorLine.setAttribute('role', 'alert');
      var button = node('button', '', 'Im Aufbau vorbereiten');
      button.type = 'button';
      button.setAttribute('data-action', 'to-builder');
      button.addEventListener('click', function () { start(stand, topic, page, errorLine); });
      box.appendChild(button);
      box.appendChild(hint);
      box.appendChild(errorLine);
      update();
    }).catch(function () {
      box.appendChild(node('p', 'cvz-pl-muted', 'Ob der Aufbau für diesen Seitentyp verfügbar ist, ließ sich nicht prüfen. Lade die Seite neu.'));
    });
    return { element: box, update: update };
  }

  window.CVZ_PLANNER_HANDOVER = { init: init, build: build, section: section };
})();
