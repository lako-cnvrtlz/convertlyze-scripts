/**
 * Convertlyze - Vertriebsfragen beim Anlegen eines Themas (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/sales-questions.js
 *
 * Zweck: In Schritt 1 des Anlege-Dialogs kann der Nutzer bis zu 10 Fragen eintragen, die Interessenten seinem
 * Vertrieb stellen (eine pro Zeile, je höchstens 300 Zeichen). Der Server macht daraus neutrale Kernfragen mit der
 * Quelle "Aus deinen Vertriebsfragen". Das Feld ist optional, ohne Eingabe läuft das Anlegen wie bisher.
 *
 * Einbinden (Webflow, vor </body>, VOR dem Tracker-Skript journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/sales-questions.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. Fehlt dieses Skript, zeigt der Tracker das Feld nicht und schickt eine leere Liste.
 *
 * Schnittstelle (window.CvzSalesQuestions):
 *   field(draft)   Element mit Beschriftung, Textfeld, Hinweis und Zähler. Der Text liegt in draft.salesText,
 *                  damit er ein Neuzeichnen der Seite übersteht (wie die anderen Felder in state.createDraft).
 *   error(draft)   Fehlertext, wenn mehr als 10 Fragen oder eine Frage über 300 Zeichen, sonst null
 *   values(draft)  bereinigte Fragen als Liste, bei einem Fehler leer
 * Die Grenzen prüft der Server noch einmal. Alle Texte kommen als Text in die Seite, nie als HTML.
 */
(function () {
  'use strict';
  if (window._cvzSalesQuestionsInit) return;
  window._cvzSalesQuestionsInit = true;

  var MAX_QUESTIONS = 10;
  var MAX_CHARS = 300;
  var FIELD_ID = 'cvz-create-sales-questions';
  var TEXT = {
    label: 'Welche Fragen stellen Interessenten deinem Vertrieb? (optional)',
    hint: 'Keine Namen von Personen oder Unternehmen. Wir machen daraus neutrale Fragen.',
    placeholder: 'Eine Frage pro Zeile, z. B. Wie lange dauert die Einführung?',
    count: function (n) { return n + ' von ' + MAX_QUESTIONS + ' Fragen'; },
    tooMany: 'Höchstens ' + MAX_QUESTIONS + ' Vertriebsfragen, eine pro Zeile.',
    tooLong: 'Eine Vertriebsfrage ist länger als ' + MAX_CHARS + ' Zeichen. Kürze sie bitte.',
  };

  function parse(draft) {
    return String((draft && draft.salesText) || '').split('\n')
      .map(function (line) { return line.trim(); })
      .filter(function (line) { return line.length > 0; });
  }

  function error(draft) {
    var lines = parse(draft);
    if (lines.length > MAX_QUESTIONS) return TEXT.tooMany;
    if (lines.some(function (line) { return line.length > MAX_CHARS; })) return TEXT.tooLong;
    return null;
  }

  function values(draft) {
    return error(draft) ? [] : parse(draft);
  }

  // Zähler oder Fehler direkt am Feld, ohne die Seite neu zu zeichnen (sonst verliert das Textfeld den Fokus)
  function updateStatus(status, draft) {
    var err = error(draft);
    status.className = err ? 'cvz-create-error' : 'cvz-status-hint';
    status.textContent = err || TEXT.count(parse(draft).length);
  }

  function field(draft) {
    var wrap = document.createElement('div');
    wrap.style.cssText = 'flex:1 1 100%;';

    var label = document.createElement('label');
    label.setAttribute('for', FIELD_ID);
    label.className = 'cvz-section-label';
    label.textContent = TEXT.label;

    var textarea = document.createElement('textarea');
    textarea.id = FIELD_ID;
    textarea.className = 'cvz-create-input';
    textarea.rows = 4;
    textarea.style.width = '100%';
    textarea.placeholder = TEXT.placeholder;
    textarea.value = (draft && draft.salesText) || '';
    textarea.setAttribute('aria-describedby', FIELD_ID + '-hint ' + FIELD_ID + '-status');

    var hint = document.createElement('p');
    hint.id = FIELD_ID + '-hint';
    hint.className = 'cvz-status-hint';
    hint.textContent = TEXT.hint;

    var status = document.createElement('p');
    status.id = FIELD_ID + '-status';
    status.setAttribute('aria-live', 'polite');
    updateStatus(status, draft);

    textarea.addEventListener('input', function () {
      draft.salesText = textarea.value;
      updateStatus(status, draft);
    });

    wrap.appendChild(label);
    wrap.appendChild(textarea);
    wrap.appendChild(hint);
    wrap.appendChild(status);
    return wrap;
  }

  window.CvzSalesQuestions = { field: field, error: error, values: values, MAX_QUESTIONS: MAX_QUESTIONS, MAX_CHARS: MAX_CHARS };
})();
