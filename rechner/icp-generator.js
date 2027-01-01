/*
 * ICP-Generator (/content-hub/icp-generator): Formular, Ergebnis und PDF-Export.
 * Einbindung: Webflow-Embed mit dem HTML (#icp-tool), dazu icp-generator.css und dieses Skript mit defer.
 */
(function () {
  'use strict';
  if (window._cvlyIcpInit) return;
  if (!document.getElementById('icp-tool')) return;
  window._cvlyIcpInit = true;

  var BACKEND_URL = "https://convertlyze-agent-api-production.up.railway.app/api/icp";

  var PDF_URL = "https://convertlyze-pdf-service-production.up.railway.app/generate-icp-pdf";

  // Schlichte Sammelmeldung für alles, was der Nutzer NICHT selbst beheben kann
  // (Netzwerkabbruch / "Failed to fetch", Timeout, Serveraussetzer). Hier zentral aenderbar.
  var TRANSIENT_MESSAGE = "Da ist etwas schiefgelaufen. Bitte versuche es noch einmal.";

  // Eine Antwort darf bis zu einer Minute dauern, deshalb wird erst danach abgebrochen.
  var TIMEOUT_MS = 90 * 1000;

  // Hält die zuletzt generierten ICP-Daten, damit der PDF-Button sie
  // ohne erneuten KI-Aufruf an den PDF-Service schicken kann.
  var letzteIcpDaten = null;

  var $ = function (id) { return document.getElementById(id); };
  var btn = $("icp-generate");
  var errorBox = $("icp-error");
  var soloCheckbox = $("icp-solo");

  // Welche Champion-Rollen gehören zu welcher Abteilung
  var CHAMPIONS_NACH_ABTEILUNG = {
    "Geschäftsführung": ["Geschäftsführung / C-Level"],
    "Marketing": ["Head of Marketing", "Performance Marketing Manager", "Content Lead"],
    "Vertrieb": ["Head of Sales", "Sales Manager"],
    "Customer Success": ["Head of Customer Success", "CS Manager"],
    "Produkt": ["Head of Product", "Product Manager"],
    "IT / Technik": ["CTO", "IT-Leitung", "IT-Koordinator"],
    "Operations": ["COO / Head of Operations", "Operations Manager"],
    "Personal / HR": ["Head of HR / Personalleitung", "HR Manager", "Recruiting Lead / Talent Acquisition"],
    "Einkauf": ["Einkaufsleitung / Head of Procurement", "Strategischer Einkäufer"],
    "Finanzen": ["CFO", "Controlling", "Buchhaltung / Finanzbuchhaltung"]
  };
  var CUSTOM_OPTION = "➜ Eigene Eingabe …";

  // Champion-Dropdown passend zur gewählten Abteilung neu aufbauen
  function fuelleChampions(abteilung) {
    var champSelect = $("icp-champion");
    var rollen = CHAMPIONS_NACH_ABTEILUNG[abteilung] || [];
    champSelect.innerHTML = "";
    rollen.forEach(function (r) {
      var opt = document.createElement("option");
      opt.textContent = r;
      champSelect.appendChild(opt);
    });
    // "Eigene Eingabe" immer als letzte Option
    var customOpt = document.createElement("option");
    customOpt.value = "__custom__";
    customOpt.textContent = CUSTOM_OPTION;
    champSelect.appendChild(customOpt);
    // Custom-Textfeld zurücksetzen, falls noch offen
    var champCustom = $("icp-champion-custom");
    champCustom.style.display = "none";
    champCustom.value = "";
  }

  // Initial befüllen (Standard-Abteilung ist Marketing)
  fuelleChampions($("icp-abteilung").value);

  // ============================================================
  // SOLO-LOGIK (exklusiver Schalter)
  // ------------------------------------------------------------
  // Ist Solo aktiv:
  //   - alle anderen Größen-Checkboxen werden abgehakt + gesperrt + ausgegraut
  //   - Abteilung + Champion werden ausgeblendet (sind dann sinnlos)
  // Wählt der Nutzer eine normale Größe, fliegt Solo automatisch raus.
  // ============================================================
  function normaleGroessen() {
    return Array.prototype.slice.call(document.querySelectorAll(".icp-groesse-normal"));
  }

  // Max. 3 Größenstufen; Reihenfolge der Auswahl für die FIFO-Logik.
  // Früh deklariert, damit setSoloModus zuverlässig darauf zugreifen kann.
  var MAX_GROESSEN = 3;
  var auswahlReihenfolge = [];

  function setSoloModus(an) {
    normaleGroessen().forEach(function (cb) {
      var zeile = cb.closest(".icp-check");
      if (an) {
        cb.checked = false;
        cb.disabled = true;
        if (zeile) zeile.classList.add("icp-disabled");
      } else {
        cb.disabled = false;
        if (zeile) zeile.classList.remove("icp-disabled");
      }
    });
    // Bei Solo-Aktivierung die gemerkte Auswahlreihenfolge leeren, da alle
    // normalen Größen abgewählt wurden.
    if (an) {
      auswahlReihenfolge = [];
    }
    // Abteilung + Champion aus-/einblenden
    $("icp-abteilung-field").classList.toggle("icp-hidden", an);
    $("icp-champion-field").classList.toggle("icp-hidden", an);
  }

  // Solo angeklickt -> Modus setzen
  soloCheckbox.addEventListener("change", function () {
    setSoloModus(soloCheckbox.checked);
  });

  // Wird eine normale Größe gewählt, Solo automatisch deaktivieren.
  // Außerdem: maximal 3 Größenstufen. Wird eine 4. gewählt, fliegt die
  // ZUERST gewählte automatisch raus (FIFO) – fühlt sich flüssiger an als
  // eine harte Sperre mit Fehlermeldung.

  // Vorausgewählte Checkbox (51–200 ist im HTML checked) initial erfassen,
  // damit das FIFO-Limit auch sie korrekt mitzählt.
  normaleGroessen().forEach(function (cb) {
    if (cb.checked) auswahlReihenfolge.push(cb);
  });

  function aktualisiereGroesseHint() {
    var hint = $("icp-groesse-hint");
    var anzahl = normaleGroessen().filter(function (cb) { return cb.checked; }).length;
    if (anzahl >= MAX_GROESSEN) {
      hint.textContent = "Maximal 3 Stufen erreicht. Eine weitere Auswahl ersetzt die älteste.";
      hint.classList.add("icp-warn");
    } else {
      hint.textContent = "Tipp: Je enger die Größenspanne, desto schärfer das ICP. Maximal 3 Stufen.";
      hint.classList.remove("icp-warn");
    }
  }

  normaleGroessen().forEach(function (cb) {
    cb.addEventListener("change", function () {
      // Solo deaktivieren, sobald eine normale Größe gewählt wird
      if (cb.checked && soloCheckbox.checked) {
        soloCheckbox.checked = false;
        setSoloModus(false);
      }

      if (cb.checked) {
        // Neu gewählte ans Ende der Reihenfolge
        auswahlReihenfolge.push(cb);
        // Über dem Limit? Älteste abwählen.
        while (auswahlReihenfolge.length > MAX_GROESSEN) {
          var aelteste = auswahlReihenfolge.shift();
          if (aelteste && aelteste !== cb) aelteste.checked = false;
        }
      } else {
        // Abgewählte aus der Reihenfolge entfernen
        auswahlReihenfolge = auswahlReihenfolge.filter(function (x) { return x !== cb; });
      }

      aktualisiereGroesseHint();
    });
  });

  // Initialer Hinweistext-Status
  aktualisiereGroesseHint();

  // Bei Abteilungswechsel: Champions neu laden (außer bei "Eigene Eingabe")
  $("icp-abteilung").addEventListener("change", function () {
    if (this.value !== "__custom__") {
      fuelleChampions(this.value);
    } else {
      // Bei eigener Abteilung gibt es keine Rollenliste -> Champion direkt auf Freitext.
      var champSelect = $("icp-champion");
      champSelect.innerHTML = '<option value="__custom__">' + CUSTOM_OPTION + "</option>";
      var champCustom = $("icp-champion-custom");
      champCustom.style.display = "block";
    }
  });

  function showError(msg) {
    errorBox.textContent = msg;
    errorBox.style.display = "block";
    // Fehlermeldung ins Sichtfeld holen - sonst steht der Fehler evtl.
    // ausserhalb des sichtbaren Bereichs und der Nutzer denkt, nichts passiert.
    errorBox.scrollIntoView({ behavior: "smooth", block: "center" });
  }
  function clearError() {
    errorBox.style.display = "none";
  }

  function escapeHtml(s) {
    return String(s || "").replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  // Custom-Felder: Textfeld einblenden, wenn "Eigene Eingabe …" gewählt ist
  ["icp-produkt", "icp-branche", "icp-abteilung", "icp-champion"].forEach(function (selId) {
    var sel = $(selId);
    var customField = $(sel.getAttribute("data-custom-target"));
    sel.addEventListener("change", function () {
      if (sel.value === "__custom__") {
        customField.style.display = "block";
        customField.focus();
      } else {
        customField.style.display = "none";
        customField.value = "";
      }
    });
  });

  // Liefert den effektiven Wert: bei "Eigene Eingabe" den Text, sonst den Dropdown-Wert
  function feldwert(selId) {
    var sel = $(selId);
    if (sel.value === "__custom__") {
      return $(sel.getAttribute("data-custom-target")).value.trim();
    }
    return sel.value;
  }

  btn.addEventListener("click", function () {
    var beschreibung = $("icp-beschreibung").value.trim();
    clearError();

    var istSolo = soloCheckbox.checked;

    var produkt = feldwert("icp-produkt");
    var branche = feldwert("icp-branche");

    // Bei Solo: Abteilung + Champion werden NICHT abgefragt (leer gesendet).
    // Bei Solo: Firmengröße = der Solo-Wert selbst.
    var abteilung = "";
    var champion = "";
    var groesse = "";

    if (istSolo) {
      groesse = soloCheckbox.value;
    } else {
      abteilung = feldwert("icp-abteilung");
      champion = feldwert("icp-champion");
      var groessenNodes = document.querySelectorAll(".icp-groesse-normal:checked");
      var groessen = Array.prototype.map.call(groessenNodes, function (n) { return n.value; });
      groesse = groessen.join(", ");

      if (groessen.length === 0) {
        showError("Bitte wähle mindestens eine Firmengröße.");
        return;
      }
      if (!abteilung || !champion) {
        showError("Bitte fülle die ausgewählten Eigene-Eingabe-Felder aus.");
        return;
      }
    }

    if (!produkt || !branche) {
      showError("Bitte fülle die ausgewählten Eigene-Eingabe-Felder aus.");
      return;
    }
    if (beschreibung.length < 20) {
      showError("Bitte beschreibe dein Produkt und das Problem, das es löst, in mindestens einem Satz.");
      return;
    }

    btn.disabled = true;
    btn.textContent = "Generiere ICP …";

    // Ladezustand: Formular ausblenden, Spinner zeigen
    $("icp-form").style.display = "none";
    $("icp-loading").style.display = "flex";
    // Spinner zentriert ins Sichtfeld holen, damit der Nutzer sofort sieht,
    // dass etwas passiert (das Formular kann hoch sein -> sonst liegt der
    // Spinner nach dem Ausblenden ausserhalb des sichtbaren Bereichs).
    $("icp-loading").scrollIntoView({ behavior: "smooth", block: "center" });

    var payload = {
      produkt: produkt,
      branche: branche,
      groesse: groesse,
      abteilung: abteilung,
      champion: champion,
      solo: istSolo,
      beschreibung: beschreibung,
      website: $("icp-website").value
    };

    // AbortController + Timeout: bricht den Request hart ab, statt ihn ewig
    // haengen zu lassen. Genau dieses Haengen erzeugt beim User "Failed to fetch".
    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

    fetch(BACKEND_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal
    })
      .then(function (res) {
        // Body defensiv parsen: bei 502/Proxy-Fehler ist die Antwort evtl. kein JSON.
        return res.json().catch(function () { return {}; }).then(function (data) {
          if (!res.ok) {
            // 400 (Validierung) und 429 (Rate-Limit) sind handlungsrelevant
            // -> konkrete Server-Meldung zeigen, "nochmal probieren" hilft dort nicht.
            if (res.status === 400 || res.status === 429) {
              throw new Error(data.error || "Bitte prüfe deine Eingaben.");
            }
            // Alles andere (500/502/...) ist ein Serveraussetzer -> Sammelmeldung.
            throw new Error(TRANSIENT_MESSAGE);
          }
          return data;
        });
      })
      .then(function (data) {
        renderResult(data);
      })
      .catch(function (err) {
        // Bei Fehler zurück zum Formular, damit die Meldung sichtbar ist
        $("icp-form").style.display = "block";
        // Timeout (AbortError) und Netzwerkabbruch (TypeError = "Failed to fetch")
        // -> schlichte Sammelmeldung statt kryptischer Browser-Meldung.
        if (err.name === "AbortError" || err instanceof TypeError) {
          showError(TRANSIENT_MESSAGE);
        } else {
          showError(err.message || TRANSIENT_MESSAGE);
        }
      })
      .finally(function () {
        clearTimeout(timeoutId);
        $("icp-loading").style.display = "none";
        btn.disabled = false;
        btn.textContent = "ICP generieren";
      });
  });

  function renderResult(data) {
    if (!data.felder || !data.felder.length) {
      showError("Es gab ein Problem bei der Generierung. Bitte versuche es erneut.");
      return;
    }

    var html = '';
    html += '<div class="icp-satz-card">';
    html += '<div class="icp-result-label" style="color:var(--teal);">// DEIN ICP IN EINEM SATZ</div>';
    html += '<p class="icp-satz">' + escapeHtml(data.satz) + '</p>';
    html += '</div>';

    data.felder.forEach(function (f) {
      var highlight = f.label === "Struggling Moment" ? " icp-highlight" : "";
      html += '<div class="icp-result-card' + highlight + '">';
      html += '<div class="icp-result-label">' + escapeHtml(f.label) + '</div>';
      html += '<div class="icp-result-wert">' + escapeHtml(f.wert) + '</div>';
      html += '<div class="icp-result-begr">' + escapeHtml(f.begruendung) + '</div>';
      html += '</div>';
    });

    // Buying-Center-Block (abgesetzt unter dem ICP).
    // Bei Solo-Selbstständigen liefert das Backend ein leeres Array -> Block entfällt.
    if (data.buying_center && data.buying_center.length) {
      html += '<div class="icp-bc-header">// WEITERE ROLLEN IM BUYING CENTER</div>';
      data.buying_center.forEach(function (r) {
        html += '<div class="icp-bc-card">';
        html += '<div class="icp-bc-rolle">' + escapeHtml(r.rolle) + '</div>';
        html += '<div class="icp-bc-zeile"><span class="icp-bc-tag">Motivation</span> ' + escapeHtml(r.motivation) + '</div>';
        html += '<div class="icp-bc-zeile"><span class="icp-bc-tag">Einwand</span> ' + escapeHtml(r.einwand) + '</div>';
        html += '</div>';
      });
    }

    // Convertlyze-Eintragungshinweis: Champion als Persona empfehlen
    var championFeld = null;
    data.felder.forEach(function (f) { if (f.label === "Champion") championFeld = f; });
    if (championFeld) {
      html += '<div class="icp-cv-card">';
      html += '<div class="icp-cv-label">// FÜR DEINE CONVERTLYZE-ANALYSE</div>';
      html += '<p class="icp-cv-text">Trag deinen Champion als <strong>Hauptzielgruppe (Persona)</strong> in die Convertlyze-Analyse ein:</p>';
      html += '<div class="icp-cv-wert">' + escapeHtml(championFeld.wert) + '</div>';
      html += '</div>';
    }

    // Daten merken, damit der PDF-Button sie ohne neuen KI-Aufruf nutzen kann
    letzteIcpDaten = data;

    html += '<button class="icp-pdf-btn" id="icp-pdf">Als PDF herunterladen</button>';
    html += '<button class="icp-reset" id="icp-reset">Neues ICP erstellen</button>';

    var resultBox = $("icp-result");
    resultBox.innerHTML = html;
    resultBox.style.display = "block";
    $("icp-form").style.display = "none";
    // An den Anfang des Ergebnisses scrollen (block:"start"), damit der Nutzer
    // oben beim "ICP in einem Satz" startet und nicht irgendwo in der Mitte.
    resultBox.scrollIntoView({ behavior: "smooth", block: "start" });

    $("icp-reset").addEventListener("click", function () {
      resultBox.style.display = "none";
      resultBox.innerHTML = "";
      $("icp-form").style.display = "block";
      clearError();
    });

    $("icp-pdf").addEventListener("click", function () {
      ladePdf(this);
    });
  }

  // ── PDF herunterladen ────────────────────────────────────────
  // Schickt die bereits vorliegenden ICP-Daten an den PDF-Service,
  // bekommt das PDF als Blob zurück und löst den Download aus.
  // KEIN erneuter KI-Aufruf – nutzt letzteIcpDaten.
  function ladePdf(btnEl) {
    if (!letzteIcpDaten) {
      showError("Es liegen keine ICP-Daten zum Export vor. Bitte generiere zuerst ein ICP.");
      return;
    }

    var originalText = btnEl.textContent;
    btnEl.disabled = true;
    btnEl.textContent = "PDF wird erstellt …";

    // Gleicher Schutz wie beim ICP-Call: harter Timeout gegen haengende Requests.
    var controller = new AbortController();
    var timeoutId = setTimeout(function () { controller.abort(); }, TIMEOUT_MS);

    fetch(PDF_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        felder: letzteIcpDaten.felder,
        buying_center: letzteIcpDaten.buying_center,
        satz: letzteIcpDaten.satz,
        website: ""
      }),
      signal: controller.signal
    })
      .then(function (res) {
        if (!res.ok) {
          // Fehlerantwort defensiv auslesen (evtl. kein JSON)
          return res.json().catch(function () { return {}; }).then(function (d) {
            throw new Error(d.error || "PDF konnte nicht erstellt werden.");
          });
        }
        return res.blob();
      })
      .then(function (blob) {
        // Blob als Datei-Download auslösen
        var url = URL.createObjectURL(blob);
        var a = document.createElement("a");
        a.href = url;
        a.download = "convertlyze-icp.pdf";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      })
      .catch(function (err) {
        // Timeout/Netzwerkabbruch -> schlichte Sammelmeldung
        if (err.name === "AbortError" || err instanceof TypeError) {
          showError(TRANSIENT_MESSAGE);
        } else {
          showError(err.message || "Das PDF konnte nicht erstellt werden. Bitte versuche es erneut.");
        }
      })
      .finally(function () {
        clearTimeout(timeoutId);
        btnEl.disabled = false;
        btnEl.textContent = originalText;
      });
  }
})();
