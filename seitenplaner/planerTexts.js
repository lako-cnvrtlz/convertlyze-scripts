/*
 * Seitenplaner: Hilfetexte
 *
 * Zweck: Zu jedem Briefing-Feld eine Leitfrage, ein gutes und ein schwaches
 * Beispiel. Die Texte sind abgenommen (Quelle: feldtexte.md der Spec). Reine
 * Daten, keine Oberfläche. Für Felder eigener Seitentypen gilt: These und Asset
 * zeigen den Hilfetext des Ratgebers, frei angelegte Felder haben keinen.
 * Einbindung: vor planerBriefing.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_TEXTS
 */
(function () {
  'use strict';
  if (window._cvlyPlannerTextsInit) return;
  window._cvlyPlannerTextsInit = true;

  var DATA = {
    "core": {
      "zielrolle": {
        "frage": "Wer genau liest diese Seite, mit Funktion im Unternehmen?",
        "gut": "Vertriebsleiter eines Maschinenbauers mit 60 Mitarbeitern, dessen Vertrieb Angebote in Outlook und Excel verwaltet.",
        "schwach": "Entscheider im Mittelstand."
      },
      "phase": {
        "frage": "In welcher Phase ist der Leser, wenn er auf dieser Seite landet?",
        "gut": "Bewertung. Er weiß, dass Excel nicht mehr reicht, und prüft, welche Art von Lösung passt.",
        "schwach": "Alle Phasen."
      },
      "autor": {
        "frage": "Wer steht fachlich für diese Seite gerade, und warum darf diese Person das sagen?",
        "gut": "Anja Brandt, Geschäftsführerin, hat in neun Jahren über 30 CRM-Einführungen im Mittelstand geleitet.",
        "schwach": "Redaktion."
      },
      "naechster_schritt": {
        "frage": "Was soll der Leser nach dieser Seite als Nächstes tun? Wähle eine Seite aus dem Baum oder schreibe es frei auf.",
        "gut": "Weiter zur Vergleichsseite \"CRM im Mittelstand: Excel, HubSpot oder Microsoft Dynamics\", weil er dort seine Optionen sortiert.",
        "schwach": "Mehr erfahren."
      }
    },
    "conversion": {
      "angebot": {
        "frage": "Was bekommt der Leser, und was muss er dafür tun?",
        "gut": "In 45 Minuten bekommst du eine Liste mit den drei größten Lücken in deinem Vertriebsprozess, auf Basis eines echten Angebots aus deinem Haus.",
        "schwach": "Wir bieten die beste CRM-Lösung für Ihr Unternehmen."
      },
      "ausloeser": {
        "frage": "Welches Ereignis bringt den Leser dazu, heute zu suchen?",
        "gut": "Ein Großkunde fragt nach dem Stand seines Angebots, und niemand weiß, wer zuletzt mit ihm gesprochen hat.",
        "schwach": "Digitalisierung wird immer wichtiger."
      },
      "these": {
        "frage": "Welche eine Aussage macht die Seite, die ein Wettbewerber so nicht machen kann?",
        "gut": "Ein CRM, das dem Vertrieb im ersten Monat eine Aufgabe abnimmt, wird genutzt. Eines, das nur das Management auswertet, nicht.",
        "schwach": "Mit uns wird Ihr Vertrieb effizienter."
      },
      "asset": {
        "frage": "Was aus deinem Unternehmen beweist das Versprechen? Wähle zuerst die Art, beschreibe es danach.",
        "gut": "Eigene Zahl: Auswertung von 11 Einführungen. Nach 90 Tagen nutzten 86 Prozent des Vertriebs das CRM, wenn es in Woche 1 eine Entlastung gab, sonst 41 Prozent.",
        "schwach": "Studien zeigen, dass ein CRM den Umsatz steigert."
      },
      "alternative": {
        "frage": "Was macht der Leser heute stattdessen, und warum funktioniert das noch halbwegs?",
        "gut": "Ein Outlook-Postfach und eine Excel-Liste des Vertriebsinnendienstes. Sie funktioniert, solange eine Person alles im Kopf hat.",
        "schwach": "Andere Anbieter."
      },
      "einwaende": {
        "frage": "Welche drei Einwände hören dein Vertrieb oder dein Support am häufigsten, und was antwortest du ehrlich?",
        "gut": "\"Mein Vertrieb pflegt das sowieso nicht.\" Antwort: In 9 von 11 Projekten hat er es getan, nachdem das Angebot direkt aus dem CRM entstand statt aus Word.",
        "schwach": "Zu teuer? Nein, unser Preis ist fair."
      },
      "referenz": {
        "frage": "Welcher Kunde sagt das mit Namen oder Funktion, und hat er der Nutzung zugestimmt?",
        "gut": "Markus Weber, Vertriebsleiter bei Maschinenbau Weber, Freigabe liegt schriftlich vor.",
        "schwach": "Zufriedene Kunden aus ganz Deutschland."
      },
      "handlung": {
        "frage": "Was steht auf dem Knopf, und was passiert danach in welcher Zeit?",
        "gut": "\"CRM-Check buchen\". Du bekommst innerhalb eines Werktags einen Termin.",
        "schwach": "Jetzt kostenlos testen!"
      }
    },
    "pillar": {
      "leitfrage": {
        "frage": "Welche große Frage beantwortet die Seite, so wie dein Kunde sie stellt?",
        "gut": "Wie führe ich ein CRM im Mittelstand ein, damit mein Vertrieb es wirklich nutzt?",
        "schwach": "Alles über CRM."
      },
      "vorgehen": {
        "frage": "Welche Methode nutzt ihr selbst oder eure Kunden, die man nicht überall liest?",
        "gut": "Die Drei-Wochen-Regel: Woche 1 eine Entlastung für den Vertrieb, Woche 2 höchstens fünf Pflichtfelder, Woche 3 ein erster Bericht, den der Vertrieb selbst nutzt.",
        "schwach": "Gehe strukturiert vor und binde alle Beteiligten ein."
      },
      "unterthemen": {
        "frage": "Welche Unterseiten gehören dazu, und welche Frage beantwortet jede?",
        "gut": "Vertrieb pflegt das CRM nicht (Ratgeber), Welche Felder braucht ein CRM (Ratgeber), Excel gegen CRM-Systeme (Vergleichsseite).",
        "schwach": "Weitere Tipps und Tricks."
      },
      "these": {
        "frage": "Welche Haltung vertritt die Pillar Page, die nicht jeder vertritt?",
        "gut": "Eine CRM-Einführung ist ein Verhaltensprojekt und kein Softwareprojekt.",
        "schwach": "Ein CRM ist wichtig für den Vertriebserfolg."
      },
      "asset": {
        "frage": "Was aus deinem Unternehmen trägt die These? Wähle zuerst die Art, beschreibe es danach.",
        "gut": "Erfahrungswert: In 8 von 11 Projekten mit schwacher Nutzung lag die Ursache nicht im Werkzeug, sondern in zu vielen Pflichtfeldern.",
        "schwach": "Branchenkenner sind sich einig."
      }
    },
    "ratgeber": {
      "frage": {
        "frage": "Welche einzelne Frage beantwortet der Artikel, so eng wie möglich?",
        "gut": "Was tue ich, wenn mein Vertrieb das CRM nach drei Monaten immer noch nicht pflegt?",
        "schwach": "Tipps für ein besseres CRM."
      },
      "these": {
        "frage": "Was ist deine direkte Antwort in einem Satz?",
        "gut": "Nicht mehr Druck, sondern ein Pflichtfeld weniger und eine Aufgabe weniger an anderer Stelle.",
        "schwach": "Es kommt auf die Situation an."
      },
      "asset": {
        "frage": "Welcher eigene Fall oder welche eigene Zahl stützt die Antwort? Wähle zuerst die Art, beschreibe es danach.",
        "gut": "Kundenfall: Ein Betrieb mit 12 Vertrieblern senkte die Pflichtfelder von 19 auf 6, die Pflegequote stieg in 6 Wochen von 38 auf 79 Prozent.",
        "schwach": "Viele Unternehmen kennen dieses Problem."
      },
      "gegenargument": {
        "frage": "Welcher kluge Einwand spricht gegen deine These, und wann hat er recht?",
        "gut": "In Branchen mit Dokumentationspflicht lassen sich Pflichtfelder nicht beliebig kürzen. Dort hilft nur, Felder vorzubelegen.",
        "schwach": "Manche sehen das anders."
      },
      "folgefrage": {
        "frage": "Welche Frage hat der Leser danach, und auf welche Seite im Baum führt sie?",
        "gut": "\"Welche Felder braucht ein CRM wirklich?\" mit Link auf den Ratgeber dazu.",
        "schwach": "Weitere Artikel finden Sie in unserem Blog."
      }
    },
    "vergleich": {
      "optionen": {
        "frage": "Welche Optionen vergleichst du, auch die, bei denen du nicht gewinnst?",
        "gut": "Excel mit sauberer Struktur, HubSpot, Microsoft Dynamics und ein Branchen-CRM.",
        "schwach": "Wir und die Konkurrenz."
      },
      "kriterien": {
        "frage": "Nach welchen Kriterien vergleichst du, und warum sind genau diese wichtig?",
        "gut": "Einführungsaufwand (Wochen bis zum produktiven Einsatz), Anpassbarkeit durch eigene Mitarbeiter, Kosten je Nutzer und Monat, Schnittstellen zur vorhandenen Software.",
        "schwach": "Preis, Leistung, Support."
      },
      "empfehlung": {
        "frage": "Wem empfiehlst du welche Option, auch wenn es nicht dein Angebot ist?",
        "gut": "Bis 5 Vertriebler reicht eine saubere Tabelle. Mit Marketing und Vertrieb im Verbund empfehlen wir HubSpot, bei starker Microsoft-Umgebung Microsoft Dynamics.",
        "schwach": "Unsere Beratung ist für alle die beste Wahl."
      },
      "nicht_geeignet": {
        "frage": "Für wen ist dein Angebot nicht gut, und woran erkennt man das?",
        "gut": "Nicht geeignet für Konzerne mit eigenem CRM-Team und für reines Endkundengeschäft, dafür fehlt uns die Erfahrung.",
        "schwach": "Für jeden geeignet."
      },
      "these": {
        "frage": "Was ist dein Gesamturteil, das ein Leser nach dem Lesen zitieren könnte?",
        "gut": "Entscheidend ist nicht das Werkzeug, sondern wer es nach dem Projekt pflegt.",
        "schwach": "Jedes System hat Vor- und Nachteile."
      },
      "asset": {
        "frage": "Woher stammt deine Bewertung? Wähle zuerst die Art, beschreibe es danach.",
        "gut": "Interview: Gespräche mit 9 Vertriebsleitern, die von Excel oder Outlook gewechselt sind, Notizen liegen vor.",
        "schwach": "Eigene Recherche."
      }
    },
    "fallstudie": {
      "ausgangslage": {
        "frage": "Wie sah es beim Kunden vorher aus, konkret und mit Größe?",
        "gut": "Maschinenbau Weber, 60 Mitarbeiter, 7 Vertriebler, Angebote in Outlook und Excel, drei verschiedene Kundenlisten.",
        "schwach": "Ein Unternehmen hatte Probleme im Vertrieb."
      },
      "zahlen": {
        "frage": "Welche zwei oder drei Zahlen zeigen die Veränderung, und über welchen Zeitraum?",
        "gut": "Dauer bis zum Angebot von 6 auf 3 Tage, Nutzung nach 90 Tagen bei 88 Prozent, gemessen über 90 Tage.",
        "schwach": "Deutlich effizienter."
      },
      "zitat": {
        "frage": "Was hat der Kunde in seinen Worten gesagt, und liegt die Freigabe vor?",
        "gut": "\"Ich sehe heute in einer Minute, was bei jedem Großkunden offen ist.\" Freigabe von Markus Weber am 3.11. per E-Mail.",
        "schwach": "Ein sehr zufriedener Kunde."
      },
      "nicht_gut": {
        "frage": "Was war schwierig, und was habt ihr daraus geändert?",
        "gut": "Die Altdaten lagen doppelt vor, die Bereinigung war zu knapp geplant. Seitdem rechnen wir zwei Tage dafür ein.",
        "schwach": "Es gab keine nennenswerten Schwierigkeiten."
      },
      "these": {
        "frage": "Was ist die eine Lehre, die andere Unternehmen mitnehmen können?",
        "gut": "Die Nutzung stieg, als das Angebot aus dem CRM entstand, nicht als der Vertrieb Daten nachtragen sollte.",
        "schwach": "Ein CRM lohnt sich."
      },
      "asset": {
        "frage": "Was belegt die Geschichte? Wähle zuerst die Art, beschreibe es danach.",
        "gut": "Eigene Zahl: Angebotsdaten aus 90 Tagen vor und nach der Einführung, Export liegt vor.",
        "schwach": "Der Kunde war zufrieden."
      }
    }
  };

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }

  /* Liefert { frage, gut, schwach } oder null. */
  function help(typeId, fieldId) {
    if (has(DATA.core, fieldId)) return DATA.core[fieldId];
    if (has(DATA, typeId) && typeId !== 'core' && has(DATA[typeId], fieldId)) return DATA[typeId][fieldId];
    if (fieldId === 'these' || fieldId === 'asset') return DATA.ratgeber[fieldId];
    return null;
  }

  window.CVZ_PLANNER_TEXTS = { help: help };
})();
