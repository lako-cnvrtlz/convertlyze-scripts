/**
 * Convertlyze - Hinweise im KI-Wissens-Check: Angaben ohne Quelle, fehlender Vergleich (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/knowledge-mode.js
 *
 * Zweck: Unter jeder Angabe stehen die Seiten, die ein Modell dazu genannt hat. Nennt ein Modell zu einem Bereich, den
 * es kennt, keine Seite, steht dort "Gemini: ohne Quelle" beziehungsweise "ChatGPT: ohne Quelle". So ist je Angabe
 * sichtbar, was belegt ist. Woher eine Angabe ohne Quelle stammt, ist nicht bekannt und wird deshalb nicht behauptet.
 *
 * Dazu der Hinweis, warum es bei dieser Prüfung keine Veränderung zur vorherigen gibt (Feld comparison_note).
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/knowledge-mode.js"></script>
 * Zusammen mit journeyagentapp.js aus demselben Commit einbinden.
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft die Funktion beim Zeichnen auf. Fehlt dieses Skript, zeigt der
 * Tracker die Bereiche ohne diese Kennzeichnung.
 *
 * Eingabe: ein Bereich aus ai_knowledge.dimensions (GET /topics/{id}) mit den Einstufungen chatgpt und gemini und
 * sources: { chatgpt: [Kennungen], gemini: [Kennungen] }, dazu das Quellenverzeichnis { Kennung: Eintrag }.
 */
(function () {
  'use strict';
  if (window.CVZKnowledgeMode) return;

  // Konfiguration
  var ENGINES = [['chatgpt', 'ChatGPT'], ['gemini', 'Gemini']];
  // Nur bei diesen Einstufungen hat das Modell etwas angegeben, zu dem eine Quelle fehlen kann.
  var ANSWERED = ['bekannt', 'teilweise', 'widersprüchlich', 'widerspruechlich'];
  var LABEL = 'ohne Quelle';
  var HINT = ' hat zu diesen Angaben keine Seite genannt. Prüfe sie, bevor du dich darauf verlässt.';

  // Anzeigenamen der Modelle, die den Bereich kennen, dazu aber keine Quelle aus dem Verzeichnis haben.
  // Ohne Verzeichnis (Prüfung aus der Zeit davor) ist nicht bekannt, ob Quellen fehlen: leere Liste.
  function unsourced(dimension, index) {
    if (!dimension || typeof dimension !== 'object' || !index || typeof index !== 'object') return [];
    var sources = dimension.sources && typeof dimension.sources === 'object' ? dimension.sources : {};
    return ENGINES.filter(function (pair) {
      if (ANSWERED.indexOf(dimension[pair[0]]) === -1) return false;
      var ids = Array.isArray(sources[pair[0]]) ? sources[pair[0]] : [];
      return !ids.some(function (id) { return Object.prototype.hasOwnProperty.call(index, id); });
    }).map(function (pair) { return pair[1]; });
  }

  // Kennzeichnung im Stil der Quellen. Der Text besteht nur aus festen Bausteinen dieser Datei.
  function unsourcedHtml(dimension, index) {
    var names = unsourced(dimension, index);
    if (!names.length) return '';
    return '<div class="cvz-ks-chips">' + names.map(function (name) {
      return '<span class="cvz-ks-chip" title="' + name + HINT + '">' +
        '<span class="cvz-ks-chip-engine">' + name + ':</span> ' + LABEL + '</span>';
    }).join('') + '</div>';
  }

  // Gründe, aus denen die Abdeckung nicht mit der vorherigen Prüfung vergleichbar ist. Unbekannte Werte zeigen nichts.
  var COMPARISON_NOTES = {
    full_answers: 'Wir werten die Antworten jetzt vollständig aus. Ein Vergleich mit der vorherigen Prüfung ist deshalb nicht möglich.'
  };

  // Fertiger Absatz für die Karte mit der Abdeckung, oder null.
  function comparisonNote(check) {
    var key = check && typeof check === 'object' ? check.comparison_note : null;
    if (typeof key !== 'string' || !Object.prototype.hasOwnProperty.call(COMPARISON_NOTES, key)) return null;
    var p = document.createElement('p');
    p.className = 'cvz-thin-data-note';
    p.textContent = COMPARISON_NOTES[key];
    return p;
  }

  window.CVZKnowledgeMode = { unsourced: unsourced, unsourcedHtml: unsourcedHtml, comparisonNote: comparisonNote };
})();
