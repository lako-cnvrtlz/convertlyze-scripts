(function () {
  'use strict';
  if (window.CVZ_CS_CLEANUP) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Kleine Bausteine des Aufräumens (SPEC-022 Scheibe 5):
  //   profileAnswers(el, annahmen, saved, hinweise): Die offenen Punkte zum Produkt im Profilformular, je Aussage Stimmt, Stimmt nicht oder Keine Informationen verfügbar und optional ein Satz.
  //     Gespeicherte Profile können noch Fragen enthalten (Fragezeichen am Ende), sie behalten Ja und Nein statt Stimmt und Stimmt nicht.
  //     Davor stehen die Hinweise zum Entwurf (hinweise: woher er stammt, was verschoben oder weggelassen wurde) als Text ohne Auswahl, denn auf einen Hinweis
  //     kann man nicht antworten. Liefert { node, values() }. Der Server speichert nur ja und nein und nur zu Einträgen des Profils.
  //     Ohne Einträge und ohne Hinweise: null.
  //   offsiteNote(el, result): Der Satz zu Wettbewerbern und Nachschlagewerken bei den Offsite-Maßnahmen (result.offsite_others_text).
  // Das Skript rechnet nichts nach. Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, zeigt das Hauptskript die
  // Einträge nur zum Lesen und lässt den Satz weg.

  var MAX_SENTENCE = 200;
  // Der Wert weiss_nicht bleibt, weil Entwurf und Server ihn so kennen. Nur die Beschriftung für Nutzer ist neu.
  var CHOICES = [['ja', 'Ja'], ['nein', 'Nein'], ['weiss_nicht', 'Keine Informationen verfügbar']];
  var STATEMENT_CHOICES = [['ja', 'Stimmt'], ['nein', 'Stimmt nicht'], ['weiss_nicht', 'Keine Informationen verfügbar']];
  var INTRO_QUESTIONS = 'Das stand nicht klar auf deiner Seite. Du musst nichts beantworten, jede Antwort macht die Strategie genauer.';
  var INTRO_STATEMENTS = 'Dazu haben wir auf deinen Seiten nichts Eindeutiges gefunden. Du musst nichts auswählen, jede Angabe macht die Strategie genauer.';

  // Eigene Regeln für die Prüffragen: Frage gut lesbar (Hauptschriftfarbe statt gedämpft), Abstand zwischen den Fragen,
  // damit ein Zusatzfeld nicht wie das Label der nächsten Frage wirkt. Nur feste Texte, keine Nutzereingaben.
  var STYLE_ID = 'cvz-pf-assumptions-style';
  var STYLE_CSS = [
    '.cvz-pf-assumptions .cvz-pf-q{border:0;margin:0 0 22px;padding:0 0 18px;min-width:0;border-bottom:1px solid var(--cvz-border);}',
    '.cvz-pf-assumptions .cvz-pf-q:last-of-type{margin-bottom:0;padding-bottom:0;border-bottom:0;}',
    '.cvz-pf-assumptions .cvz-pf-question{float:left;width:100%;padding:0;margin:0 0 10px;font-size:15px;font-weight:600;line-height:1.4;color:var(--cvz-text);}',
    '.cvz-pf-assumptions .cvz-pf-question + *{clear:both;}',
    '.cvz-pf-assumptions .cvz-cs-modes{margin-bottom:10px;}',
  ].join('');

  function ensureStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var st = document.createElement('style');
    st.id = STYLE_ID;
    st.textContent = STYLE_CSS;
    document.head.appendChild(st);
  }

  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }

  function isQuestion(t) { return /\?$/.test(norm(t)); }

  function profileAnswers(el, annahmen, saved, hinweise) {
    var questions = Array.isArray(annahmen) ? annahmen.filter(function (q) { return typeof q === 'string' && norm(q); }) : [];
    var notes = profileNotes(el, hinweise);
    if (questions.length === 0) return notes ? { node: notes, values: function () { return []; } } : null;
    var prior = {};
    (Array.isArray(saved) ? saved : []).forEach(function (a) {
      if (a && typeof a.frage === 'string' && (a.antwort === 'ja' || a.antwort === 'nein' || a.antwort === 'weiss_nicht')) prior[norm(a.frage)] = a;
    });
    ensureStyle();
    var uid = 'cvz_cs_pa_' + Math.random().toString(36).slice(2);
    var rows = [];
    var box = el('div', { class: 'cvz-cs-callout cvz-pf-assumptions' });
    box.appendChild(el('p', {}, [el('strong', {}, ['Bitte besonders prüfen: ']), questions.every(isQuestion) ? INTRO_QUESTIONS : INTRO_STATEMENTS]));
    questions.forEach(function (q, i) {
      var old = prior[norm(q)] || null;
      var choices = isQuestion(q) ? CHOICES : STATEMENT_CHOICES;
      var radios = choices.map(function (c) {
        var r = el('input', { type: 'radio', name: uid + '_' + i, value: c[0] });
        if (old && old.antwort === c[0]) r.checked = true;
        return { value: c[0], input: r, label: el('label', { class: 'cvz-cs-mode' }, [r, el('span', {}, [c[1]])]) };
      });
      // Das Feld hat keine sichtbare Beschriftung, deshalb aria-label mit Bezug zur Frage.
      var sentence = el('input', { type: 'text', maxlength: String(MAX_SENTENCE), placeholder: 'Ein Satz dazu (optional)', 'aria-label': (isQuestion(q) ? 'Ein Satz zur Frage: ' : 'Ein Satz zur Aussage: ') + q });
      sentence.value = old && typeof old.satz === 'string' ? old.satz.slice(0, MAX_SENTENCE) : '';
      // fieldset und legend fassen die Antworten zu einer Frage zusammen (Tastatur- und Screenreader-Bedienung).
      box.appendChild(el('fieldset', { class: 'cvz-pf-q' }, [
        el('legend', { class: 'cvz-pf-question' }, [q]),
        el('div', { class: 'cvz-cs-modes' }, radios.map(function (r) { return r.label; })),
        sentence,
      ]));
      rows.push({ frage: q, radios: radios, sentence: sentence });
    });
    return {
      node: notes ? el('div', {}, [notes, box]) : box,
      // Nur Fragen mit einer Auswahl. "Weiß nicht" wird mitgegeben (der Entwurf soll sich die Auswahl merken), der Server speichert es nicht.
      values: function () {
        var out = [];
        rows.forEach(function (r) {
          var picked = r.radios.filter(function (x) { return x.input.checked; })[0];
          if (!picked) return;
          var item = { frage: r.frage, antwort: picked.value };
          var s = norm(r.sentence.value).slice(0, MAX_SENTENCE);
          if (s) item.satz = s;
          out.push(item);
        });
        return out;
      },
    };
  }

  function profileNotes(el, hinweise) {
    var notes = Array.isArray(hinweise) ? hinweise.filter(function (n) { return typeof n === 'string' && norm(n); }) : [];
    if (notes.length === 0) return null;
    var list = el('ul', { class: 'cvz-cs-topic-alt-list' }, notes.map(function (n) { return el('li', {}, [norm(n)]); }));
    return el('div', { class: 'cvz-cs-callout cvz-pf-notes' }, [el('strong', {}, ['Zum Entwurf: ']), 'Das solltest du wissen, bevor du bestätigst.', list]);
  }

  function offsiteNote(el, result) {
    var text = result && typeof result.offsite_others_text === 'string' ? norm(result.offsite_others_text) : '';
    return text ? el('p', { class: 'cvz-cs-hint' }, [text]) : null;
  }

  window.CVZ_CS_CLEANUP = { profileAnswers: profileAnswers, offsiteNote: offsiteNote };
})();
