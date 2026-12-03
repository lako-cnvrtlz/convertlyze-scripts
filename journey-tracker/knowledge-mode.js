/**
 * Convertlyze - Antwortmodus im KI-Wissens-Check (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/knowledge-mode.js
 *
 * Zweck: Gemini nutzt die Websuche nach eigenem Bedarf. Antwortet es ohne Suche, gilt die Antwort als normaler
 * Messwert. Dieses Skript liefert die Texte, die erklären, dass die Angaben dann nicht durch Quellen belegt sind,
 * und dass sich der Modus gegenüber der vorherigen Prüfung geändert hat.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/knowledge-mode.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Der Tracker ruft die Funktionen beim Zeichnen auf. Fehlt dieses Skript
 * oder liefert das Backend die Felder noch nicht, zeigt der Tracker die Ansicht wie bisher.
 *
 * Eingabe: der Wissens-Check aus GET /topics/{id} (Feld ai_knowledge) mit
 *   answer_modes:          { gemini: 'mit_websuche' | 'nur_modellwissen' }
 *   previous_answer_modes: { gemini: 'mit_websuche' | 'nur_modellwissen' } (Modus der vorherigen Prüfung, falls bekannt)
 * Das Backend bestimmt den Modus. Dieses Skript formuliert nur die Anzeigetexte. Alle Funktionen liefern einen
 * Text oder einen leeren String und nehmen Text, nie HTML.
 */
(function () {
  'use strict';
  if (window.CVZKnowledgeMode) return;

  // Konfiguration
  var MODE_WEB = 'mit_websuche';
  var MODE_MODEL_ONLY = 'nur_modellwissen';
  // Nur Gemini hat einen Modus, ChatGPT antwortet unverändert.
  var TRACKED_ENGINE = 'gemini';
  var HINT_REST = ', die Angaben sind nicht durch Quellen belegt.';
  var HINT = 'Gemini hat ohne Websuche geantwortet' + HINT_REST;
  var SHORT_LABEL = ' (ohne Websuche)';
  var CHANGE_TEXT = {};
  CHANGE_TEXT[MODE_MODEL_ONLY] = 'Gemini hat diesmal ohne Websuche geantwortet';
  CHANGE_TEXT[MODE_WEB] = 'Gemini hat diesmal mit Websuche geantwortet';

  function valid(mode) {
    return mode === MODE_WEB || mode === MODE_MODEL_ONLY;
  }

  function pick(map, engine) {
    if (engine !== TRACKED_ENGINE || !map || typeof map !== 'object') return null;
    var mode = map[engine];
    return valid(mode) ? mode : null;
  }

  // Aktueller Modus des Modells oder null, wenn unbekannt.
  function modeOf(knowledge, engine) {
    if (!knowledge || typeof knowledge !== 'object') return null;
    return pick(knowledge.answer_modes, engine);
  }

  // Hinweis am Messpunkt, nur bei Antwort ohne Websuche.
  function noteFor(knowledge, engine) {
    return modeOf(knowledge, engine) === MODE_MODEL_ONLY ? HINT : '';
  }

  // Zusatz neben der Veränderung, nur wenn beide Modi bekannt sind und sich unterscheiden.
  function deltaNote(knowledge, engine) {
    var now = modeOf(knowledge, engine);
    if (!now) return '';
    var before = pick(knowledge.previous_answer_modes, engine);
    return before && before !== now ? CHANGE_TEXT[now] : '';
  }

  // Kurzform für die einzeilige Übersicht.
  function shortLabel(knowledge, engine) {
    return modeOf(knowledge, engine) === MODE_MODEL_ONLY ? SHORT_LABEL : '';
  }

  // Fertiger Absatz unter der Balkenzeile des Modells. Bei Wechsel zu "ohne Websuche" ein einziger Satz,
  // der Zusatz und Hinweis verbindet. Gibt null zurück, wenn es nichts zu sagen gibt.
  function noteElement(knowledge, engine) {
    var change = deltaNote(knowledge, engine);
    var hint = noteFor(knowledge, engine);
    var text = hint && change ? change + HINT_REST : (hint || (change ? change + '.' : ''));
    if (!text) return null;
    var p = document.createElement('p');
    p.className = 'cvz-thin-data-note';
    p.textContent = text;
    return p;
  }

  window.CVZKnowledgeMode = {
    modeOf: modeOf,
    noteFor: noteFor,
    deltaNote: deltaNote,
    shortLabel: shortLabel,
    noteElement: noteElement,
  };
})();
