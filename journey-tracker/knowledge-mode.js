/**
 * Convertlyze - Hinweise im KI-Wissens-Check: Angaben ohne Quelle, fehlender Vergleich (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/knowledge-mode.js
 *
 * Zweck: Unter jeder Angabe stehen die Seiten, die ein Modell dazu genannt hat. Nennt ein Modell zu einem Bereich, den
 * es kennt, keine Seite, steht dort "Gemini: ohne Quelle" beziehungsweise "ChatGPT: ohne Quelle". So ist je Angabe
 * sichtbar, was belegt ist. Woher eine Angabe ohne Quelle stammt, ist nicht bekannt und wird deshalb nicht behauptet.
 *
 * Dazu Hinweise unter der Abdeckung:
 * - warum es keine Veränderung zur vorherigen Prüfung gibt (Felder comparison_note und source_use_changed)
 * - warum Änderungen an der Website bei Antworten ohne Quelle später wirken (Feld answers_without_source)
 * - wie viele Bereiche geprüft sind, wenn Antworten fehlen (Felder engines_incomplete, checked_dimensions)
 * Dazu ein kurzer Zustand hinter der Zahl in der Übersicht ("Gemini 23 % (teils ohne Quelle)"), weil die Hinweise dort
 * eingeklappt sind und die Zahl sonst wie gesichertes Wissen wirkt.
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
  var HINT = ' hat zu diesen Angaben keine Seite genannt. Prüft sie, bevor ihr euch darauf verlasst.';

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

  // Anzeigenamen in fester Reihenfolge. Unbekannte Einträge fallen weg.
  function engineNames(list) {
    if (!Array.isArray(list)) return [];
    return ENGINES.filter(function (pair) { return list.indexOf(pair[0]) !== -1; }).map(function (pair) { return pair[1]; });
  }

  function changedText(names) {
    return names.join(' und ') + (names.length > 1 ? ' haben' : ' hat') + ' diesmal bei anderen Fragen Quellen genannt als zuvor. ' +
      'Das allein kann die Abdeckung stark verändern. Deshalb zeigen wir hier keine Veränderung.';
  }

  function withoutSourceText(names) {
    var many = names.length > 1;
    return names.join(' und ') + (many ? ' haben' : ' hat') + ' bei dieser Prüfung nicht für alle Antworten Quellen genannt. ' +
      'Bei Antworten ohne Quelle wirken Änderungen eurer Website oft erst mit neuem Modell. ' +
      (many ? 'Suchen ' + names.join(' und ') : 'Sucht ' + names[0]) + ' im Web, können sie früher sichtbar werden.';
  }

  // "ChatGPT: 7 von 13 Bereichen geprüft. ..." für KI-Systeme, bei denen Antworten fehlen, sonst null.
  function partialText(check) {
    var checked = check.checked_dimensions, total = check.dimension_count;
    if (!checked || typeof checked !== 'object' || typeof total !== 'number') return null;
    var parts = ENGINES.filter(function (pair) {
      var list = checked[pair[0]];
      return engineNames(check.engines_incomplete).indexOf(pair[1]) !== -1 && Array.isArray(list) && list.length < total;
    }).map(function (pair) { return pair[1] + ': ' + checked[pair[0]].length + ' von ' + total + ' Bereichen geprüft'; });
    if (!parts.length) return null;
    return parts.join(', ') + '. Zu den übrigen Bereichen kam keine Antwort. ' +
      'Die Abdeckung gilt nur für die geprüften Bereiche, deshalb zeigen wir keine Veränderung.';
  }

  function noteTexts(check) {
    var texts = [], key = check.comparison_note, partial = partialText(check);
    if (partial) texts.push(partial);
    if (typeof key === 'string' && Object.prototype.hasOwnProperty.call(COMPARISON_NOTES, key)) texts.push(COMPARISON_NOTES[key]);
    var changed = engineNames(check.source_use_changed);
    if (changed.length) texts.push(changedText(changed));
    var open = engineNames(check.answers_without_source);
    if (open.length) texts.push(withoutSourceText(open));
    return texts;
  }

  // Hinweise für die Karte mit der Abdeckung: ein Absatz, bei mehreren ein Fragment mit allen Absätzen, sonst null.
  function comparisonNote(check) {
    var nodes = (check && typeof check === 'object' ? noteTexts(check) : []).map(function (text) {
      var p = document.createElement('p');
      p.className = 'cvz-thin-data-note';
      p.textContent = text;
      return p;
    });
    if (nodes.length < 2) return nodes[0] || null;
    var all = document.createDocumentFragment();
    nodes.forEach(function (p) { all.appendChild(p); });
    return all;
  }

  // Zusatz hinter der Abdeckung eines KI-Systems in der Übersicht, zum Beispiel " (teils ohne Quelle)", sonst ''.
  function coverageSuffix(check, engine) {
    if (!check || typeof check !== 'object') return '';
    var name = engineNames([engine])[0], states = [];
    var checked = check.checked_dimensions && check.checked_dimensions[engine];
    if (name && engineNames(check.engines_incomplete).indexOf(name) !== -1 && Array.isArray(checked) &&
        typeof check.dimension_count === 'number' && checked.length < check.dimension_count) {
      states.push(checked.length + ' von ' + check.dimension_count + ' geprüft');
    }
    if (name && engineNames(check.answers_without_source).indexOf(name) !== -1) states.push('teils ohne Quelle');
    return states.length ? ' (' + states.join(', ') + ')' : '';
  }

  window.CVZKnowledgeMode = {
    unsourced: unsourced, unsourcedHtml: unsourcedHtml, comparisonNote: comparisonNote, coverageSuffix: coverageSuffix
  };
})();
