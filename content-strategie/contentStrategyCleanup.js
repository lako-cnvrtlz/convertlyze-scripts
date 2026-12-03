(function () {
  'use strict';
  if (window.CVZ_CS_CLEANUP) return; // Init-Guard: Skript nur einmal laden
  // Einbindung: im Embed der Content-Strategie nach dem Hauptskript (contentStrategyAgent.app.js). Benötigt keine eigenen Webflow-Elemente.
  // Zwei kleine Bausteine des Aufräumens (SPEC-022 Scheibe 5):
  //   profileAnswers(el, annahmen, saved): Die Prüffragen zum Produkt im Profilformular, je Frage Ja, Nein oder Weiß nicht und optional ein Satz.
  //     Liefert { node, values() }. Der Server speichert nur Ja und Nein und nur zu Fragen des Profils. Ohne Fragen: null.
  //   offsiteNote(el, result): Der Satz zu Wettbewerbern und Nachschlagewerken bei den Offsite-Maßnahmen (result.offsite_others_text).
  // Das Skript rechnet nichts nach. Texte gehen nur als Textknoten in die Seite, nie als HTML. Fehlt dieses Skript, zeigt das Hauptskript die
  // Prüffragen wie bisher nur zum Lesen und lässt den Satz weg.

  var MAX_SENTENCE = 200;
  var CHOICES = [['ja', 'Ja'], ['nein', 'Nein'], ['weiss_nicht', 'Weiß nicht']];

  function norm(t) { return String(t == null ? '' : t).replace(/\s+/g, ' ').trim(); }

  function profileAnswers(el, annahmen, saved) {
    var questions = Array.isArray(annahmen) ? annahmen.filter(function (q) { return typeof q === 'string' && norm(q); }) : [];
    if (questions.length === 0) return null;
    var prior = {};
    (Array.isArray(saved) ? saved : []).forEach(function (a) {
      if (a && typeof a.frage === 'string' && (a.antwort === 'ja' || a.antwort === 'nein' || a.antwort === 'weiss_nicht')) prior[norm(a.frage)] = a;
    });
    var uid = 'cvz_cs_pa_' + Math.random().toString(36).slice(2);
    var rows = [];
    var box = el('div', { class: 'cvz-cs-callout cvz-pf-assumptions' });
    box.appendChild(el('p', {}, [el('strong', {}, ['Bitte besonders prüfen: ']), 'Das stand nicht klar auf deiner Seite. Du musst nichts beantworten, jede Antwort macht die Strategie genauer.']));
    questions.forEach(function (q, i) {
      var old = prior[norm(q)] || null;
      var radios = CHOICES.map(function (c) {
        var r = el('input', { type: 'radio', name: uid + '_' + i, value: c[0] });
        if (old && old.antwort === c[0]) r.checked = true;
        return { value: c[0], input: r, label: el('label', { class: 'cvz-cs-mode' }, [r, el('span', {}, [c[1]])]) };
      });
      var sentence = el('input', { type: 'text', maxlength: String(MAX_SENTENCE), placeholder: 'Ein Satz dazu (optional)' });
      sentence.value = old && typeof old.satz === 'string' ? old.satz.slice(0, MAX_SENTENCE) : '';
      box.appendChild(el('p', { class: 'cvz-cs-hint' }, [el('strong', {}, [q])]));
      box.appendChild(el('div', { class: 'cvz-cs-modes' }, radios.map(function (r) { return r.label; })));
      box.appendChild(sentence);
      rows.push({ frage: q, radios: radios, sentence: sentence });
    });
    return {
      node: box,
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

  function offsiteNote(el, result) {
    var text = result && typeof result.offsite_others_text === 'string' ? norm(result.offsite_others_text) : '';
    return text ? el('p', { class: 'cvz-cs-hint' }, [text]) : null;
  }

  window.CVZ_CS_CLEANUP = { profileAnswers: profileAnswers, offsiteNote: offsiteNote };
})();
