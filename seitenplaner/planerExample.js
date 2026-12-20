/*
 * Seitenplaner: Beispiel-Topic
 *
 * Zweck: Ein vollständig erfundenes Beispiel, das als zusätzliches Topic in den
 * Planer geladen werden kann. Es zeigt, wie ein ausgefülltes Briefing aussieht.
 * Alle Namen, Zahlen und Adressen sind erfunden. Reine Daten, keine Oberfläche.
 * Die Kennungen werden beim Laden durch neue ersetzt.
 * Einbindung: nach planerFields.js, vor planerUi.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_EXAMPLE
 */
(function () {
  'use strict';
  if (window._cvlyPlannerExampleInit) return;
  window._cvlyPlannerExampleInit = true;

  var AUTOR = 'Anja Brandt, Geschäftsführerin, hat in neun Jahren über 30 CRM-Einführungen im Mittelstand geleitet';

  var topic = {
    id: 'beispiel',
    name: 'CRM-Einführung im Mittelstand',
    zielgruppe: 'Beispiel, alle Angaben erfunden. Geschäftsführer und Vertriebsleiter mittelständischer B2B-Unternehmen mit 20 bis 100 Mitarbeitern',
    eingeklappt: false,
    seiten: [
      {
        id: 'b1', typ: 'conversion', titel: 'CRM-Check buchen', phase: 'entscheidung', eltern_id: null,
        briefing: {
          zielrolle: 'Vertriebsleiter eines Maschinenbauers mit 60 Mitarbeitern, dessen Vertrieb Angebote in Outlook und Excel verwaltet',
          autor: AUTOR,
          naechster_schritt: 'Terminbuchung für den CRM-Check',
          angebot: 'In 45 Minuten bekommst du eine Liste mit den drei größten Lücken in deinem Vertriebsprozess, auf Basis eines echten Angebots aus deinem Haus.',
          ausloeser: 'Ein Großkunde fragt nach dem Stand seines Angebots, und niemand weiß, wer zuletzt mit ihm gesprochen hat.',
          these: 'Ein CRM, das dem Vertrieb im ersten Monat eine Aufgabe abnimmt, wird genutzt. Eines, das nur das Management auswertet, nicht.',
          asset_art: 'eigene_zahl',
          asset: 'Auswertung von 11 Einführungen. Nach 90 Tagen nutzten 86 Prozent des Vertriebs das CRM, wenn es in Woche 1 eine Entlastung gab, sonst 41 Prozent.',
          alternative: 'Ein Outlook-Postfach und eine Excel-Liste des Vertriebsinnendienstes. Sie funktioniert, solange eine Person alles im Kopf hat.',
          einwaende: '"Mein Vertrieb pflegt das sowieso nicht." Antwort: In 9 von 11 Projekten hat er es getan, nachdem das Angebot direkt aus dem CRM entstand statt aus Word.',
          referenz: 'Markus Weber, Vertriebsleiter bei Maschinenbau Weber, Freigabe liegt vor',
          handlung: '"CRM-Check buchen". Termin innerhalb eines Werktags.'
        }
      },
      {
        id: 'b2', typ: 'pillar', titel: 'CRM-Einführung im Mittelstand, der Leitfaden', phase: 'erforschung', eltern_id: null,
        briefing: {
          zielrolle: 'Geschäftsführer eines B2B-Unternehmens mit 40 bis 80 Mitarbeitern',
          autor: 'Anja Brandt, Geschäftsführerin',
          naechster_schritt: 'Vergleichsseite',
          leitfrage: 'Wie führe ich ein CRM im Mittelstand ein, damit mein Vertrieb es wirklich nutzt?',
          vorgehen: 'Die Drei-Wochen-Regel: Woche 1 eine Entlastung für den Vertrieb, Woche 2 höchstens fünf Pflichtfelder, Woche 3 ein erster Bericht, den der Vertrieb selbst nutzt.',
          unterthemen: 'Vertrieb pflegt das CRM nicht (Ratgeber), Welche Felder braucht ein CRM (Ratgeber), Excel gegen CRM-Systeme (Vergleichsseite)',
          these: 'Eine CRM-Einführung ist ein Verhaltensprojekt und kein Softwareprojekt.',
          asset_art: 'erfahrungswert',
          asset: 'In 8 von 11 Projekten mit schwacher Nutzung lag die Ursache nicht im Werkzeug, sondern in zu vielen Pflichtfeldern.'
        }
      },
      {
        id: 'b3', typ: 'ratgeber', titel: 'Was tun, wenn der Vertrieb das CRM nicht pflegt', phase: 'bewertung', eltern_id: 'b2',
        briefing: {
          zielrolle: 'Vertriebsleiter, dessen CRM seit drei Monaten läuft',
          autor: 'Anja Brandt, Geschäftsführerin',
          naechster_schritt: 'Ratgeber zu den Feldern',
          frage: 'Was tue ich, wenn mein Vertrieb das CRM nach drei Monaten immer noch nicht pflegt?',
          these: 'Nicht mehr Druck, sondern ein Pflichtfeld weniger und eine Aufgabe weniger an anderer Stelle.',
          asset_art: 'kundenfall',
          asset: 'Ein Betrieb mit 12 Vertrieblern senkte die Pflichtfelder von 19 auf 6, die Pflegequote stieg in 6 Wochen von 38 auf 79 Prozent.',
          gegenargument: 'In Branchen mit Dokumentationspflicht lassen sich Pflichtfelder nicht beliebig kürzen. Dort hilft nur, Felder vorzubelegen.',
          folgefrage: '"Welche Felder braucht ein CRM wirklich?" mit Link auf den Ratgeber zu den Feldern.'
        }
      },
      {
        id: 'b4', typ: 'ratgeber', titel: 'Welche Felder braucht ein CRM wirklich', phase: 'bewertung', eltern_id: 'b2',
        briefing: {
          zielrolle: 'Vertriebsleiter vor der Einführung',
          frage: 'Welche Felder gehören ins CRM, und welche nicht?'
        }
      },
      {
        id: 'b5', typ: 'vergleich', titel: 'CRM im Mittelstand, Excel oder System', phase: 'vergleich', eltern_id: null,
        briefing: {
          zielrolle: 'Geschäftsführer eines B2B-Unternehmens mit 20 bis 100 Mitarbeitern',
          autor: 'Anja Brandt, Geschäftsführerin',
          naechster_schritt: 'Conversion-Seite',
          optionen: 'Excel mit sauberer Struktur, HubSpot, Microsoft Dynamics, ein Branchen-CRM',
          kriterien: 'Einführungsaufwand (Wochen bis zum produktiven Einsatz), Anpassbarkeit durch eigene Mitarbeiter, Kosten je Nutzer und Monat, Schnittstellen zur vorhandenen Software',
          empfehlung: 'Bis 5 Vertriebler reicht eine saubere Tabelle. Mit Marketing und Vertrieb im Verbund empfehlen wir HubSpot, bei starker Microsoft-Umgebung Microsoft Dynamics.',
          nicht_geeignet: 'Konzerne mit eigenem CRM-Team und reines Endkundengeschäft, dafür fehlt uns die Erfahrung.',
          these: 'Entscheidend ist nicht das Werkzeug, sondern wer es nach dem Projekt pflegt.',
          asset_art: 'interview',
          asset: 'Gespräche mit 9 Vertriebsleitern, die von Excel oder Outlook gewechselt sind, Notizen liegen vor.'
        }
      },
      {
        id: 'b6', typ: 'fallstudie', titel: 'Maschinenbau Weber halbiert die Dauer bis zum Angebot', phase: 'entscheidung', eltern_id: null,
        briefing: {
          zielrolle: 'Vertriebsleiter eines Maschinenbauers mit 40 bis 80 Mitarbeitern',
          autor: 'Anja Brandt, Geschäftsführerin',
          naechster_schritt: 'Conversion-Seite',
          ausgangslage: 'Maschinenbau Weber, 60 Mitarbeiter, 7 Vertriebler, Angebote in Outlook und Excel, drei verschiedene Kundenlisten.',
          zahlen: 'Dauer bis zum Angebot von 6 auf 3 Tage, Nutzung nach 90 Tagen bei 88 Prozent, gemessen über 90 Tage.',
          zitat: '"Ich sehe heute in einer Minute, was bei jedem Großkunden offen ist." Freigabe von Markus Weber per E-Mail.',
          nicht_gut: 'Die Altdaten lagen doppelt vor, die Bereinigung war zu knapp geplant. Seitdem rechnen wir zwei Tage dafür ein.',
          these: 'Die Nutzung stieg, als das Angebot aus dem CRM entstand, nicht als der Vertrieb Daten nachtragen sollte.',
          asset_art: 'eigene_zahl',
          asset: 'Angebotsdaten aus 90 Tagen vor und nach der Einführung, Export liegt vor.'
        }
      }
    ],
    links: [
      { id: 'l1', von: 'b2', zu: 'b3', ankertext: 'Wenn der Vertrieb nicht pflegt', grund: 'Leser mit akutem Problem direkt abholen' },
      { id: 'l2', von: 'b2', zu: 'b4', ankertext: 'Welche Felder wirklich nötig sind', grund: 'Vertiefung der Kernthese' },
      { id: 'l3', von: 'b2', zu: 'b5', ankertext: 'Excel oder CRM-System', grund: 'Übergang in die Vergleichsphase' },
      { id: 'l4', von: 'b3', zu: 'b4', ankertext: 'Welche Felder ein CRM braucht', grund: 'Folgefrage aus dem Artikel' },
      { id: 'l5', von: 'b3', zu: 'b2', ankertext: 'Leitfaden zur CRM-Einführung', grund: 'Rückweg zum Überblick' },
      { id: 'l6', von: 'b4', zu: 'b6', ankertext: 'Wie Maschinenbau Weber das gelöst hat', grund: 'Nachweis zur These' },
      { id: 'l7', von: 'b4', zu: 'b2', ankertext: 'Leitfaden zur CRM-Einführung', grund: 'Rückweg zum Überblick' },
      { id: 'l8', von: 'b5', zu: 'b6', ankertext: 'Fall aus der Praxis', grund: 'Nachweis zur Empfehlung' },
      { id: 'l9', von: 'b5', zu: 'b1', ankertext: 'CRM-Check buchen', grund: 'Nächster Schritt in der Entscheidung' },
      { id: 'l10', von: 'b6', zu: 'b1', ankertext: 'Eigenen CRM-Check buchen', grund: 'Nächster Schritt in der Entscheidung' }
    ]
  };

  window.CVZ_PLANNER_EXAMPLE = {
    unternehmen: { name: 'Brandt CRM Beratung (Beispiel)', domain: 'beispiel-brandt.example' },
    topic: topic
  };
})();
