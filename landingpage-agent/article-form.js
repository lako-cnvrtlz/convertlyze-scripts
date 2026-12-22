/**
 * Formular für die Seitentypen "Ratgeber oder Wissensartikel" und "Vergleichsseite" im Aufbau-Assistenten.
 *
 * Einbindung (Webflow, Seite des Aufbau-Assistenten), vor app.js:
 *   <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT-HASH>/landingpage-agent/article-form.js"></script>
 *
 * Fehlt diese Datei, bietet app.js die beiden Typen nicht an. Landingpage und Pillar Page laufen unverändert.
 *
 * Die Felder (Beschriftung, Pflicht, Hilfetexte) kommen aus GET /api/page-agent/form-options
 * (article_brief_fields) und damit aus derselben Quelle, gegen die das Backend prüft.
 * Hier steht keine zweite Liste.
 *
 * Schnittstelle für app.js: window.CVZArticleForm
 */
(function () {
  'use strict';
  if (window._cvzArticleFormInit) return;
  window._cvzArticleFormInit = true;

  var TYPES = ['ratgeber', 'vergleich'];
  var fieldsByType = { ratgeber: [], vergleich: [] };

  var TITLES = {
    ratgeber: 'Welche Frage soll der Artikel beantworten?',
    vergleich: 'Was soll die Vergleichsseite vergleichen?'
  };
  var SUBTITLES = {
    ratgeber: 'Je konkreter die Frage und je eigener die Antwort, desto weniger klingt der Artikel wie jeder andere.',
    vergleich: 'Die Seite vergleicht nüchtern, was sich objektiv bewerten lässt. Sie verkauft deine Lösung nicht als die beste.'
  };

  function esc(value) {
    return String(value == null ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function isArticle(key) {
    return TYPES.indexOf(key) !== -1;
  }

  function setFields(map) {
    TYPES.forEach(function (t) {
      fieldsByType[t] = map && Array.isArray(map[t]) ? map[t] : [];
    });
  }

  /** true, wenn das Backend die Felder dieses Typs geliefert hat. Sonst bietet app.js den Typ nicht an. */
  function isReady(key) {
    return isArticle(key) && fieldsByType[key].length > 0;
  }

  function ensureState(state) {
    if (!state.article || typeof state.article !== 'object') state.article = {};
    return state.article;
  }

  function renderHelp(help) {
    if (!help) return '';
    var parts = [];
    if (help.question) parts.push('<p class="cvz-hint">' + esc(help.question) + '</p>');
    if (help.good) parts.push('<p class="cvz-hint"><strong>Gut:</strong> ' + esc(help.good) + '</p>');
    if (help.weak) parts.push('<p class="cvz-hint"><strong>Schwach:</strong> ' + esc(help.weak) + '</p>');
    return parts.join('');
  }

  function renderField(field, values) {
    var id = 'cvz-art-' + esc(field.key);
    var label = '<label class="cvz-label" for="' + id + (field.kind === 'asset' ? '-text' : '') + '">' +
      esc(field.label) + (field.required ? ' (Pflicht)' : ' (optional)') + '</label>';
    if (field.kind === 'asset') {
      var asset = values[field.key] && typeof values[field.key] === 'object' ? values[field.key] : { kind: '', text: '' };
      var options = ['<option value=""' + (asset.kind ? '' : ' selected') + ' disabled>Art auswählen …</option>']
        .concat((field.asset_kinds || []).map(function (k) {
          return '<option value="' + esc(k.key) + '"' + (asset.kind === k.key ? ' selected' : '') + '>' + esc(k.label) + '</option>';
        })).join('');
      return label +
        '<select class="cvz-input" id="' + id + '-kind" aria-label="Art des Assets">' + options + '</select>' +
        '<textarea class="cvz-input" id="' + id + '-text" rows="3">' + esc(asset.text) + '</textarea>' +
        renderHelp(field.help);
    }
    var value = typeof values[field.key] === 'string' ? values[field.key] : '';
    return label +
      '<textarea class="cvz-input" id="' + id + '" rows="2">' + esc(value) + '</textarea>' +
      renderHelp(field.help);
  }

  /** HTML des Schritts "Thema": Keyword, Zielgruppe und die Felder des Typs. Keyword und Zielgruppe nutzen dieselben IDs wie die übrigen Typen. */
  function renderTopic(type, state) {
    var values = ensureState(state);
    return '<h1 class="cvz-title">' + esc(TITLES[type]) + '</h1>' +
      '<p class="cvz-subtitle">' + esc(SUBTITLES[type]) + '</p>' +
      '<label class="cvz-label" for="cvz-in-keyword">Thema / Ziel-Keyword</label>' +
      '<input class="cvz-input" id="cvz-in-keyword" placeholder="z.B. CRM-Pflege im Vertrieb" value="' + esc(state.keyword) + '">' +
      '<label class="cvz-label" for="cvz-in-audience">Hauptzielgruppe (Persona)</label>' +
      '<input class="cvz-input" id="cvz-in-audience" placeholder="z.B. Vertriebsleiter im Mittelstand" value="' + esc(state.target_audience) + '">' +
      fieldsByType[type].map(function (f) { return renderField(f, values); }).join('');
  }

  /** Liest die Felder des Typs aus dem Formular in state.article. Keyword und Zielgruppe liest app.js. */
  function readTopic(type, state) {
    var values = ensureState(state);
    fieldsByType[type].forEach(function (f) {
      var id = 'cvz-art-' + f.key;
      if (f.kind === 'asset') {
        var kind = document.getElementById(id + '-kind');
        var text = document.getElementById(id + '-text');
        if (kind && text) values[f.key] = { kind: kind.value || '', text: text.value.trim() };
      } else {
        var el = document.getElementById(id);
        if (el) values[f.key] = el.value.trim();
      }
    });
  }

  /** Fehlermeldung oder null. Das Backend prüft dieselben Pflichtfelder noch einmal. */
  function validate(type, state) {
    var values = ensureState(state);
    for (var i = 0; i < fieldsByType[type].length; i++) {
      var f = fieldsByType[type][i];
      if (!f.required) continue;
      var v = values[f.key];
      if (f.kind === 'asset') {
        if (!v || !v.kind) return 'Bitte wähle die Art deines Assets aus.';
        if (!v.text) return 'Bitte beschreibe dein Asset. Ohne eigenen Fall oder eigene Zahl klingt die Seite wie jede andere.';
      } else if (!v) {
        return 'Bitte fülle das Feld "' + f.label + '" aus.';
      }
    }
    return null;
  }

  /** Inhalt für type_brief im Body von POST /brief. Leere optionale Felder bleiben weg. */
  function buildTypeBrief(type, state) {
    var values = ensureState(state);
    var out = {};
    fieldsByType[type].forEach(function (f) {
      var v = values[f.key];
      if (f.kind === 'asset') {
        if (v && v.kind && v.text) out[f.key] = { kind: v.kind, text: v.text };
      } else if (typeof v === 'string' && v) {
        out[f.key] = v;
      }
    });
    return out;
  }

  var KICKOFF_MESSAGES = [
    { at: 8, text: 'Thema wird recherchiert. Hol dir in der Zeit gerne einen Kaffee' },
    { at: 30, text: 'Suchabsicht und Suchvolumen werden geprüft' },
    { at: 70, text: 'Die rankenden Seiten werden gelesen' },
    { at: 150, text: 'Es wird geprüft, was die Konkurrenz schon liefert und was fehlt' },
    { at: 240, text: 'Das Gerüst der Seite wird aufgebaut' },
    { at: 330, text: 'Letzte Handgriffe am Gerüst' },
    { at: 480, text: 'Läuft noch. Die Prüfung der rankenden Seiten kann bei manchen Themen länger dauern' }
  ];

  window.CVZArticleForm = {
    types: TYPES,
    isArticle: isArticle,
    isReady: isReady,
    setFields: setFields,
    renderTopic: renderTopic,
    readTopic: readTopic,
    validate: validate,
    buildTypeBrief: buildTypeBrief,
    kickoffMessages: KICKOFF_MESSAGES
  };
})();
