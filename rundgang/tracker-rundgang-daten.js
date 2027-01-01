/*
 * Beispieldaten und Texte des Tracker-Rundgangs (fiktive Domain).
 * Einbindung: vor tracker-rundgang.js, beide mit defer.
 */
!(function () {
  var e = 'belegwerk-beispiel.de',
    n = 'docmind-beispiel.de',
    i = 'smartintake-beispiel.de',
    t = 'vergleichsradar-beispiel.de',
    r = 'wissensportal-beispiel.de',
    a = 'bewertungsportal-beispiel.de',
    s = 'intelligente dokumentenverarbeitung',
    u = 'Dokumentenverarbeitung',
    o = [
      ['exploration', 'Erforschung', '#A99CE0'],
      ['evaluation', 'Bewertung', '#5aacd2'],
      ['comparison', 'Vergleich', '#4ec68a'],
      ['decision', 'Entscheidung', '#c98e2a'],
    ],
    l = {
      exploration: [
        [r, 52, 'Erklärseite', 0],
        [n, 27, 'Produktseite', 1],
      ],
      evaluation: [
        [n, 38, 'Produktseite', 1],
        [r, 29, 'Erklärseite', 0],
      ],
      comparison: [
        [t, 47, 'Vergleichsartikel', 1],
        [n, 44, 'Produktseite', 1],
      ],
      decision: [
        [i, 31, 'Produktseite', 1],
        [a, 22, 'Bewertungsportal', 0],
      ],
    },
    h = {
      exploration: [
        ['Was ist intelligente ' + u + '?', 5, 0, 'Erklärseite'],
        ['Wie funktioniert automatische Rechnungserkennung?', 0, 0, 'Erklärseite'],
        ['Welche Dokumente lassen sich automatisch auslesen?', 2, -1, 'Erklärseite'],
        ['Was bringt Dokumentenautomatisierung im Mittelstand?', 3, -1, 'Fachartikel'],
      ],
      evaluation: [
        ['Worauf achten bei Software zur ' + u + '?', 2, 0, 'Fachartikel'],
        ['Ist automatische ' + u + ' DSGVO-konform?', 0, 0, 'Erklärseite'],
        ['Welche Anbieter für Belegerfassung gibt es in Deutschland?', 1, 1, 'Vergleichsartikel'],
        ['Wie lässt sich Belegerfassung an die Buchhaltungssoftware anbinden?', 0, 1, 'Dokumentation'],
      ],
      comparison: [
        ['Beste Software für Rechnungsverarbeitung im Mittelstand', 0, 0, 'Vergleichsartikel'],
        ['IDP Software Vergleich für KMU', 0, 1, 'Vergleichsartikel'],
        ['Alternativen zu manueller Belegerfassung', 0, 1, 'Fachartikel'],
        ['DSGVO-konforme Software zur Belegerfassung im Vergleich', 0, 2, 'Vergleichsartikel'],
        ['Belegerfassung mit EU-Hosting: welche Anbieter?', 0, 2, 'Produktseite'],
      ],
      decision: [
        ['Was kostet Software zur Belegerfassung im Mittelstand?', 0, 0, 'Produktseite'],
        ['Wie läuft die Einführung einer Belegerfassung ab?', 0, 1, 'Erklärseite'],
        ['Erfahrungen mit Software zur Belegerfassung', 0, 2, 'Bewertungsportal'],
        [u + ' Software kostenlos testen', 2, 2, 'Produktseite'],
        ['Auftragsverarbeitung bei Software zur Belegerfassung', 0, 2, 'Erklärseite'],
      ],
    };
  function d(e) {
    for (var n = 0; n < o.length; n++) if (o[n][0] === e) return n;
    return 0;
  }
  var g = [
      ['exploration', s, '1.900', 'Ø 6', ['Rankt bereits (Position 6)', '#35a86b'], 'Ja', 'Primäres Keyword'],
      [
        'evaluation',
        'rechnungen automatisch auslesen',
        '1.300',
        'Ø 17,4',
        ['Knapp an Seite 1 vorbei (Position 17,4)', '#c98e2a'],
        'Nein',
        'Keyword-Idee',
      ],
      [
        'comparison',
        'dokumentenverarbeitung software vergleich',
        '880',
        'nicht in Top 10',
        ['Nachfrage vorhanden, noch nicht platziert', '#5aacd2'],
        'Ja',
        'Keyword-Idee',
      ],
      [
        'decision',
        'belegerfassung automatisieren kosten',
        'n. v.',
        'nicht geprüft',
        ['Idee ohne bestätigte Nachfrage', '#B7CAC6'],
        'Noch nicht geprüft',
        'Problemfrage (KI-Vorschlag)',
      ],
    ],
    c = [
      {
        p: 'Was ist intelligente ' + u + '?',
        n: 7,
        q: [
          ['intelligente dokumentenverarbeitung definition', 7],
          ['idp software deutschland', 5],
          ['dokumentenverarbeitung ki unterschied ocr', 4],
          ['was ist idp', 3],
        ],
        days: [
          [0, ['intelligente dokumentenverarbeitung definition', 'idp software deutschland', 'dokumentenverarbeitung ki unterschied ocr']],
          [2, ['intelligente dokumentenverarbeitung definition', 'idp software deutschland', 'was ist idp']],
          [4, ['intelligente dokumentenverarbeitung definition', 'was ist idp']],
        ],
      },
      { p: 'Welche Anbieter für Belegerfassung gibt es in Deutschland?', n: 6 },
      { p: 'Worauf achten bei Software zur ' + u + '?', n: 5 },
    ],
    m = [
      [
        42,
        'vor 6 Wochen',
        'Überarbeitung',
        'Ratgeber „Was ist IDP?“ mit Beispielen und FAQ überarbeitet',
        'Verbessert',
        '#4ec68a',
        'Verlinkungsrate Erforschung: 19 % in den 8 Wochen davor, 28 % seit 7 Tagen nach der Änderung (vor allem Gemini).',
      ],
      [
        14,
        'vor 2 Wochen',
        'Neue Seite',
        'Blogartikel zu DSGVO und ' + u + ' veröffentlicht',
        'Zu früh für ein Urteil',
        '#B7CAC6',
        'Erst 2 Wochen Abstand. Bewertet wird frühestens nach 4 Wochen.',
      ],
    ],
    f = [
      {
        id: 'p1',
        pr: 1,
        k: 'gap',
        ph: 'comparison',
        imp: 'hoch',
        cat: 'Content-Lücke',
        src: ['Content-Lücke', 'IDP Software Vergleich für KMU'],
        t: 'Eine eigene Vergleichsseite fehlt',
        s: 'Bei allen fünf Vergleichs-Prompts wird keine eurer Seiten verlinkt. ' + t + ' und ' + n + ' teilen sich die Verlinkungen.',
        q: 'IDP Software Vergleich für KMU',
        r: 'Eine Vergleichsseite mit Kriterientabelle veröffentlichen: Preis, Integrationen, Datenschutz, Einführungszeit. Fair vergleichen und auch eigene Schwächen benennen, damit KI-Systeme die Seite als neutrale Quelle einordnen.',
      },
      {
        id: 'p3',
        pr: 2,
        k: 'ki',
        ph: 'decision',
        imp: 'hoch',
        cat: 'KI-Sichtbarkeit',
        src: ['Content-Lücke', 'Erfahrungen mit Software zur Belegerfassung'],
        t: 'Bei Preis- und Erfahrungsfragen fehlt eine Seite, die die KI verlinken kann',
        s: 'Prompts zu Preisen und Erfahrungen werden mit Drittquellen beantwortet. Eine eigene Preisseite und Kundenstimmen tauchen nicht auf.',
        q: 'Erfahrungen mit Software zur Belegerfassung',
        r:
          'Preisseite mit konkreten Zahlen und Kundenstimmen veröffentlichen. Bewertungen auf Portalen einholen, die in den Antworten oft verlinkt werden, zum Beispiel ' +
          a +
          '.',
      },
      {
        id: 'p2',
        pr: 3,
        k: 'google',
        ph: 'evaluation',
        imp: 'mittel',
        cat: 'Google-Ranking',
        src: ['Handlungsfeld', 'Knapp an Seite 1 vorbei'],
        t: 'Die Erklärseite zu Rechnungen steht knapp hinter Seite 1',
        s: 'Die Seite rankt für „rechnungen automatisch auslesen“ auf Position 17,4 und hat genug Nachfrage für einen schnellen Hebel.',
        r: 'Meta-Title und H1 auf das Suchwort schärfen, einen FAQ-Block mit Beispielen ergänzen und aus den Ratgeber-Artikeln intern verlinken.',
      },
      {
        id: 'p4',
        pr: 4,
        k: 'wissen',
        ph: 'alle_phasen',
        imp: 'mittel',
        cat: 'KI-Wissen',
        src: [
          'KI-Wissen',
          'Preise und Preismodell',
          'KI-Wissen',
          'Kundenstimmen und Bewertungen',
          'KI-Wissen',
          'Abgrenzung zu Wettbewerbern',
        ],
        t: 'ChatGPT und Gemini fehlen drei Informationen für einen fairen Vergleich',
        s: 'Ohne diese Angaben tragen beide Modelle in der Vergleichstabelle „keine Informationen“ ein und weichen auf allgemeine Aussagen aus.',
        r: 'Preisseite mit Tabelle, Referenzseite mit Kundenstimmen und eine Seite veröffentlichen, die euch von Wettbewerbern abgrenzt. Bewertungsprofile auf Portalen ergänzen.',
      },
      {
        id: 'p5',
        pr: 5,
        k: 'pr',
        ph: 'exploration',
        imp: 'mittel',
        cat: 'Digital PR',
        src: ['Quellen-Analyse', 'Meistverlinkte Portale'],
        t: 'Die meistverlinkten Portale nennen euch nicht',
        s:
          r +
          ' wird bei 52 % der Fragen in der Erforschung als Quelle verlinkt, ' +
          a +
          ' bei 22 % in der Entscheidung. Eure Domain kommt auf beiden Portalen nicht vor.',
        r:
          'Auf ' +
          r +
          ' einen Fachbeitrag oder Expertenkommentar zu intelligenter ' +
          u +
          ' anbieten, mit Link auf eure Erklärseite. Auf ' +
          a +
          ' ein Profil anlegen und Bewertungen einholen. So kommt ihr in Quellen vor, auf die KI-Antworten ohnehin zugreifen.',
      },
    ],
    b = {
      lv: {
        bekannt: ['Bekannt', '#4ec68a'],
        teilweise: ['Teilweise', '#c98e2a'],
        unbekannt: ['Unbekannt', '#de5b50'],
        widerspruechlich: ['Widersprüchlich', '#A99CE0'],
      },
      dims: [
        [
          'Angebot und Leistungen',
          'bekannt',
          'bekannt',
          'Beide Modelle beschreiben Belegwerk als Software für die automatische Belegerfassung.',
          [
            ['ChatGPT', e + '/loesungen', 1],
            ['ChatGPT', r + ': Belegerfassung erklärt', 0],
            ['Gemini', e + '/loesungen', 1],
          ],
        ],
        [
          'Einordnung und Produktkategorie',
          'bekannt',
          'bekannt',
          'Beide ordnen Belegwerk in die Dokumentenverarbeitung für den Mittelstand ein.',
        ],
        ['Zielgruppe', 'bekannt', 'teilweise', 'Gemini nennt nur „Unternehmen“, ohne Branche oder Größe.'],
        [
          'Anwendungsfälle und gelöste Probleme',
          'bekannt',
          'teilweise',
          'Gemini nennt nur die Rechnungserfassung, ChatGPT auch die Belegablage.',
        ],
        ['Preise und Preismodell', 'unbekannt', 'unbekannt', 'Keine gesicherten Preisangaben, beide verweisen auf „Preis auf Anfrage“.'],
        ['Testphase, Mindestlaufzeit, Kündigung', 'unbekannt', 'unbekannt', 'Keine Angaben zu Testphase, Laufzeit oder Kündigung.'],
        ['Funktionsumfang', 'teilweise', 'teilweise', 'Nur allgemeine Funktionen, keine Details zu Integrationen.'],
        ['Unterschiede zu Wettbewerbern', 'teilweise', 'unbekannt', 'Keine belegten Unterschiede zu ' + n + ' und ' + i + '.'],
        ['Referenzen, Kundenstimmen und Bewertungen', 'unbekannt', 'unbekannt', 'Keine auffindbaren Bewertungen oder Referenzen.'],
        [
          'Schwächen und Kritikpunkte',
          'unbekannt',
          'teilweise',
          'Gemini nennt allgemeine Kritik an Belegerfassung, ChatGPT nichts Konkretes.',
        ],
        [
          'Integrationen, Onboarding, Support',
          'teilweise',
          'teilweise',
          'Die DATEV-Anbindung wird genannt, zu Onboarding und Support fehlt jede Angabe.',
        ],
        [
          'Datenschutz, Hosting-Standort, Compliance',
          'teilweise',
          'widerspruechlich',
          'ChatGPT nennt EU-Hosting, Gemini nennt einen US-Anbieter.',
          [
            ['ChatGPT', e + '/datenschutz', 1],
            ['Gemini', t, 0, 1],
          ],
        ],
        [
          'Unternehmen (Sitz, Größe, Gründung, Team)',
          'bekannt',
          'teilweise',
          'Sitz bekannt, Gründungsjahr und Größe fehlen bei Gemini.',
          [['ChatGPT', e + '/ueber-uns', 1]],
        ],
      ],
      prev: [44, 25],
    },
    p = [
      {
        k: 'ov',
        t: 'Thema anlegen',
        s: 'Start mit einem Thema',
        h: 'Ein Thema genügt.',
        m: 'Ihr müsst keine Prompts selbst schreiben. Aus Thema und Angebotsseite entsteht ein Vorschlag für das komplette Prompt-Set, den ihr vor dem Start prüft. Er nennt weder euren Firmennamen noch eure Domain, damit eure Marke die Messung nicht verzerrt.',
        p: 'Du trägst ein Thema ein, auf Wunsch mit der URL deiner Angebotsseite. Convertlyze schlägt daraus bis zu 20 Prompts vor, verteilt auf die vier Phasen der Kaufentscheidung. Du bearbeitest sie, ergänzt eigene und bestätigst. Danach fragt der Tracker sie täglich bei ChatGPT und Gemini ab. Google AI Overviews prüft er für zehn feste Suchbegriffe des Themas täglich, für die übrigen wöchentlich.',
        a: [
          'Thema und optional die URL eurer Angebotsseite. Daraus leiten wir Zielgruppe und Buying Center ab. „Weiter“ startet den Rollen-Vorschlag. Ist die Google Search Console für die Domain noch nicht verbunden, erscheint hier ein Hinweis mit Link zum Verbinden. Das Anlegen blockiert er nicht.',
          'Alle Themen der Domain mit Status. Eine neue Auswertung läuft im Hintergrund, die Seite aktualisiert sich von selbst.',
          'Themen sind Slots: Du siehst jederzeit, wie viele im Team genutzt werden und wie viele frei sind. Im kostenlosen Plan könnt ihr ein Thema 7 Tage testen.',
          'Content-Strategie erstellen: öffnet das Strategie-Tool mit Thema, Domain und den Messdaten dieses Themas schon eingetragen.',
        ],
      },
      {
        k: 'bc',
        t: 'Buying Center',
        s: 'Wer entscheidet mit?',
        h: 'Für jede Rolle die passenden Prompts.',
        m: 'Gemessen wird aus Sicht der Personen, die mitentscheiden. So seht ihr später, ob die IT-Leitung euch in KI-Antworten findet und die Datenschutzbeauftragte nicht.',
        p: 'Im zweiten Schritt schlägt Convertlyze bis zu drei Rollen vor, die beim Kauf mitentscheiden. Der Tracker formuliert die Prompts so, wie die jeweilige Person ChatGPT oder Gemini fragen würde. Im dritten Schritt prüfst du die Prompts: Du bearbeitest sie und ergänzt eigene, bis zu 24 pro Thema und mindestens vier je Phase. Erst nach deiner Bestätigung startet die Messung.',
        a: [
          'Zielgruppe und Rollen kommen aus eurer Angebotsseite und dem Thema. Du prüfst den Vorschlag und passt ihn an.',
          'Pro Rolle: Einstiegsphase, Motivation (prägt die Fragen am Anfang der Journey) und Einwand (prägt die Fragen kurz vor der Entscheidung).',
          '„Treibt den Kauf“ bekommt mehr Prompts. Es sind bewusst nur drei Rollen. Jede bekommt ab ihrer Einstiegsphase in jeder Phase eigene Prompts, damit pro Rolle und Phase eine klare Aussage möglich bleibt.',
        ],
      },
      {
        k: 'situation',
        t: 'Übersicht',
        s: 'Die Lage in einem Blick',
        h: 'Wie sichtbar seid ihr gerade in KI-Antworten?',
        m: 'In 30 Sekunden wisst ihr, in welcher Phase ihr fehlt, welche eurer Seiten verlinkt werden und was als Nächstes ansteht.',
        p: 'Wo seid ihr stark, welche eurer Seiten verlinkt die KI, wer wird an eurer Stelle genannt, was ist als Nächstes zu tun? Die Übersicht beantwortet das, bevor du in Details einsteigst.',
        a: [
          'Die Zahlen werden berechnet, Claude formuliert nur. Damit steht keine erfundene Zahl im Text. Die Zusammenfassung entsteht monatlich. Die Details klappst du bei Bedarf auf.',
          'Meistverlinkte Quellen: Welche Domains KI-Antworten zu eurem Thema am häufigsten verlinken, mit Typ. Wettbewerber sind rot markiert.',
          'Pro Phase eine Einschätzung: Wo ihr früh gefunden werdet und wo nicht.',
          'Sichtbarkeit je Rolle: Anteil der Fragen, bei denen eine eurer Seiten verlinkt wurde, je Rolle und Phase. Rot heißt: bisher bei keiner Frage verlinkt.',
          'Welche eurer Seiten die KI verlinkt: pro Seite ein Status. „aktiv“ wird weiter verlinkt, „neu“ seit kurzem, „einmalig“ nur an einem Tag, „nicht mehr“ früher verlinkt. Ein Klick auf eine Seite zeigt die Fragen dazu und die Textstelle, die die KI übernommen hat.',
          'Ganz unten: die drei wichtigsten offenen Maßnahmen. Alle Maßnahmen mit Begründung und Daten stehen im Tab Maßnahmen.',
          'Als PDF exportieren: Bericht mit Journey, Prompts, Wettbewerb und Maßnahmenplan. Mit Pro oder Enterprise mit eigenem Logo und eigener Farbe.',
        ],
      },
      {
        k: 'situation',
        v: 'wissen',
        sc: 1,
        t: 'KI-Wissen',
        s: 'Was die KI über euch weiß',
        h: 'Kennt die KI euer Angebot? Und was fehlt, damit sie euch fair vergleicht?',
        m: 'Ihr seht, was ein Interessent als Antwort bekommt, bevor er eure Seite kennt, und auf welche Seiten sich das Modell dabei stützt.',
        p: 'Einmal im Monat stellt der Tracker ChatGPT und Gemini drei Fragen: zweimal, was sie über das Unternehmen wissen, und einmal, wie sie es mit Wettbewerbern vergleichen würden. Die Antworten werden in 13 Wissensbereichen ausgewertet. Ob die Angaben stimmen, prüft der Tracker nicht. Er zeigt Lücken und Widersprüche.',
        a: [
          'Abdeckung: Wie vollständig kennt jedes Modell die 13 Wissensbereiche. Wird aus den Einstufungen berechnet.',
          'Pro Bereich siehst du, ob ein Modell konkret, nur vage oder gar nichts weiß, oder ob sich die Modelle widersprechen. Darunter stehen die Quellen, auf die sich die Modelle bei dieser Aussage stützen. Eure eigenen Seiten sind hervorgehoben.',
          'Fehlende Informationen für einen fairen Vergleich: Die Maßnahme dazu steht mit Begründung und Ort der Veröffentlichung im Tab Maßnahmen.',
        ],
        x:
          "<details class='jt-pr'><summary>So lauten die Abfragen an ChatGPT und Gemini</summary><p><b>1. Wissensabfrage:</b> Was weißt du über das Unternehmen Belegwerk (" +
          e +
          ') und sein Angebot zum Thema „' +
          s +
          '“? Gehe auf diese Punkte ein: 1) Angebot und Leistungen, 2) Einordnung und Produktkategorie, 3) Zielgruppe, 4) Anwendungsfälle und gelöste Probleme, 5) Preise und Preismodell, 6) Testphase, Mindestlaufzeit, Kündigung, 7) Funktionsumfang. Wenn du zu einem Punkt keine gesicherten Informationen hast, schreibe ausdrücklich „keine gesicherten Informationen“. Erfinde nichts.</p><p><b>2. Wissensabfrage:</b> Gleiche Frage mit diesen Punkten: 1) Unterschiede zu Wettbewerbern, 2) Referenzen, Kundenstimmen und Bewertungen, 3) Schwächen und Kritikpunkte, 4) Integrationen, Onboarding, Support, 5) Datenschutz, Hosting-Standort, Compliance, 6) Unternehmen (Sitz, Größe, Gründung, Team).</p><p><b>3. Vergleich:</b> Vergleiche Belegwerk (' +
          e +
          ') mit ' +
          n +
          ', ' +
          i +
          ' beim Thema „' +
          s +
          '“. Vergleiche Preis, Funktionsumfang, Zielgruppe sowie Stärken und Schwächen. Wenn du zu Belegwerk bei einem Punkt keine gesicherten Informationen hast, schreibe das ausdrücklich in die Vergleichstabelle, statt zu raten.</p></details>',
      },
      {
        k: 'journey',
        t: 'Journey',
        s: 'Sichtbarkeit pro Phase',
        h: 'In welcher Phase der Kaufentscheidung fehlt ihr?',
        m: 'Ein Pfeil erscheint erst ab 10 Prozentpunkten Veränderung. Das normale Schwanken von KI-Antworten löst keinen Alarm aus.',
        p: 'Die Journey zeigt, wie oft eine eurer Seiten in jeder Phase der Kaufentscheidung in ChatGPT und Gemini verlinkt wird, im Vergleich zu den 28 Tagen davor. Pro Phase steht dabei, welche eurer Seiten das waren. Google AI Overviews stehen als eigene Zeile darunter.',
        a: [
          'Ein Balken pro Kanal: Anteil der Antworten, die eine eurer Seiten verlinken. Der Pfeil zeigt die Veränderung zu den 28 Tagen davor, aber erst ab 10 Prozentpunkten. So reagiert ihr nur auf echte Entwicklungen.',
          'Google AI Overview als eigene Zeile: Hier steht, bei wie vielen der geprüften Suchbegriffe Google ein AI Overview zeigt und ob eure Domain darin verlinkt ist. Zehn feste Suchbegriffe je Thema werden täglich geprüft, die übrigen wöchentlich.',
          'Meistverlinkte Quellen: die zwei Domains, die in dieser Phase am häufigsten verlinkt werden, mit Inhaltstyp. Bestätigte Wettbewerber sind markiert.',
          'Pro Karte ein Hinweis mit Handlung, zum Beispiel eine Chance oder ein Rückgang. Der Link führt zu den Maßnahmen.',
          'Eure Seiten in dieser Phase: die Seiten, die am häufigsten verlinkt wurden, mit Zahl der Antworten. Steht dort „Keine eurer Seiten verlinkt“, kommt ihr in dieser Phase nicht vor.',
        ],
      },
      {
        k: 'wettbewerb',
        t: 'Wettbewerb',
        s: 'Wer besetzt euren Platz?',
        h: 'Wer besetzt euren Platz in den Antworten?',
        m: 'Du siehst, welche Seiten eurer Wettbewerber die KI verlinkt, und in welcher Phase. Daran erkennst du, welcher Seitentyp bei dir noch fehlt.',
        p: 'Hier steht, welche Anbieter und Quellen ChatGPT und Gemini statt euch nennen, wie oft und bei welchen Fragen.',
        a: [
          'Verlinkt oder genannt? Eine KI kann eure Marke im Text nennen, eine eurer Seiten als Quelle verlinken oder beides. Das sind verschiedene Signale. Nur genannt kann heißen, dass eine passende Seite fehlt oder schwer zu finden ist.',
          'Welche Seiten der Wettbewerber werden verlinkt? Je beobachtetem Wettbewerber die verlinkten Seiten mit Zahl der Antworten. Probier die Phasen aus: Sie zeigen, mit welchen Inhalten Wettbewerber in einer Kaufphase sichtbar sind.',
          'Meistverlinkte Quellen: Welche Domains in den Antworten zu eurem Thema verlinkt werden, mit Typ. Wettbewerber sind rot markiert.',
          'Beobachtete Wettbewerber: Diese Domains steuern den Alert „Wettbewerber überholt euch“ und werden gesondert hervorgehoben.',
        ],
      },
      {
        k: 'massnahmen',
        t: 'Maßnahmen',
        s: 'Was als Nächstes zu tun ist',
        h: 'Was tut ihr, und was hat es gebracht?',
        m: 'Eine priorisierte Liste statt einer Datenflut. Jede Maßnahme mit Beleg, Priorität und konkreter Empfehlung, und danach die Auswertung, ob es gewirkt hat.',
        p: 'Oben der Verlauf eurer Sichtbarkeit, darunter der Maßnahmenplan: priorisierte Vorschläge, nach Phase gruppiert, dazu eure eigenen Maßnahmen. Jede Maßnahme hat einen Status. Für umgesetzte siehst du später, was sich danach bewegt hat.',
        a: [
          'Sichtbarkeit im Verlauf: ein Punkt pro Woche, jeweils der Anteil der Antworten der letzten 28 Tage, in denen eine eurer Seiten verlinkt wurde. Senkrechte Linien markieren eure Maßnahmen.',
          'Nach Phase gruppiert, die Nummer zeigt die Priorität. Jede Maßnahme nennt Grundlage, Situation, Beleg und Empfehlung. Dazu gehören auch Digital-PR-Maßnahmen aus den meistverlinkten Portalen.',
          'Status je Maßnahme: Offen, In Arbeit, Zurückgestellt, Verworfen oder Erledigt. Probier es aus: Erledigte erscheinen im Verlauf, verworfene stehen mit Grund darunter und werden nicht erneut vorgeschlagen.',
          'Eigene Maßnahmen und Ereignisse trägst du hier ein, auch solche außerhalb des Plans, mit Status.',
          'Bereits umgesetzt: jede Maßnahme mit Einschätzung. Bewertet wird frühestens nach vier Wochen. Gemessen wird ein zeitlicher Zusammenhang, kein Beweis für Ursache und Wirkung.',
          'Änderungs-Chronik: eingetragene Maßnahmen und automatische System-Erkennungen, chronologisch.',
        ],
      },
      {
        k: 'daten',
        t: 'Daten',
        s: 'Alles nachprüfbar',
        h: 'Die Zahlen lassen sich bis zur einzelnen KI-Antwort nachlesen.',
        m: 'Wenn im Meeting jemand fragt, woher eine Zahl kommt, klappst du die Antwort auf. Fan-out zeigt zusätzlich, welche Suchanfragen ChatGPT selbst im Web startet.',
        p: 'Keywords, Fragen, Prompts, Fan-out, Quellen und Google-Search-Console-Daten liegen offen, jeweils in einem eigenen Bereich.',
        a: [
          'Sechs Bereiche, oben mit Anzahl. Pro Bereich steht der Stand der Daten und der nächste Durchlauf.',
          [
            'Keywords je Phase mit Suchvolumen, eurer Google-Position (Search Console, sonst SERP-Check), Einschätzung und der Angabe, ob Google dazu ein AI Overview ausspielt. KI-Ideen ohne Nachfragedaten sind gekennzeichnet.',
            'keywords',
          ],
          [
            'Prompts: Jeden Prompt aufklappen und die KI-Antwort samt verlinkter Quellen pro Kanal und Lauf lesen. KI-Vorschläge sind gekennzeichnet und fließen erst in die Auswertung ein, wenn ihr sie mit Phase hinzufügt.',
            'prompts',
          ],
          [
            'Fan-out: Die Suchanfragen, die ChatGPT zu einem Prompt selbst im Web startet, mit Anzahl der Läufe. Daraus lassen sich Themen für neue Inhalte ableiten. Nur für ChatGPT verfügbar.',
            'fanout',
          ],
          [
            'Quellen: Welche Seiten ChatGPT bei der Websuche findet und welche es am Ende verlinkt, je Domain. Eure eigene Domain steht oben. „Gefunden“ gibt es nur bei ChatGPT, weil bei Gemini die Suchtreffer nicht sichtbar sind.',
            'quellen',
          ],
          [
            'Search Console: echte Daten für Keywords, bei denen ihr auf Position 15 oder schlechter rankt und mindestens 30 Impressionen habt.',
            'gsc',
          ],
        ],
      },
    ],
    k = {
      step: 0,
      fw: 12,
      done: {},
      st: {},
      cp: 'total',
      qb: 'alle',
      pp: '',
      log: [
        [42, 'Überarbeitung', 'Ratgeber „Was ist IDP?“ mit Beispielen und FAQ überarbeitet', 0],
        [14, 'Neue Seite', 'Blogartikel zu DSGVO und ' + u + ' veröffentlicht', 0],
      ],
      ge: null,
      to: '',
      sd: !0,
      dv: 'keywords',
      fd: '',
      fo: 0,
    };
  window.__cvzJt = {
    NAME: 'Intelligente Dokumentenverarbeitung',
    TERM: u,
    IMPL: { hoch: 'Hoch', mittel: 'Mittel', niedrig: 'Niedrig' },
    FO_RUNS: 48,
    FO_QUERIES: 23,
    AIO: { exploration: [2, 1], evaluation: [2, 0], comparison: [0, 0], decision: null },
    ASSESS: m,
    OWNP: [
      ['/loesungen/dokumentenverarbeitung', 'aktiv', 'aktiv', 14, 'seit 6 Wochen'],
      ['/ratgeber/was-ist-idp', 'aktiv', 'aktiv', 9, 'seit 3 Monaten'],
      ['/ratgeber/belegerfassung-dsgvo', 'neu', 'neu', 3, 'seit 9 Tagen'],
      ['/preise', 'einmalig', 'einmalig', 1, 'einmal vor 12 Tagen'],
      ['/blog/ocr-oder-idp', 'nicht mehr', 'nicht mehr', 0, 'zuletzt vor 5 Wochen'],
    ],
    OWNPC: { aktiv: '#4ec68a', neu: '#A9C9C4', einmalig: '#B7CAC6', 'nicht mehr': '#de5b50' },
    PHPAGES: {
      exploration: [
        ['/ratgeber/was-ist-idp', 9],
        ['/loesungen/dokumentenverarbeitung', 6],
      ],
      evaluation: [['/ratgeber/belegerfassung-dsgvo', 3]],
      comparison: [],
      decision: [['/loesungen/dokumentenverarbeitung', 4]],
    },
    CPAGES: {
      total: [
        [
          n,
          [
            ['/idp-software-vergleich', 11],
            ['/produkt', 9],
          ],
        ],
        [
          t,
          [
            ['/vergleich/belegerfassung', 13],
            ['/vergleich/idp-kmu', 7],
          ],
        ],
        [i, [['/preise', 6]]],
      ],
      exploration: [
        [n, [['/was-ist-idp', 8]]],
        [t, [['/vergleich/belegerfassung', 3]]],
      ],
      evaluation: [
        [n, [['/produkt', 5]]],
        [t, [['/vergleich/idp-kmu', 4]]],
      ],
      comparison: [
        [
          t,
          [
            ['/vergleich/belegerfassung', 10],
            ['/vergleich/idp-kmu', 3],
          ],
        ],
        [n, [['/idp-software-vergleich', 11]]],
      ],
      decision: [
        [i, [['/preise', 6]]],
        [n, [['/produkt', 4]]],
      ],
    },
    BP: { own: [31, 12, 18], c1: [22, 10, 9], c2: [25, 14, 6], total: 128 },
    RS: {
      own: [e, 41, 19],
      list: [
        [r, 'Erklärseite', 17, 15],
        [a, 'Bewertungsportal', 9, 6],
        [t, 'Vergleichsartikel', 14, 8],
        [n, 'Produktseite', 12, 3],
        ['fachportal-beispiel.de', 'Fachartikel', 11, 0],
        ['forum-beispiel.de', 'Forum', 8, 0],
      ],
    },
    C1: n,
    C2: i,
    C3: t,
    CHN: [
      ['gpt', 'ChatGPT'],
      ['gem', 'Gemini'],
    ],
    DV: [
      ['keywords', 'Keywords'],
      ['fragen', 'Fragen'],
      ['prompts', 'Prompts'],
      ['fanout', 'Fan-out'],
      ['quellen', 'Quellen'],
      ['gsc', 'Search Console'],
    ],
    FO: c,
    FO_TOTAL: 31,
    FR: [
      [
        'exploration',
        'Wie funktioniert OCR bei Rechnungen?',
        'k. A.',
        'nicht geprüft',
        null,
        'Noch nicht geprüft',
        'Häufig gefragt (von Google)',
      ],
      [
        'evaluation',
        'Ist automatische Belegerfassung GoBD-konform?',
        'k. A.',
        'nicht geprüft',
        null,
        'Noch nicht geprüft',
        'Häufig gefragt (von Google)',
      ],
      [
        'decision',
        'Wie lange dauert die Einführung einer Belegerfassung?',
        'n. v.',
        'nicht geprüft',
        ['Idee ohne bestätigte Nachfrage', '#B7CAC6'],
        'Noch nicht geprüft',
        'Problemfrage (KI-Vorschlag)',
      ],
    ],
    GSC: [
      ['rechnungen automatisch auslesen', '/rechnungen-auslesen', '12', '1.240', '1,0 %', '17,4', 'Nein'],
      ['ocr rechnung software', '/ocr-rechnung', '6', '610', '1,0 %', '19,8', 'Nein'],
      ['belege digitalisieren mittelstand', '/belege-digitalisieren', '4', '380', '1,1 %', '16,2', 'Ja'],
    ],
    IMPC: { hoch: '#de5b50', mittel: '#c98e2a', niedrig: '#4a5568' },
    KN: b,
    KW: g,
    ME: e,
    NPR: 18,
    P1: r,
    P2: a,
    PCOL: { alle_phasen: '#4a5568', exploration: '#A99CE0', evaluation: '#5aacd2', comparison: '#4ec68a', decision: '#c98e2a' },
    PH: o,
    PLAN: f,
    PN: {
      alle_phasen: 'Alle Phasen',
      exploration: 'Erforschung',
      evaluation: 'Bewertung',
      comparison: 'Vergleich',
      decision: 'Entscheidung',
    },
    PR: h,
    ROLES: [
      {
        n: 'Leitung Finanzen und Buchhaltung',
        champ: 1,
        entry: 'exploration',
        mot: 'Belege schneller und ohne Tippfehler verbuchen und den Monatsabschluss früher schließen.',
        obj: 'Die Software fügt sich nicht in die bestehende Buchhaltungssoftware ein.',
      },
      {
        n: 'IT-Leitung',
        champ: 0,
        entry: 'evaluation',
        mot: 'Eine Lösung, die sich ohne großen Aufwand anbinden lässt und wenig Betrieb braucht.',
        obj: 'Unklare Schnittstellen und zusätzlicher Wartungsaufwand.',
      },
      {
        n: 'Datenschutzbeauftragte',
        champ: 0,
        entry: 'comparison',
        mot: 'Belege mit personenbezogenen Daten rechtskonform verarbeiten.',
        obj: 'Hosting-Standort und Auftragsverarbeitung sind nicht klar belegt.',
      },
    ],
    S: k,
    SC: {
      exploration: { gpt: [25, 12], gem: [31, 28] },
      evaluation: { gpt: [12, 23], gem: [19, 17] },
      comparison: { gpt: [0, 0], gem: [0, 0] },
      decision: { gpt: [6, 5], gem: [12, 9] },
    },
    SRC: l,
    STEPS: p,
    TABS: [
      ['situation', 'Übersicht'],
      ['journey', 'Journey'],
      ['wettbewerb', 'Wettbewerb'],
      ['massnahmen', 'Maßnahmen'],
      ['daten', 'Daten'],
    ],
    TL: {
      labels: [],
      exploration: [18, 19, 21, 22, 24, 24, 26, 27, 29, 31],
      evaluation: [9, 9, 10, 11, 11, 12, 12, 13, 14, 12],
      comparison: [0, 0, 0, 0, 0, 0, 0, 2, 2, 0],
      decision: [4, 4, 5, 5, 5, 6, 6, 6, 7, 6],
      marks: [3, 7],
    },
    TOPIC: s,
    cells: function (e) {
      var n = {};
      return (
        o.forEach(function (i) {
          var t = h[i[0]].filter(function (n) {
            return n[2] === e;
          });
          t.length &&
            (n[i[0]] = [
              t.filter(function (e) {
                return e[1] > 0;
              }).length,
              t.length,
            ]);
        }),
        n
      );
    },
    phIdx: d,
    phName: function (e) {
      return o[d(e)][1];
    },
  };
})();
