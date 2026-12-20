/*
 * Seitenplaner: Felddefinitionen
 *
 * Zweck: Legt fest, welche Felder das Briefing je Seitentyp hat, welche davon
 * Pflicht sind, welche Phasen und welche Asset-Arten es gibt. Reine Daten, keine
 * Oberfläche, kein Speicher.
 * Einbindung: vor planerCore.js und den anderen Skripten des Seitenplaners.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_FIELDS
 */
(function () {
  'use strict';
  if (window._cvlyPlannerFieldsInit) return;
  window._cvlyPlannerFieldsInit = true;

  function f(id, label, type, required) {
    return { id: id, label: label, type: type || 'longtext', required: !!required };
  }

  var phases = [
    { id: 'erforschung', label: 'Erforschung' },
    { id: 'bewertung', label: 'Bewertung' },
    { id: 'vergleich', label: 'Vergleich' },
    { id: 'entscheidung', label: 'Entscheidung' }
  ];

  var assetKinds = [
    { id: 'kundenfall', label: 'Kundenfall' },
    { id: 'eigene_zahl', label: 'Eigene Zahl' },
    { id: 'screenshot', label: 'Screenshot' },
    { id: 'interview', label: 'Interview' },
    { id: 'erfahrungswert', label: 'Erfahrungswert' },
    { id: 'sonstiges', label: 'Sonstiges' }
  ];

  var coreFields = [
    f('zielrolle', 'Zielrolle', 'text', false),
    f('phase', 'Journey-Phase', 'phase', false),
    f('autor', 'Autor mit fachlicher Rolle', 'text', false),
    f('naechster_schritt', 'Nächster Schritt für den Leser', 'text', false)
  ];

  var types = [
    {
      id: 'conversion',
      label: 'Conversion-Seite',
      fields: [
        f('angebot', 'Angebot in einem Satz'),
        f('ausloeser', 'Auslöser: warum jetzt'),
        f('these', 'Versprechen (die These)', 'longtext', true),
        f('asset', 'Nachweis zum Versprechen (das Asset)', 'asset', true),
        f('alternative', 'Alternative des Kunden'),
        f('einwaende', 'Einwände mit Antworten'),
        f('referenz', 'Echte Referenz'),
        f('handlung', 'Handlungsaufforderung')
      ]
    },
    {
      id: 'pillar',
      label: 'Pillar Page',
      fields: [
        f('leitfrage', 'Leitfrage'),
        f('vorgehen', 'Eigenes Vorgehen oder Rahmenwerk'),
        f('unterthemen', 'Unterthemen'),
        f('these', 'These', 'longtext', true),
        f('asset', 'Asset', 'asset', true)
      ]
    },
    {
      id: 'ratgeber',
      label: 'Ratgeber oder Wissensartikel',
      fields: [
        f('frage', 'Konkrete Frage'),
        f('these', 'These', 'longtext', true),
        f('asset', 'Asset', 'asset', true),
        f('gegenargument', 'Gegenargument'),
        f('folgefrage', 'Folgefrage mit Link')
      ]
    },
    {
      id: 'vergleich',
      label: 'Vergleichsseite',
      fields: [
        f('optionen', 'Verglichene Optionen'),
        f('kriterien', 'Kriterien mit Begründung'),
        f('empfehlung', 'Ehrliche Empfehlung'),
        f('nicht_geeignet', 'Für wen nicht geeignet'),
        f('these', 'These (die Gesamtbewertung)', 'longtext', true),
        f('asset', 'Asset (Quelle der Bewertung)', 'asset', true)
      ]
    },
    {
      id: 'fallstudie',
      label: 'Fallstudie',
      fields: [
        f('ausgangslage', 'Ausgangslage'),
        f('zahlen', 'Zahlen vorher und nachher'),
        f('zitat', 'Kundenzitat mit Freigabe'),
        f('nicht_gut', 'Was nicht gut lief'),
        f('these', 'These (die Lehre daraus)', 'longtext', true),
        f('asset', 'Asset (zum Beispiel die Zahlen)', 'asset', true)
      ]
    }
  ];

  function typeById(id) {
    for (var i = 0; i < types.length; i++) {
      if (types[i].id === id) return types[i];
    }
    return null;
  }

  window.CVZ_PLANNER_FIELDS = {
    version: 1,
    phases: phases,
    assetKinds: assetKinds,
    coreFields: coreFields,
    types: types,
    typeById: typeById
  };
})();
