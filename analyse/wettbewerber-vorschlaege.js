/**
 * Convertlyze: Wettbewerber-Vorschläge im Analyse-Formular
 *
 * Zeigt im Schritt "Wettbewerber" bis zu drei Seiten zur Auswahl, die zum Thema des Kunden ranken.
 * Ein Klick übergibt die Adresse an das Formular. Bleibt die Suche ohne Ergebnis, erscheint nichts:
 * Der Kunde trägt die Adresse dann selbst ein.
 *
 * Einbinden (Webflow, Seite /analyse/formular, im Embed VOR analyse-formular-steps.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<COMMIT>/analyse/wettbewerber-vorschlaege.js"></script>
 * Die Stile stehen in analyse/analyse-formular-steps.css.
 *
 * Benötigte Webflow-Elemente: keine. Das Formular legt den Platz (.cvz-an-vor) selbst an und läuft auch ohne dieses Script.
 */
(function () {
  'use strict';
  if (window.CVZVorschlaege) return;

  // ── Konfiguration ──────────────────────────────────────────────────────────
  var PFAD = '/api/analyse/wettbewerber-vorschlaege';
  var ZEITGRENZE_MS = 15000;
  var HOECHSTZAHL = 3;
  var TEXTE = {
    titel: 'Diese Seiten ranken zu deinem Thema',
    sucht: 'Wir suchen Seiten, die zu deinem Thema ranken ...'
  };

  function el(tag, klasse, text) {
    var e = document.createElement(tag);
    if (klasse) e.className = klasse;
    // textContent, weil Name und Adresse von fremden Websites stammen
    if (text) e.textContent = text;
    return e;
  }
  function kurz(adresse) { return adresse.replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, ''); }
  function brauchbar(v) { return !!v && typeof v.adresse === 'string' && /^https?:\/\//i.test(v.adresse); }

  // opt.apiBase: Adresse der API, opt.getToken: liefert das Anmelde-Token oder null
  function erstelle(opt) {
    var schluessel = null, laeuft = false, liste = [], abbruch = null;
    var platz = null, wahl = null, gewaehlt = '';

    // Startet eine Suche. Gleiche Eingaben lösen keine zweite aus, weil jede Suche auf die Tagesgrenze zählt.
    async function suche(adresse, keyword) {
      var neu = JSON.stringify([adresse, keyword]);
      if (!adresse || !keyword || neu === schluessel) return;
      if (abbruch) abbruch.abort();
      schluessel = neu; laeuft = true; liste = []; zeichne();
      var eigener = abbruch = new AbortController();
      var uhr = setTimeout(function () { eigener.abort(); }, ZEITGRENZE_MS);
      var treffer = [];
      try {
        var token = await opt.getToken();
        if (token) {
          var res = await fetch(opt.apiBase + PFAD, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
            body: JSON.stringify({ adresse: adresse, keyword: keyword }),
            signal: eigener.signal
          });
          var daten = res.ok ? await res.json() : null;
          if (daten && Array.isArray(daten.vorschlaege)) treffer = daten.vorschlaege.filter(brauchbar).slice(0, HOECHSTZAHL);
        }
      } catch (e) { /* Ohne Vorschläge bleibt das leere Feld */ }
      clearTimeout(uhr);
      // Eine verspätete Antwort auf ältere Eingaben zählt nicht mehr
      if (neu !== schluessel) return;
      laeuft = false; liste = treffer; zeichne();
    }

    function zeichne() {
      if (!platz) return;
      platz.textContent = '';
      if (laeuft) { platz.appendChild(el('p', 'cvz-an-hint', TEXTE.sucht)); return; }
      if (!liste.length) return;
      var titel = el('p', 'cvz-an-vor-titel', TEXTE.titel);
      titel.id = 'cvz-an-vor-titel';
      var gruppe = el('div', 'cvz-an-vor-liste');
      gruppe.setAttribute('role', 'group');
      gruppe.setAttribute('aria-labelledby', titel.id);
      liste.forEach(function (v) {
        var knopf = el('button', 'cvz-an-vor-knopf');
        knopf.type = 'button';
        knopf.appendChild(el('span', 'cvz-an-vor-name', v.name || kurz(v.adresse)));
        knopf.appendChild(el('span', 'cvz-an-vor-adresse', kurz(v.adresse)));
        knopf.addEventListener('click', function () { markiere(v.adresse); wahl(v.adresse); });
        gruppe.appendChild(knopf);
      });
      platz.appendChild(titel);
      platz.appendChild(gruppe);
      markiere(gewaehlt);
    }

    // Hebt den Vorschlag hervor, dessen Adresse im Feld steht
    function markiere(adresse) {
      gewaehlt = (adresse || '').trim();
      if (!platz) return;
      Array.prototype.forEach.call(platz.querySelectorAll('button'), function (knopf, i) {
        knopf.setAttribute('aria-pressed', String(!!gewaehlt && liste[i].adresse === gewaehlt));
      });
    }

    return {
      suche: suche,
      markiere: markiere,
      zeige: function (container, adresse, onWahl) { platz = container; wahl = onWahl; gewaehlt = (adresse || '').trim(); zeichne(); },
      anzahl: function () { return liste.length; },
      enthaelt: function (adresse) { return liste.some(function (v) { return v.adresse === (adresse || '').trim(); }); }
    };
  }

  window.CVZVorschlaege = { erstelle: erstelle };
})();
