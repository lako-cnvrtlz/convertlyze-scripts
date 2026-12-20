/*
 * Diagramm-Modul, Teil 1: Regeln und Datenprüfung (SPEC-066, AK-5 bis AK-11).
 * Zweck: Prüft übergebene Knoten und Kanten und entscheidet, ob eine gewünschte Änderung erlaubt ist.
 * Einbindung: als erstes der fünf Diagramm-Skripte, vor diagrammLayout.js. Keine Webflow-Elemente nötig.
 * Reine Rechenlogik: kein Browser, kein Speicher, keine anderen Projektdateien. Dadurch ohne Oberfläche testbar.
 *
 * Eingabe: { knoten: [{ id, name, art, typ, phase, x?, y? }], kanten: [{ von, zu, art }] }
 * art bei Knoten: topic, conversion, pillar, seite. art bei Kanten: hierarchie (von ist übergeordnet) oder link.
 * Alle Funktionen verändern ihre Eingabe nie.
 */
(function () {
  'use strict';
  if (window.CVZ_DIAGRAMM_RULES) return;

  // Grenzen wie im Planer (SPEC-065 AK-46)
  var LIMITS = { knoten: 60, kanten: 150, name: 120 };
  var KANTEN_ARTEN = { hierarchie: true, link: true };

  function istZahl(v) { return typeof v === 'number' && isFinite(v); }
  function ok() { return { ok: true, grund: '' }; }
  function nein(grund) { return { ok: false, grund: grund }; }

  function finde(daten, id) {
    var liste = (daten && daten.knoten) || [];
    for (var i = 0; i < liste.length; i++) if (liste[i].id === id) return liste[i];
    return null;
  }

  function kanten(daten) { return (daten && daten.kanten) || []; }

  // Gibt die übergeordnete Seite zurück, falls es eine gibt.
  function elternVon(daten, id) {
    var k = kanten(daten);
    for (var i = 0; i < k.length; i++) if (k[i].art === 'hierarchie' && k[i].zu === id) return k[i].von;
    return null;
  }

  // Alle Unterseiten unterhalb von id, über beliebig viele Ebenen. Schutz gegen kaputte Daten mit Schleifen.
  function nachfahren(daten, id) {
    var gesehen = {};
    var stapel = [id];
    var k = kanten(daten);
    while (stapel.length) {
      var aktuell = stapel.pop();
      for (var i = 0; i < k.length; i++) {
        if (k[i].art === 'hierarchie' && k[i].von === aktuell && !gesehen[k[i].zu]) {
          gesehen[k[i].zu] = true;
          stapel.push(k[i].zu);
        }
      }
    }
    return gesehen;
  }

  // AK-6: Fehler melden, den Rest behalten. Liefert Kopien, die Eingabe bleibt unverändert.
  // Gültige gespeicherte Lagen (x und y als Zahlen) bleiben erhalten, alles andere wird verworfen (AK-5).
  function pruefe(daten) {
    var fehler = [];
    var knotenOut = [];
    var gesehen = {};
    var roh = daten && Array.isArray(daten.knoten) ? daten.knoten : [];
    for (var i = 0; i < roh.length; i++) {
      var n = roh[i];
      if (!n || typeof n.id !== 'string' || !n.id) { fehler.push({ code: 'knoten-ohne-id', text: 'Ein Knoten ohne Kennung wurde übersprungen.' }); continue; }
      if (gesehen[n.id]) { fehler.push({ code: 'knoten-doppelt', text: 'Der Knoten "' + n.id + '" kommt doppelt vor. Der erste bleibt.' }); continue; }
      gesehen[n.id] = true;
      var kopie = {};
      for (var key in n) if (Object.prototype.hasOwnProperty.call(n, key) && key !== 'x' && key !== 'y') kopie[key] = n[key];
      if (istZahl(n.x) && istZahl(n.y)) { kopie.x = n.x; kopie.y = n.y; }
      knotenOut.push(kopie);
    }
    var kantenOut = [];
    var kRoh = daten && Array.isArray(daten.kanten) ? daten.kanten : [];
    for (var j = 0; j < kRoh.length; j++) {
      var e = kRoh[j];
      if (!e || !gesehen[e.von] || !gesehen[e.zu]) {
        fehler.push({ code: 'kante-ohne-ziel', text: 'Eine Linie zeigt auf eine Seite, die es nicht gibt, und wurde übersprungen.' });
        continue;
      }
      if (!KANTEN_ARTEN[e.art]) { fehler.push({ code: 'kante-art', text: 'Eine Linie hat eine unbekannte Art und wurde übersprungen.' }); continue; }
      kantenOut.push({ von: e.von, zu: e.zu, art: e.art });
    }
    return { knoten: knotenOut, kanten: kantenOut, fehler: fehler };
  }

  // AK-11: nur die Anzeige wird gekürzt, die Daten bleiben unverändert.
  function kurz(name) {
    var t = typeof name === 'string' ? name : String(name == null ? '' : name);
    if (t.length <= LIMITS.name) return t;
    return t.slice(0, LIMITS.name - 1) + '…';
  }

  // AK-10
  function pruefeNeuerKnoten(daten) {
    var anzahl = ((daten && daten.knoten) || []).length;
    if (anzahl >= LIMITS.knoten) return nein('Es sind höchstens ' + LIMITS.knoten + ' Seiten je Topic möglich.');
    return ok();
  }

  function pruefeNeueKante(daten) {
    if (kanten(daten).length >= LIMITS.kanten) return nein('Es sind höchstens ' + LIMITS.kanten + ' Linien je Topic möglich.');
    return ok();
  }

  // AK-7
  function pruefeLink(daten, von, zu) {
    if (!finde(daten, von) || !finde(daten, zu)) return nein('Diese Seite gibt es nicht.');
    if (von === zu) return nein('Eine Seite kann nicht auf sich selbst verlinken.');
    var k = kanten(daten);
    for (var i = 0; i < k.length; i++) {
      if (k[i].art === 'link' && k[i].von === von && k[i].zu === zu) return nein('Diesen Link gibt es schon.');
    }
    return pruefeNeueKante(daten);
  }

  // AK-8 und AK-9. Hängt die Seite schon unter einer anderen, wird sie umgehängt (umhaengen und alt im Ergebnis).
  function pruefeUnterseite(daten, id, eltern) {
    var seite = finde(daten, id);
    var ziel = finde(daten, eltern);
    if (!seite || !ziel) return nein('Diese Seite gibt es nicht.');
    if (seite.art === 'topic') return nein('Das Topic ist immer die oberste Ebene und lässt sich nicht unterordnen.');
    if (id === eltern) return nein('Eine Seite kann nicht unter sich selbst hängen.');
    if (nachfahren(daten, id)[eltern]) return nein('Eine Seite kann nicht unter ihrer eigenen Unterseite hängen.');
    var alt = elternVon(daten, id);
    if (alt === eltern) return nein('Diese Seite hängt schon dort.');
    // Umhängen: die alte Zuordnung fällt weg, es kommt keine Linie dazu, also zählt die Grenze nicht.
    if (alt !== null) return { ok: true, grund: '', umhaengen: true, alt: alt };
    var grenze = pruefeNeueKante(daten);
    return grenze.ok ? { ok: true, grund: '', umhaengen: false, alt: null } : grenze;
  }

  // AK-9
  function pruefeVerschieben(daten, id) {
    var seite = finde(daten, id);
    if (!seite) return nein('Diese Seite gibt es nicht.');
    if (seite.art === 'topic') return nein('Das Topic bleibt immer oben und lässt sich nicht verschieben.');
    return ok();
  }

  window.CVZ_DIAGRAMM_RULES = {
    LIMITS: LIMITS,
    pruefe: pruefe,
    kurz: kurz,
    pruefeLink: pruefeLink,
    pruefeUnterseite: pruefeUnterseite,
    pruefeVerschieben: pruefeVerschieben,
    pruefeNeuerKnoten: pruefeNeuerKnoten,
    pruefeNeueKante: pruefeNeueKante
  };
})();
