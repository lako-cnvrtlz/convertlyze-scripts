/**
 * dashboard-v12.js
 * -----------------
 * Member-Dashboard: Stat-Karten, Aktions-Buttons, Analysen-Liste, PDF-Download,
 * Team-Einladungen (Sichtbarkeit), "Zuletzt aktiv"-Uebersicht - komplett aus JS
 * generiert, kein Custom-Attribute-Bauplan mehr in Webflow noetig.
 *
 * Seite: /member/dashboard
 * Embedding: jsDelivr (<script src=".../dashboard-v12.js">)
 * Dependencies: window.$memberstackDom (Supabase wird hier nicht mehr benoetigt)
 *
 * ÄNDERUNGEN ggü. v12.2 (Fehlgeschlagene Analysen, 30.10.2026, "v12.3"):
 *   - Fehlgeschlagene Analysen (Status failed/error) sind in "Zuletzt aktiv" rot markiert
 *     (Warn-Icon, Label "Fehlgeschlagen", Hinweis zum Neustart), laufende gelb ("In Bearbeitung") und nicht klickbar,
 *     weil es noch keinen Report gibt.
 *   - In der Analysen-Liste steht bei fehlgeschlagenen Analysen ein roter Hinweis in der Meta-Zeile.
 *   - Polling: "failed" wird wie "error" behandelt (Zeile wird neu gebaut), "Zuletzt aktiv"
 *     aktualisiert sich bei jeder Statusaenderung mit (rerenderRecentActivity).
 *
 * ÄNDERUNGEN ggü. v12.1, Stufe 2 (Sicherheit, 23.10.2026, "v12.2"):
 *   - Keine direkten Supabase-Abfragen und keine RPCs mehr. Konto, Team-Abrechnung, Analysen-Liste,
 *     Tracker-Kontingent, "Zuletzt aktiv", Credit-Reset und Plan-Limits kommen von der Railway-API
 *     (/api/user/...). Der Server prueft das Memberstack-Token und liest mit dem Service-Key. Die RPCs
 *     vertrauten einer mitgeschickten Member- bzw. User-ID, die jeder von Hand setzen konnte.
 *   - Weniger Aufrufe: GET /api/user/dashboard-account liefert Konto, Plan-Limits und Tracker-Kontingent
 *     in einer Antwort, GET /api/user/recent-activity die beiden "Zuletzt aktiv"-Listen. Die Einzel-
 *     Routen bleiben als Rueckfall, falls eine Beigabe fehlt.
 *   - Realtime-Abo auf analyses entfaellt (lief mit dem oeffentlichen Key und ohne Header ins Leere).
 *     Das Polling bei laufenden Analysen bleibt.
 *   - PDF-Download schickt keinen Header x-memberstack-id mehr, nur noch das Token.
 *
 * ÄNDERUNGEN ggü. v12 (Sicherheit, 23.10.2026, "v12.1"):
 *   - PDF-Download und Team-Einladung (Cookie cvz_invite) schicken jetzt zusaetzlich das signierte
 *     Memberstack-Token (memberstack_token) an die Edge Functions generate-pdf-report und
 *     accept-team-invite. Die neuen Versionen der Funktionen pruefen es bei Memberstack und
 *     glauben der mitgeschickten Member-ID nicht mehr. Header x-memberstack-id und Feld
 *     memberstack_id bleiben fuer die Uebergangszeit, bis beide Funktionen live sind.
 *   - Beim PDF-Download wird das Token frisch geholt (getMemberCookie), nicht das beim Laden der
 *     Seite gespeicherte. Ein lange offener Tab hat sonst ein abgelaufenes Token.
 *
 * ÄNDERUNGEN ggü. v11 (Kontingent-Übersicht neu geordnet, UX):
 *   - GEÄNDERT: Statt 12 Stat-Karten (Verbrauch / Verbleibend / Pay-per-Use je Tool) gibt es jetzt
 *     eine schmale Plan-Kopfzeile (Plan, Monatskontingent, Erneuerungsdatum) und genau 4 Karten
 *     pro Tool: Analysen, Aufbau-Sessions, Content-Strategien, Tracker. Jede Karte zeigt EINE
 *     grosse Zahl ("verfuegbar", Plan-Kontingent + Pay-per-Use zusammen), darunter die
 *     Aufschluesselung, einen Balken fuer das Plan-Kontingent und einen Button.
 *   - NEU: Farblogik: Karten bleiben neutral, bei weniger als 20 % Plan-Rest ohne Pay-per-Use
 *     gelb, bei 0 rot.
 *   - NEU: Tracker-Karte liest Nutzung UND Limit aus der RPC get_tracker_quota (siehe
 *     tracker-quota-rpc.sql, VOR dem Deployment in Supabase anlegen). Dashboard und Tracker
 *     nutzen damit dieselbe Quelle. Ohne die RPC faellt das Dashboard auf get_tracker_topic_usage
 *     und das Limit der eigenen Zeile zurueck. Ueber dem Limit (z.B. nach Downgrade) erscheint
 *     eine rote Meldung statt "300 %".
 *   - Unveraendert: Tabs, Analysenliste, Realtime/Polling, Kontingent-Hinweis-Fenster, Team-Logik.
 *   - Die Button-Reihe unter den Karten zeigt nur noch Tools, deren Karte ausgeblendet ist
 *     (z.B. Plan ohne Aufbau-Kontingent), damit jeder Einstieg erreichbar bleibt.
 *
 * ÄNDERUNGEN ggü. v10 (Team-Daten, Erneuerungsdaten, Live-Aktualisierung):
 *   - GEÄNDERT: Die Owner-Zeile (Plan, Credits, Perioden, Topics) wird bei Team-Mitgliedern
 *     nicht mehr per direktem .from('users').select() geladen, sondern ueber die neue RPC
 *     get_team_billing_user (SECURITY DEFINER, siehe get_team_billing_user.sql, VOR dem
 *     Deployment in Supabase anlegen). WHY: Das Frontend arbeitet mit Anon-Key ohne auth.uid(),
 *     der direkte Select auf die Owner-Zeile kam per RLS still leer zurueck, und das Dashboard
 *     zeigte stattdessen die (veralteten) Plan-Daten der Member-Zeile an - ohne Fehlermeldung.
 *   - NEU: Schlaegt das Laden der Owner-Daten fehl (console.warn mit Fehler), zeigt das Dashboard
 *     fuer Team-Mitglieder eine Fehlermeldung statt stillschweigend falscher Zahlen aus der
 *     Member-Zeile.
 *   - GEÄNDERT: "Erneuert sich am ..." zeigt nie mehr ein Datum in der Vergangenheit. Die
 *     Datumslogik (rollToFuture) rechnet bei abgelaufenen Perioden auf den naechsten
 *     zukuenftigen Termin vor. Reihenfolge fuer Analysen: next_credit_reset_date, dann
 *     period_start_date + 1 Monat, erst ganz zuletzt license_expires_at (bei Jahresplaenen
 *     waere das sonst das Vertragsende statt des naechsten monatlichen Credit-Resets).
 *     Aufbau und Strategien: bei zahlenden Plaenen dasselbe Datum wie die Analysen
 *     (Abrechnungstag), bei anderen Plaenen period_start + 1 Monat, vorgerechnet.
 *     ACHTUNG: Das ist nur die ANZEIGE. Die Zaehler setzt die SQL-Funktion
 *     reset_user_credits_if_due zentral am Abrechnungstag zurueck (siehe billing-anchor-reset.sql).
 *   - NEU: Aufbau-Projekte zeigen ihren Typ (page_projects.page_type: Landingpage oder
 *     Pillar Page), im Aufbau-Tab und in "Zuletzt aktiv". Ohne page_type in den Daten wird
 *     nichts angezeigt. Die Node-API muss page_type mitliefern, die RPC get_recent_page_projects
 *     muss um die Spalte erweitert werden (siehe Chat).
 *   - NEU: Die Kontingent-Karten laden sich neu, sobald eine Analyse abgeschlossen ist oder
 *     fehlschlaegt (Polling) bzw. sich Analysen per Realtime aendern. Vorher aktualisierten
 *     sich nur die Zeilen der Liste, nicht die Zahlen darueber.
 *
 * ÄNDERUNGEN ggü. v9 (Tracker, Kontingent-Hinweis, neuer Analysen-Look):
 *   - NEU: Customer Journey Tracker im Dashboard: zwei Stat-Karten (Topics belegt / frei)
 *     und der Button "Tracker öffnen". Das Limit kommt aus users.ai_visibility_topics_limit
 *     (Zeile des Owners bzw. Käufers, bei Team-Mitgliedern also die des Owners). Die Zahl
 *     belegter Topics liefert die neue RPC get_tracker_topic_usage (siehe
 *     tracker-topic-usage-rpc.sql, VOR dem Deployment in Supabase anlegen). Ohne die RPC
 *     zeigen die Karten nur das Limit.
 *   - NEU: Hinweis-Fenster, wenn jemand auf "Neue Analyse", "Seite aufbauen",
 *     "Content-Strategie erstellen" oder einen der "Erste/Neue ..."-Links in den Tabs klickt
 *     und für dieses Tool weder Plan-Kontingent noch Pay-per-Use-Guthaben übrig hat.
 *     Beim Tracker greift die Sperre nur, wenn gar keine Topics vorhanden sind, sonst
 *     könnten Nutzer ihre bestehenden Topics nicht mehr ansehen. Die Berechnung ist reine
 *     UX, die Backends prüfen das Kontingent weiterhin selbst.
 *   - GEÄNDERT: Die Analysen-Liste nutzt jetzt denselben Karten-Look wie Strategien und
 *     Aufbau (cvz-p-row statt Tabellenzeilen). Die Spaltenüberschriften entfallen. Die
 *     Zeile ist bei abgeschlossenen Analysen klickbar (öffnet das Ergebnis).
 *   - NEU: Die Kontingent-Karten aktualisieren sich, wenn der Browser-Tab wieder sichtbar wird.
 *
 * NEU (06.10.2026): Free Trial fuer den Customer Journey Tracker im Free Plan (7 Tage).
 *   Die Tracker-Karten zeigen den Test an ("noch X Tage, bis TT.MM.JJJJ") und der Button
 *   "Tracker oeffnen" wird fuer Free-User nicht mehr gesperrt. Die Tage kommen aus
 *   users.ai_visibility_trial_started_at des Owners (siehe getTrackerTrial). Nach Ablauf
 *   bleibt der Button offen, damit das archivierte Test-Thema ansehbar bleibt.
 *
 * In Webflow wird NUR EIN leerer Container gebraucht:
 *   <div id="cvz-dashboard-app"></div>
 * Alle bisherigen Custom-Attribute-Elemente ([data-dashboard="..."], .table-list,
 * .analysis-row-header, Pagination-Wrapper, "Neue Analyse"/"Analyse kaufen"-Buttons)
 * koennen aus Webflow entfernt werden - dieses Script baut Karten, Buttons, Tabelle
 * und Pagination selbst und haengt sie in #cvz-dashboard-app ein.
 *
 * WEITERHIN IN WEBFLOW GEPFLEGT (unveraendert, dieses Script liest/befuellt nur):
 * - [data-user="name"], [data-user="email"], [data-user="avatar"]  (Kopfbereich)
 * - Team-Einladungs-Modal ist auf die Einstellungen-Seite umgezogen, wird hier
 *   nicht mehr referenziert.
 *
 * Features:
 * - Skeleton-Loading (Shimmer) fuer Stat-Karten + Analysen-Tabelle + "Zuletzt aktiv"
 * - Pagination (10 Analysen pro Seite)
 * - Realtime-Updates via Supabase Postgres Changes + Polling-Fallback (10s)
 * - PDF/Word Download via convertlyze-pdf-service
 * - PPU Pay-per-Use Checkout ("Analyse kaufen"-Button, direkt verdrahtet)
 * - "Neue Analyse" / "Neue Landingpage" Buttons
 * - Purchase Success Modal nach Kauf
 * - Aufbau-Sessions-Kontingent (Landingpage-Creation-Agent), Limit aus plans.page_agent_sessions_limit
 * - "Zuletzt aktiv": kombinierte Uebersicht aus Analysen, Aufbau-Projekten, KI-Agent-Chats
 *   und Content-Strategien. Jede Zeile mit Status zeigt rechts ein Status-Badge (gelb "In Bearbeitung",
 *   tuerkis fertig, rot Fehler), mit denselben Texten wie die Tabs. KI-Agent-Chats haben keinen Status.
 *
 * KRITISCH: PDF_SECRET liegt hier als Klartext.
 * Bei Rotation: dashboard-v8.js + Railway PDF Service ENV aktualisieren.
 *
 * OFFENE FRAGE (nicht automatisch geloest): chat_messages_used_current_period /
 * chat_messages_limit werden weiterhin geladen und berechnet, aber NICHT mehr in
 * einer eigenen Karte angezeigt - im Screenshot, an dem sich dieses Redesign
 * orientiert, gab es keine "Chat-Nachrichten"-Karte. Falls die doch irgendwo
 * gebraucht wird, bitte Bescheid geben.
 *
 * WHY PDF_ACCESS_SOURCES dupliziert: Dieselbe Liste liegt zusaetzlich in
 * report.js (PDF_ACCESS_SOURCES) und in der generate-pdf-report Edge
 * Function (dort der eigentliche Sicherheits-Check). Bei Aenderung (neuer
 * Plan-Name o.ae.) IMMER alle drei Stellen synchron halten.
 *
 * WHY get_recent_page_projects als eigene RPC statt der Page-Agent-API (wie
 * in page-projects-embed.html): Fuer die "Zuletzt aktiv"-Vorschau reichen 5
 * Datensaetze mit 3 Feldern - ein zusaetzlicher API-Roundtrip waere hier
 * unnoetig. WICHTIG: Falls die Page-Agent-API zusaetzliche Business-Logik
 * anwendet (z.B. Status-Berechnung, Soft-Deletes), die die rohe Tabelle nicht
 * abbildet, kann diese Vorschau von der vollen Liste in page-projects-embed.html
 * abweichen. Falls das auffaellt: RPC entsprechend erweitern oder auf die
 * gleiche API umstellen.
 *
 * VORAUSSETZUNG: Die SQL-Funktionen get_recent_page_projects und
 * get_recent_agent_sessions muessen in Supabase existieren, bevor dieses
 * Script live geht (siehe recent-activity-rpcs.sql). Ohne sie liefert
 * "Zuletzt aktiv" wieder nur Analysen, mit einem console.warn pro fehlgeschlagenem
 * RPC-Call ("function ... does not exist").
 */

// -- Sofort verstecken wenn Plan im sessionStorage --------------------------
(function () {
  if (sessionStorage.getItem('selected_plan')) {
    document.documentElement.style.visibility = 'hidden';
  }
})();

// ==================== DASHBOARD LOGIK ====================
(function () {
  'use strict';

  // -- Config -----------------------------------------------------------------

  var CONFIG = {
    // WHY: PDF_SERVICE_URL und PDF_SECRET wurden aus dem Frontend entfernt.
    // generate-pdf-report Edge Function fuegt das Secret serverseitig hinzu.
    generateReportUrl: 'https://zpkifipmyeunorhtepzq.supabase.co/functions/v1/generate-pdf-report',
    SUPABASE_URL:      'https://zpkifipmyeunorhtepzq.supabase.co',
    SUPABASE_ANON:     'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa2lmaXBteWV1bm9yaHRlcHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwMTU5NzUsImV4cCI6MjA3NTU5MTk3NX0.srygp8EElOknEnIBeUxdgHGLw0VzH-etxLhcD0CIPcU',
    PAGE_SIZE:         10,
    POLL_INTERVAL_MS:  10000,
    RECENT_ACTIVITY_LIMIT: 5,
    PDF_ACCESS_SOURCES: ['starter', 'pro', 'enterprise', 'pay-per-use', 'beta', 'agency'],
    PAID_PLANS:        ['Starter', 'Pro', 'Enterprise'],
    NEW_ANALYSIS_URL:  '/analyse/formular',
    // TODO: echten Pfad eintragen, sobald die Chat-Seite unter convertlyze.com liegt.
    // WHY doppelt gepflegt: page-projects-embed.html hat dieselbe Konstante,
    // laueft aber als eigenstaendiges, unabhaengiges Script - beide manuell synchron halten.
    NEW_LANDINGPAGE_URL: '/member/aufbau?new=1',
    // NEU (v10): Tracker-Einstieg und Preisseiten-Anker fuer den Kontingent-Hinweis.
    // Die Anker (#pay-per-use, #tracker) muessen als ID auf der Preisseite existieren.
    TRACKER_URL:         '/member/customer-journey-tracker',
    PPU_PRICING_URL:     '/preise#pay-per-use',
    TRACKER_PRICING_URL: '/preise#tracker',
    // NEU (06.10.2026): Laenge des Free Trials im Free Plan. MUSS mit TRIAL_DAYS in
    // run_topic.py (Visibility-Tracker-Backend) uebereinstimmen, sonst zeigt das Dashboard
    // andere Tage an, als das Backend tatsaechlich gewaehrt.
    TRACKER_TRIAL_DAYS:  7,
    // WHY dreifach gepflegt: pageAgentApiBase steht identisch auch in
    // page-projects-embed.html (CONFIG.pageAgentApiBase) und als
    // DEFAULT_CONFIG.apiBaseUrl / window.CVZ_CONTENT_STRATEGY_CONFIG.apiBaseUrl
    // in contentStrategyAgent.app.js - alle drei Stellen bei einem Domain-Wechsel
    // (z.B. Railway -> eigene Domain) manuell synchron halten.
    pageAgentApiBase: 'https://convertlyze-agent-api-production.up.railway.app',
    // TODO: echten Pfad eintragen, sobald die Content-Strategie-Seite unter
    // convertlyze.com liegt (dieselbe Seite, auf der contentStrategyAgent.app.js
    // eingebettet ist - das Script dort liest bereits ?session_id= aus der URL,
    // siehe loadExistingSession() in contentStrategyAgent.app.js).
    CONTENT_STRATEGY_PAGE_URL: '/member/content-strategie',
    PAY_PER_USE_PRICE_ID: 'prc_pay-per-use-14750y0n',
    // Fuer den sessionStorage-Checkout-Flow: User waehlt Plan auf der Preise-Seite
    // vor Login, landet nach Login/Registrierung hier, Checkout wird dann sofort ausgeloest.
    CHECKOUT_PRICE_IDS: {
      starter:    { monthly: 'prc_starter-monthly-udf40q28',   annual: 'prc_starter-yearly-uu680b3d'   },
      pro:        { monthly: 'prc_pro-monthly-9q502rg',        annual: 'prc_pro-yearly-l4c0gnw'        },
      enterprise: { monthly: 'prc_enterprise-monthly-ftd0gbp', annual: 'prc_enterprise-yearly-zv6022j' },
    },
  };

  // -- State ------------------------------------------------------------------

  var state = {
    analysesData:    [],
    currentPage:     1,
    totalPages:      1,
    supabaseUserId:  null,
    memberstackId:   null,
    licenseType:     null,
    hasPdfAccess:    false,
    container:       null, // #cvz-a-body - Elternelement der Analyse-Zeilen
    realtimeChannel: null,
    pollingTimer:    null,
    // -- NEU: Tabs (Analysen/Strategien/Aufbau) --------------------------------
    // WHY memberToken separat von memberstackId: memberstackId ist nur der rohe
    // Identifier fuer Supabase-Filter/RLS-Header. Die Node/Railway-API
    // (Content-Strategie + Page-Agent) verifiziert dagegen ein echtes,
    // signiertes JWT (getMemberCookie()) - siehe SICHERHEITS-FIX-Kommentar in
    // page-projects-embed.html. Wird nur geholt, wenn mindestens ein Tab
    // Zugriff auf diese API braucht.
    memberToken:        null,
    hasStrategyAccess:  false,
    hasAufbauAccess:    false,
    // Es gibt schon Strategien bzw. Aufbau-Sessions: Tab, Eintraege und Karte bleiben sichtbar,
    // auch wenn Plan-Kontingent und Pay-per-Use-Guthaben aufgebraucht sind.
    hasStrategyHistory: false,
    hasAufbauHistory:   false,
    activeTab:          'analysen',
    strategySessions:   [],
    strategyLoadFailed: false,
    strategyPage:       1,
    strategyTotalPages: 1,
    strategyLoaded:     false, // eager geladen (siehe loadRecentActivity), Tab selbst laedt nicht nochmal nach
    aufbauProjects:     [],
    aufbauPage:         1,
    aufbauTotalPages:   1,
    aufbauLoaded:       false, // lazy - erst beim ersten Oeffnen des Tabs geladen
    // -- NEU (v10): Kontingent-Stand fuer den Hinweis beim Klick und das Neu-Laden
    credits:              null, // { analyse, aufbau, strategie, topicsLimit }, gesetzt in renderStatCards
    creditCtx:            null, // { isMember, isFree, isPaid, renewal, planLimit }
    sessionsLimit:        0,
    contentStrategyLimit: 0,
    limitsLoaded:         false,
  };

  // -- Utilities --------------------------------------------------------------

  function sleep(ms) {
    return new Promise(function (r) { setTimeout(r, ms); });
  }

  // WHY escapeHtml: User-Daten (URLs, Keywords) nie direkt als innerHTML setzen.
  // XSS-Schutz - alle User-Inhalte werden durch diese Funktion gefiltert.
  function escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function truncate(str, max) {
    if (!str) return '-';
    return str.length > max ? str.substring(0, max - 3) + '...' : str;
  }

  function setText(id, value) {
    var el = document.getElementById(id);
    if (el) { el.classList.remove('cvz-d-skel'); el.textContent = (value != null) ? value : ''; }
  }

  function showEl(el, show, displayValue) {
    if (el) el.style.display = show ? (displayValue || '') : 'none';
  }

  function getParam(key) {
    return new URLSearchParams(window.location.search).get(key);
  }

  // WHY eigene relative Zeitfunktion (kein Datepicker/Library): Der Bedarf ist
  // simpel genug (Minuten/Stunden/Tage), eine kleine Library nur dafuer waere
  // unnoetig Overhead fuer ein Webflow-Embed-Script.
  function formatRelativeTime(dateStr) {
    if (!dateStr) return '-';
    var diffMs = Date.now() - new Date(dateStr).getTime();
    var diffMin = Math.floor(diffMs / 60000);
    if (diffMin < 1) return 'gerade eben';
    if (diffMin < 60) return 'vor ' + diffMin + ' Min.';
    var diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return 'vor ' + diffH + ' Std.';
    var diffD = Math.floor(diffH / 24);
    if (diffD === 1) return 'gestern';
    if (diffD < 7) return 'vor ' + diffD + ' Tagen';
    return new Date(dateStr).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  // NEU (v11): Monats-Arithmetik fuer die "Erneuert sich am"-Anzeige.
  // addMonths rechnet immer vom urspruenglichen Anker aus (nicht Monat fuer Monat weiter),
  // damit ein Anker am 31. nicht dauerhaft auf den 28. rutscht. Faellt der Zieltag in einen
  // kuerzeren Monat, wird auf dessen letzten Tag gekappt.
  function addMonths(date, n) {
    var r   = new Date(date.getTime());
    var day = r.getDate();
    r.setMonth(r.getMonth() + n);
    if (r.getDate() !== day) r.setDate(0);
    return r;
  }

  // Liefert den ersten Termin base + k Monate (ab firstOffset), der in der Zukunft liegt.
  // firstOffset 0: base ist selbst ein faelliger Termin (next_credit_reset_date).
  // firstOffset 1: base ist ein Periodenstart, der naechste Termin liegt einen Monat spaeter.
  // Rein fuer die Anzeige - die Zaehler setzt das Backend zurueck, nicht dieses Script.
  function rollToFuture(base, firstOffset) {
    if (!base || isNaN(base.getTime())) return null;
    var k = firstOffset;
    var d = addMonths(base, k);
    var guard = 0;
    while (d.getTime() <= Date.now() && guard < 240) {
      k++;
      d = addMonths(base, k);
      guard++;
    }
    return d;
  }

  function formatDateDe(d) {
    return d ? d.toLocaleDateString('de-DE') : null;
  }

  // -- Cookie helpers -----------------------------------------------------------

  function getCookie(name) {
    var match = document.cookie.match(new RegExp('(^| )' + name + '=([^;]+)'));
    return match ? decodeURIComponent(match[2]) : null;
  }

  function deleteCookie(name) {
    document.cookie = name + '=;expires=Thu, 01 Jan 1970 00:00:00 GMT;path=/;SameSite=Lax';
  }

  // -- Deps -----------------------------------------------------------------

  async function waitForDependencies() {
    for (var i = 0; i < 100; i++) {
      if (
        window.$memberstackDom &&
        typeof window.$memberstackDom.getCurrentMember === 'function' &&
        typeof window.$memberstackDom.getMemberCookie === 'function'
      ) return true;
      await sleep(100);
    }
    console.warn('[CVZ] Timeout: Memberstack nicht geladen.');
    return false;
  }

  // -- Data layer -------------------------------------------------------------

  // WHY _billingUser: Bei Team-Members laeuft Billing ueber den Owner.
  // Plan-Felder muessen vom Owner geholt werden, nicht vom Member selbst.
  function checkPdfAccess(user) {
    var bu     = user._billingUser || user;
    var type   = bu.license_type   || '';
    var status = bu.license_status || '';
    if (CONFIG.PAID_PLANS.concat(['Agency']).indexOf(type) === -1) return false;
    if (status === 'active') return true;
    // WHY canceling-Check: Gekuendigte User behalten PDF-Zugang bis license_expires_at.
    if (status === 'canceling' && bu.license_expires_at && new Date(bu.license_expires_at) > new Date()) return true;
    return false;
  }

  function canAccessPdf(analysis) {
    var source = (analysis.analysis_source || '').toLowerCase();
    return CONFIG.PDF_ACCESS_SOURCES.indexOf(source) !== -1 || state.hasPdfAccess;
  }

  function getInitials(name) {
    if (!name || typeof name !== 'string') return '';
    var parts = name.trim().split(/\s+/);
    if (!parts.length) return '';
    if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
    return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
  }

  // -- API-Zugriff (Railway) ---------------------------------------------------
  // Alle Daten kommen ueber die Railway-API. Das Memberstack-Token wird bei jedem Aufruf frisch
  // geholt (ein lange offener Tab hat sonst ein abgelaufenes). Der Server leitet die Identitaet nur
  // daraus ab. Rueckgabe: { ok, status, data }. Wirft nie.
  async function getFreshMemberToken() {
    try {
      var c = await window.$memberstackDom.getMemberCookie();
      if (typeof c === 'string') return c;
      return (c && c.data) || state.memberToken || null;
    } catch (e) {
      return state.memberToken || null;
    }
  }

  async function apiCall(path, method) {
    var token = await getFreshMemberToken();
    if (!token) return { ok: false, status: 401, data: null };
    try {
      var res = await fetch(CONFIG.pageAgentApiBase + path, {
        method:  method || 'GET',
        headers: { 'Authorization': 'Bearer ' + token },
      });
      var data = null;
      try { data = await res.json(); } catch (e) {}
      return { ok: res.ok, status: res.status, data: data };
    } catch (e) {
      console.warn('[CVZ] API-Aufruf fehlgeschlagen:', path, e);
      return { ok: false, status: 0, data: null };
    }
  }

  // Beigaben aus der letzten Konto-Antwort (siehe fetchUser). Das Kontingent gilt nur kurz, danach
  // wird es neu geladen (die Karten sollen nach einer Aenderung frische Zahlen zeigen).
  var trackerPrefetch = { quota: null, at: 0 };
  var TRACKER_PREFETCH_MS = 15000;

  function mapTrackerQuota(d) {
    if (!d || d.used == null) return null;
    return {
      used:      Math.max(0, Math.round(Number(d.used))),
      limit:     d.limit != null ? Math.max(0, Math.round(Number(d.limit))) : null,
      included:  d.plan_included != null ? Math.round(Number(d.plan_included)) : null,
      purchased: d.purchased != null ? Math.round(Number(d.purchased)) : null,
    };
  }

  // "Zuletzt aktiv": beide Listen kommen aus einem Aufruf. Die zwei Hilfsfunktionen darunter teilen
  // sich das Ergebnis (kurz gemerkt, damit der zweite Aufruf nicht noch einmal fragt).
  var recentActivityMemo = { key: null, at: 0, promise: null };
  function fetchRecentActivity(limit) {
    var key = String(limit);
    if (recentActivityMemo.promise && recentActivityMemo.key === key && Date.now() - recentActivityMemo.at < 5000) {
      return recentActivityMemo.promise;
    }
    var promise = apiCall('/api/user/recent-activity?limit=' + encodeURIComponent(limit));
    recentActivityMemo = { key: key, at: Date.now(), promise: promise };
    return promise;
  }

  var planLimitsCache = {};
  async function fetchPlanLimits(planName) {
    if (!planName) return null;
    if (planLimitsCache[planName]) return planLimitsCache[planName];
    var r = await apiCall('/api/user/plan-limits?name=' + encodeURIComponent(planName));
    if (!r.ok || !r.data) { console.warn('[CVZ] fetchPlanLimits:', r.status); return null; }
    planLimitsCache[planName] = r.data;
    return r.data;
  }

  // Konto-Zeile plus (bei Team-Mitgliedern) _billingUser mit den Plan-Daten des Owners.
  // memberstackId wird nicht mehr gebraucht, die Identitaet kommt serverseitig aus dem Token.
  async function fetchUser(memberstackId, maxAttempts) {
    maxAttempts = maxAttempts || 1;
    for (var attempt = 1; attempt <= maxAttempts; attempt++) {
      var r = await apiCall('/api/user/dashboard-account');
      if (r.ok && r.data && r.data.user) {
        // Beigaben merken, damit Plan-Limits und Tracker-Kontingent keinen eigenen Aufruf brauchen
        var pl = r.data.plan_limits;
        if (pl && pl.name) planLimitsCache[pl.name] = pl;
        trackerPrefetch = { quota: r.data.tracker_quota || null, at: Date.now() };
        return r.data.user;
      }
      console.warn('[CVZ] fetchUser attempt ' + attempt + ': Status ' + r.status);
      if (r.status === 401) return null;
      if (attempt < maxAttempts) await sleep(300);
    }
    return null;
  }

  // Monatliches Aufbau-Session-Kontingent des Plans laden.
  // Das Limit liegt bewusst NICHT denormalisiert auf users (wie credits_limit),
  // sondern wird live aus plans.page_agent_sessions_limit gelesen.
  // WHY limit(1) statt maybeSingle/single: plans enthaelt aktuell doppelte Zeilen
  // pro Plan-Name (z.B. zwei "Enterprise"-Zeilen) - maybeSingle() wirft dabei einen
  // Fehler ("multiple rows returned") und das Kontingent faellt still auf 0 zurueck.
  // limit(1) nimmt einfach die erste Treffer-Zeile, bricht also nicht.
  // WICHTIG: Das behebt nur das Symptom hier - die Duplikate in plans sollten in
  // Supabase direkt bereinigt werden, sonst kann das an anderer Stelle wieder zuschlagen.
  async function fetchPlanSessionsLimit(planName) {
    var l = await fetchPlanLimits(planName);
    return l ? Math.round(Number(l.page_agent_sessions_limit || 0)) : 0;
  }
  // Analog zu fetchPlanSessionsLimit, nur fuer das Content-Strategie-Kontingent
  // (plans.content_strategy_sessions_limit, siehe migrations/content_strategy_plan_limit.sql).
  // Gleicher limit(1)-Workaround wegen doppelter plans-Zeilen pro Plan-Name.
  async function fetchPlanContentStrategyLimit(planName) {
    var l = await fetchPlanLimits(planName);
    return l ? Math.round(Number(l.content_strategy_sessions_limit || 0)) : 0;
  }
  async function fetchAnalysesForMember(memberstackId) {
    if (!memberstackId) return [];
    var r = await apiCall('/api/user/analyses');
    if (!r.ok) {
      console.error('[CVZ] Analysen laden fehlgeschlagen:', r.status);
      return [];
    }
    return (r.data && r.data.analyses) || [];
  }

  // NEU (v10): Anzahl belegter (aktiver) Tracker-Topics des Teams. Laeuft wie die anderen
  // RLS-geschuetzten Abfragen ueber eine SECURITY DEFINER RPC (siehe
  // tracker-topic-usage-rpc.sql), weil auth.uid() im Frontend null ist. Gibt null zurueck,
  // wenn die RPC fehlt oder fehlschlaegt: dann zeigen die Karten nur das Limit.
  async function fetchTrackerUsage(userId) {
    var q = await fetchTrackerQuota(userId);
    return q ? q.used : null;
  }

  // NEU (v12): Nutzung UND Limit des Trackers aus einer Quelle (RPC get_tracker_quota, siehe
  // tracker-quota-rpc.sql). Dieselbe Logik wie im Tracker selbst (team-weit, Limit der Owner-Zeile),
  // damit Dashboard und Tracker nie wieder unterschiedliche Zahlen zeigen. Fehlt die RPC, faellt die
  // Funktion auf get_tracker_topic_usage zurueck (dann ohne eigenes Limit: es gilt das der Zeile bu).
  async function fetchTrackerQuota(userId) {
    if (!userId) return null;
    if (trackerPrefetch.quota && Date.now() - trackerPrefetch.at < TRACKER_PREFETCH_MS) {
      var pre = mapTrackerQuota(trackerPrefetch.quota);
      if (pre) return pre;
    }
    var r = await apiCall('/api/user/tracker-quota');
    if (!r.ok) {
      console.warn('[CVZ] fetchTrackerQuota:', r.status);
      return null;
    }
    return mapTrackerQuota(r.data);
  }

  // NEU (06.10.2026): Free Trial fuer den Tracker (Free Plan). Spiegel von get_trial_state()
  // in run_topic.py, die Laenge steht in CONFIG.TRACKER_TRIAL_DAYS. bu = Owner-/Kaeufer-Zeile.
  // Rueckgabe: { state: 'none' | 'available' | 'running' | 'expired', daysLeft, endsAt }
  function getTrackerTrial(bu) {
    var none = { state: 'none', daysLeft: 0, endsAt: null };
    if (!bu) return none;
    var isFree = String(bu.license_type || '').toLowerCase() === 'free' && bu.license_status === 'active';
    if (!isFree) return none;
    if (!bu.ai_visibility_trial_started_at) {
      return { state: 'available', daysLeft: CONFIG.TRACKER_TRIAL_DAYS, endsAt: null };
    }
    var endsAt = new Date(new Date(bu.ai_visibility_trial_started_at).getTime() + CONFIG.TRACKER_TRIAL_DAYS * 86400000);
    var msLeft = endsAt.getTime() - Date.now();
    if (isNaN(msLeft) || msLeft <= 0) return { state: 'expired', daysLeft: 0, endsAt: endsAt };
    return { state: 'running', daysLeft: Math.ceil(msLeft / 86400000), endsAt: endsAt };
  }

  // Ob die Tracker-Nutzung (belegte Topics) abgefragt werden soll: es gibt Topics im Plan
  // oder gekauft, oder ein Free Trial steht zur Verfuegung bzw. laeuft.
  function trackerNeedsUsage(bu) {
    if (!bu) return false;
    if (Math.round(Number(bu.ai_visibility_topics_limit || 0)) > 0) return true;
    var t = getTrackerTrial(bu).state;
    return t === 'available' || t === 'running';
  }

  // Letzte Aufbau-Projekte fuer "Zuletzt aktiv". Laeuft ueber eine SECURITY
  // DEFINER RPC (nicht .from('page_projects').select(...)), weil das Frontend
  // per Memberstack + Anon-Key arbeitet, nicht per echtem Supabase Auth -
  // auth.uid() ist bei jedem Request null, ein direkter Select wuerde daher
  // durch RLS still leer zurueckkommen (200 OK, 0 Zeilen, kein Fehler). Siehe
  // recent-activity-rpcs.sql fuer die Funktionsdefinition.
  async function fetchRecentPageProjects(userId, limit) {
    if (!userId) return [];
    var r = await fetchRecentActivity(limit);
    if (!r.ok) { console.warn('[CVZ] fetchRecentPageProjects:', r.status); return []; }
    return (r.data && r.data.projects) || [];
  }

  // Letzte KI-Agent-Sessions fuer "Zuletzt aktiv" - gleiches RLS-Problem wie
  // bei fetchRecentPageProjects, gleiche Loesung ueber eine RPC. Die RPC
  // joint analyses direkt in SQL und liefert landing_page_url/keyword als
  // flache Felder zurueck (kein PostgREST-Embed hier, weil RPC-Rueckgaben
  // keine Foreign-Table-Embeds unterstuetzen). Nur Sessions mit
  // total_messages > 0, damit gestartete-aber-nie-genutzte Sessions die
  // Liste nicht mit leeren Eintraegen fuellen (Filter sitzt in der RPC).
  async function fetchRecentAgentSessions(userId, limit) {
    if (!userId) return [];
    var r = await fetchRecentActivity(limit);
    if (!r.ok) { console.warn('[CVZ] fetchRecentAgentSessions:', r.status); return []; }
    return (r.data && r.data.sessions) || [];
  }
  // -- Content-Strategie-Sessions & Aufbau-Projekte (Node/Railway-API) ---------
  // Beide Calls laufen NICHT ueber Supabase, sondern direkt gegen die
  // convertlyze-agent-api (dieselbe API wie contentStrategyAgent.app.js und
  // das bisherige page-projects-embed.html) - Auth per echtem Memberstack-JWT
  // (state.memberToken), nicht per Supabase-Anon-Key.
  // Volle Liste (bis zu 200, server-seitig gedeckelt), team-weit sichtbar
  // (Backend nutzt getTeamUserIds - siehe GET /api/content-strategy/sessions).
  // Wird sowohl fuer den Strategien-Tab als auch fuer "Zuletzt aktiv"
  // wiederverwendet (ein Fetch, kein Extra-Roundtrip fuer die Vorschau).
  async function fetchContentStrategySessions(memberToken) {
    try {
      var res = await fetch(CONFIG.pageAgentApiBase + '/api/content-strategy/sessions', {
        method:  'GET',
        headers: { 'Authorization': 'Bearer ' + memberToken },
      });
      if (!res.ok) { console.warn('[CVZ] fetchContentStrategySessions:', res.status); return null; }
      var data = await res.json();
      return data.sessions || [];
    } catch (e) {
      console.error('[CVZ] fetchContentStrategySessions Fehler:', e);
      return null;
    }
  }
  // 1:1 aus page-projects-embed.html uebernommen (dort SICHERHEITS-FIX:
  // echtes JWT statt roher Member-ID). NUR fuer den eingeloggten User selbst
  // (user_id-Query-Param), analog zur bisherigen Einschraenkung dort - die
  // Node-API kennt aktuell keine Team-weite Sicht auf Aufbau-Projekte.
  async function fetchPageProjects(memberToken, userId) {
    try {
      var res = await fetch(
        CONFIG.pageAgentApiBase + '/api/page-agent/projects?user_id=' + encodeURIComponent(userId),
        { method: 'GET', headers: { 'Authorization': 'Bearer ' + memberToken } }
      );
      if (!res.ok) { console.warn('[CVZ] fetchPageProjects:', res.status); return null; }
      var data = await res.json();
      return data.projects || [];
    } catch (e) {
      console.error('[CVZ] fetchPageProjects Fehler:', e);
      return null;
    }
  }
  async function triggerCreditResetIfPaid(user) {
    try {
      var bu = user._billingUser || user;
      if (CONFIG.PAID_PLANS.indexOf(bu.license_type) === -1) return false;
      var r = await apiCall('/api/user/credits/reset-if-due', 'POST');
      if (!r.ok) { console.warn('[CVZ] reset-if-due:', r.status); return false; }
      return !!(r.data && r.data.did_reset);
    } catch (e) {
      console.warn('[CVZ] reset-if-due exception:', e);
      return false;
    }
  }

  // -- Purchase Success Modal -------------------------------------------------

  function showPurchaseSuccessModal(licenseType) {
    var planName = licenseType || 'deinen neuen Plan';

    var overlay = document.createElement('div');
    overlay.id = 'cvz-purchase-modal';
    overlay.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(4px)';

    var box = document.createElement('div');
    box.style.cssText = 'background:#161b22;border:1px solid #30363d;border-radius:0;padding:40px;max-width:480px;width:90%;text-align:center;font-family:Geist,sans-serif;position:relative';

    var xBtn = document.createElement('button');
    xBtn.textContent = '✕';
    xBtn.style.cssText = 'position:absolute;top:12px;right:16px;background:none;border:none;color:#8b98a5;font-size:16px;cursor:pointer;line-height:1;padding:0';
    xBtn.onclick = function () { overlay.remove(); };

    var emoji = document.createElement('div');
    emoji.textContent = '🎉';
    emoji.style.cssText = 'font-size:48px;margin-bottom:16px';

    var h = document.createElement('h2');
    h.textContent = 'Willkommen an Bord!';
    h.style.cssText = 'margin:0 0 12px;font-size:22px;color:#4fd1c5;font-weight:700';

    var p1 = document.createElement('p');
    p1.style.cssText = 'margin:0 0 8px;color:#8b98a5;font-size:15px';
    var strong = document.createElement('strong');
    strong.textContent = planName + '-Plan';
    strong.style.color = '#e6edf3';
    p1.appendChild(document.createTextNode('Du hast erfolgreich den '));
    p1.appendChild(strong);
    p1.appendChild(document.createTextNode(' gebucht.'));

    var p2 = document.createElement('p');
    p2.textContent = 'Dein Konto ist jetzt aktiv – analysiere deine erste Landingpage.';
    p2.style.cssText = 'margin:0 0 28px;color:#8b98a5;font-size:14px';

    var ctaBtn = document.createElement('button');
    ctaBtn.textContent = 'Erste Analyse starten';
    ctaBtn.style.cssText = 'background:#4fd1c5;color:#0d1117;border:none;border-radius:0;padding:12px 28px;font-size:15px;font-weight:600;cursor:pointer;width:100%';
    ctaBtn.onclick = function () {
      overlay.remove();
      window.location.href = CONFIG.NEW_ANALYSIS_URL;
    };

    box.append(xBtn, emoji, h, p1, p2, ctaBtn);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) overlay.remove(); });
    document.body.appendChild(overlay);
  }

  // -- UI: Style injection ------------------------------------------------------

  var STYLE_ID = 'cvz-dash-style';

  function injectDashboardStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent =
      '@keyframes cvz-shimmer{0%{background-position:-400px 0}100%{background-position:400px 0}}' +
      '@keyframes cvz-spin{0%{transform-origin:50% 50%;transform:rotate(0deg)}100%{transform-origin:50% 50%;transform:rotate(360deg)}}' +
      '@keyframes cvz-pulse{0%,100%{opacity:1}50%{opacity:0.55}}' +
      '#cvz-dashboard-app{' +
        '--cvz-bg:#0d1117;--cvz-card:#161b22;--cvz-border:#30363d;--cvz-row-border:#21262d;' +
        '--cvz-teal:#4fd1c5;--cvz-teal-dim:rgba(79,209,197,0.12);--cvz-muted:#8b98a5;--cvz-text:#e6edf3;' +
        'font-family:Geist,ui-sans-serif,-apple-system,BlinkMacSystemFont,sans-serif;width:100%;box-sizing:border-box;' +
      '}' +
      '#cvz-dashboard-app *{box-sizing:border-box;}' +
      '.cvz-d-skel{border-radius:0;color:transparent!important;background:linear-gradient(90deg,#1a2133 25%,#252d3d 50%,#1a2133 75%);' +
        'background-size:400px 100%;animation:cvz-shimmer 1.4s infinite;display:inline-block;min-width:70px;}' +
      '.cvz-d-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:20px;margin-bottom:28px;}' +
      '.cvz-d-card{background:var(--cvz-card);border:1px solid var(--cvz-border);border-radius:0;padding:28px 24px;' +
        'display:flex;flex-direction:column;align-items:center;text-align:center;gap:8px;}' +
      '.cvz-d-icon{width:44px;height:44px;border-radius:0;background:var(--cvz-teal-dim);display:flex;align-items:center;justify-content:center;margin-bottom:4px;}' +
      '.cvz-d-label{font-size:13px;color:var(--cvz-muted);font-weight:500;}' +
      '.cvz-d-value{font-size:26px;font-weight:700;color:var(--cvz-text);line-height:1.2;}' +
      '.cvz-d-sub{font-size:13px;color:var(--cvz-muted);}' +
      '.cvz-d-bar-track{width:100%;height:6px;border-radius:0;background:var(--cvz-border);margin-top:6px;overflow:hidden;}' +
      '.cvz-d-bar-fill{height:100%;background:var(--cvz-teal);border-radius:0;width:0%;transition:width .3s ease;}' +
      '.cvz-d-actions{display:flex;flex-wrap:wrap;justify-content:center;gap:16px;margin-bottom:36px;}' +
      '.cvz-d-btn{font-family:inherit;font-size:15px;font-weight:600;padding:14px 28px;border-radius:0;cursor:pointer;' +
        'text-decoration:none;display:inline-flex;align-items:center;justify-content:center;text-align:center;border:1px solid transparent;}' +
      '.cvz-d-btn-primary{background:var(--cvz-teal);color:var(--cvz-bg);}' +
      '.cvz-d-btn-outline{background:transparent;color:var(--cvz-teal);border-color:var(--cvz-teal);' +
        'font-size:13px;}' +
      '.cvz-d-card-btn{margin-top:14px;padding:10px 22px;font-size:14px;}' +
      '.cvz-d-title{font-size:22px;font-weight:700;color:var(--cvz-text);margin:0 0 16px;}' +
      '.cvz-a-body-empty{padding:60px 20px;text-align:center;color:var(--cvz-muted);}' +
      '.cvz-a-body-error{padding:60px 20px;text-align:center;color:#f87171;}' +
      '.cvz-a-body-error .cvz-a-error-sub{font-size:14px;color:var(--cvz-muted);margin-top:8px;}' +
      '.cvz-a-loading{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:60px 20px;}' +
      '.cvz-a-loading p{margin-top:20px;color:var(--cvz-muted);font-size:14px;}' +
      '.cvz-a-icon-btn{width:36px;height:36px;border-radius:0;background:#21262d;border:none;display:flex;' +
        'align-items:center;justify-content:center;cursor:pointer;color:#e8edf5;text-decoration:none;}' +
      '.cvz-a-icon-btn.cvz-a-disabled{opacity:.35;cursor:not-allowed;}' +
      '.cvz-a-icon-btn.cvz-a-loading-btn svg{animation:cvz-spin 1s linear infinite;}' +
      '.cvz-a-pagination{display:none;align-items:center;justify-content:center;gap:12px;margin-top:20px;}' +
      '.cvz-a-pagebtn{background:var(--cvz-card);border:1px solid var(--cvz-border);color:var(--cvz-muted);' +
        'font-family:inherit;font-size:.85rem;font-weight:600;padding:8px 18px;border-radius:0;cursor:pointer;}' +
      '.cvz-a-pagebtn:disabled{opacity:.4;cursor:not-allowed;}' +
      '.cvz-a-pagebtn.cvz-a-pagebtn-accent:not(:disabled){color:var(--cvz-teal);border-color:var(--cvz-teal);}' +
      '.cvz-a-pageinfo{background:var(--cvz-card);border:1px solid var(--cvz-border);color:var(--cvz-text);' +
        'font-size:.85rem;font-weight:600;padding:8px 18px;border-radius:0;}' +
      '.cvz-click-hint{' +
        'position:fixed;z-index:10000;max-width:220px;' +
        'background:var(--cvz-card);border:1px solid var(--cvz-border);color:var(--cvz-text);' +
        'font-family:Geist,sans-serif;font-size:12px;line-height:1.4;' +
        'padding:8px 12px;border-radius:0;box-shadow:0 4px 16px rgba(0,0,0,0.4);' +
        'pointer-events:none;opacity:0;transform:translateY(4px);' +
        'transition:opacity .15s ease,transform .15s ease;' +
      '}' +
      '.cvz-click-hint.cvz-click-hint-visible{opacity:1;transform:translateY(0);}' +
      // -- NEU: "Zuletzt aktiv" -------------------------------------------------
      '.cvz-ract-list{display:flex;flex-direction:column;gap:8px;margin-bottom:32px;}' +
      '.cvz-ract-item{display:flex;align-items:center;gap:14px;background:var(--cvz-card);' +
        'border:1px solid var(--cvz-border);border-radius:0;padding:12px 16px;' +
        'text-decoration:none;transition:border-color .15s ease,background .15s ease;}' +
      '.cvz-ract-item:hover{border-color:var(--cvz-teal);background:rgba(79,209,197,0.04);}' +
      '.cvz-ract-icon{width:36px;height:36px;border-radius:0;background:var(--cvz-teal-dim);' +
        'display:flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.cvz-ract-main{flex:1;min-width:0;}' +
      '.cvz-ract-type{font-size:12px;font-weight:600;color:var(--cvz-teal);text-transform:uppercase;letter-spacing:.03em;}' +
      '.cvz-ract-context{font-size:14px;color:var(--cvz-text);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.cvz-ract-time{font-size:13px;color:var(--cvz-muted);flex-shrink:0;white-space:nowrap;}' +
      '.cvz-ract-item.cvz-ract-failed{border-color:rgba(239,68,68,0.45);}' +
      '.cvz-ract-item.cvz-ract-failed:hover{border-color:#ef4444;background:rgba(239,68,68,0.06);}' +
      '.cvz-ract-failed .cvz-ract-type{color:#ef4444;}' +
      '.cvz-ract-failed .cvz-ract-icon{background:rgba(239,68,68,0.12);}' +
      '.cvz-ract-running .cvz-ract-type{color:#f59e0b;}' +
      '.cvz-ract-item.cvz-ract-running{cursor:default;}' +
      '.cvz-ract-item.cvz-ract-running:hover{border-color:var(--cvz-border);background:var(--cvz-card);}' +
      '.cvz-ract-note{font-size:12px;color:#f87171;margin-top:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;}' +
      '.cvz-ract-status{font-size:11px;font-weight:600;padding:4px 10px;text-transform:uppercase;letter-spacing:.03em;white-space:nowrap;flex-shrink:0;}' +
      '.cvz-ract-status-failed{color:#ef4444;background:rgba(239,68,68,0.12);}' +
      '.cvz-ract-status-running{color:#f59e0b;background:rgba(245,158,11,0.12);}' +
      '.cvz-ract-status-done{color:var(--cvz-teal);background:var(--cvz-teal-dim);}' +
      // Zeilen ohne Link (z.B. Strategie noch in Bearbeitung): kein Pointer, kein Hover-Effekt
      '.cvz-ract-item.cvz-ract-static{cursor:default;}' +
      '.cvz-ract-item.cvz-ract-static:hover{border-color:var(--cvz-border);background:var(--cvz-card);}' +
      '.cvz-ract-item.cvz-ract-failed.cvz-ract-static:hover{border-color:rgba(239,68,68,0.45);background:var(--cvz-card);}' +
      '.cvz-p-meta-error{color:#f87171;}' +
      '.cvz-ract-item.cvz-ract-skel{height:56px;background:linear-gradient(90deg,#1a2133 25%,#252d3d 50%,#1a2133 75%);' +
        'background-size:400px 100%;animation:cvz-shimmer 1.4s infinite;pointer-events:none;}' +
      // -- NEU: Tab-Leiste (Analysen/Strategien/Aufbau) -------------------------
      '.cvz-tabs{display:flex;flex-wrap:wrap;gap:10px;margin-bottom:24px;border-bottom:1px solid var(--cvz-border);padding-bottom:0;}' +
      '.cvz-tab-btn{font-family:inherit;background:transparent;border:none;border-bottom:2px solid transparent;' +
        'color:var(--cvz-muted);font-size:14px;font-weight:600;padding:10px 4px 12px;margin-bottom:-1px;cursor:pointer;' +
        'display:inline-flex;align-items:center;transition:color .15s ease,border-color .15s ease;}' +
      '.cvz-tab-btn:hover{color:var(--cvz-text);}' +
      '.cvz-tab-btn.cvz-tab-active{color:var(--cvz-teal);border-bottom-color:var(--cvz-teal);}' +
      '.cvz-tab-panel{width:100%;}' +
      // -- NEU: Content-Strategien-/Aufbau-Tab (aus page-projects-embed.html
      // uebernommen, cvz-p-Praefix beibehalten fuer identisches Aussehen) ------
      '.cvz-p-card{background:var(--cvz-card);border:1px solid var(--cvz-border);border-radius:0;padding:16px;}' +
      '.cvz-p-row{display:flex;justify-content:space-between;align-items:center;cursor:pointer;' +
        'background:var(--cvz-bg);border:1px solid var(--cvz-row-border);border-radius:0;' +
        'padding:18px 20px;margin-bottom:10px;transition:border-color .15s ease;}' +
      '.cvz-p-row:last-child{margin-bottom:0;}' +
      '.cvz-p-row:hover{border-color:var(--cvz-teal);}' +
      // NEU: nicht-klickbare Zeilen (Content-Strategie noch in Bearbeitung oder fehlgeschlagen,
      // siehe renderStrategyPage) - gleiches Karten-Layout, aber ohne Pointer-Cursor/Hover-Effekt,
      // damit nicht suggeriert wird, dass ein Klick etwas oeffnet.
      '.cvz-p-row-disabled{cursor:default;}' +
      '.cvz-p-row-disabled:hover{border-color:var(--cvz-row-border);}' +
      '.cvz-p-name{font-weight:600;font-size:15px;color:var(--cvz-text);margin-bottom:4px;}' +
      '.cvz-p-meta{font-size:13px;color:var(--cvz-muted);}' +
      '.cvz-p-badge{font-size:11px;font-weight:600;padding:4px 10px;border-radius:0;' +
        'text-transform:uppercase;letter-spacing:.03em;background:var(--cvz-teal-dim);color:var(--cvz-teal);white-space:nowrap;}' +
      '.cvz-p-new-btn{display:inline-block;margin-top:6px;background:var(--cvz-teal);color:var(--cvz-bg);' +
        'font-weight:600;padding:12px 24px;border-radius:0;text-decoration:none;}' +
      '.cvz-p-empty{text-align:center;padding:60px 20px;color:var(--cvz-muted);}' +
      '.cvz-p-error{text-align:center;padding:60px 20px;color:#f87171;}' +
      '.cvz-p-error .cvz-p-error-sub{font-size:14px;color:var(--cvz-muted);margin-top:8px;}' +
      '.cvz-p-pagination{display:flex;align-items:center;justify-content:center;gap:12px;margin-top:20px;}' +
      '.cvz-p-pagebtn{background:var(--cvz-card);border:1px solid var(--cvz-border);color:var(--cvz-muted);' +
        'font-family:inherit;font-size:.85rem;font-weight:600;padding:8px 18px;border-radius:0;cursor:pointer;}' +
      '.cvz-p-pagebtn:disabled{opacity:.4;cursor:not-allowed;}' +
      '.cvz-p-pagebtn.cvz-p-pagebtn-accent:not(:disabled){color:var(--cvz-teal);border-color:var(--cvz-teal);}' +
      '.cvz-p-pageinfo{background:var(--cvz-card);border:1px solid var(--cvz-border);color:var(--cvz-text);' +
        'font-size:.85rem;font-weight:600;padding:8px 18px;border-radius:0;}' +
      '.cvz-p-skeleton-row{display:flex;justify-content:space-between;align-items:center;' +
        'background:var(--cvz-bg);border:1px solid var(--cvz-row-border);border-radius:0;padding:18px 20px;margin-bottom:10px;}' +
      '.cvz-p-skeleton-block{border-radius:0;background:linear-gradient(90deg,#1a2133 25%,#252d3d 50%,#1a2133 75%);' +
        'background-size:400px 100%;animation:cvz-shimmer 1.4s infinite;}' +
      // -- NEU (v10): Analysen im Karten-Look (gleiche cvz-p-row-Karten wie Strategien/Aufbau) ----
      '.cvz-p-main{flex:1;min-width:0;}' +
      '.cvz-p-side{display:flex;align-items:center;gap:10px;flex-shrink:0;}' +
      '.cvz-p-row-analysis{gap:16px;}' +
      '.cvz-p-row-analysis .cvz-p-name,.cvz-p-row-analysis .cvz-p-meta{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}' +
      // -- NEU (v10): Hinweis-Fenster "Kein Kontingent mehr" (feste Farben, da an document.body gehaengt) --
      '.cvz-nc-overlay{position:fixed;top:0;right:0;bottom:0;left:0;background:rgba(0,0,0,0.7);z-index:9999;display:flex;' +
        'align-items:center;justify-content:center;backdrop-filter:blur(4px);padding:16px;}' +
      '.cvz-nc-box{background:#161b22;border:1px solid #30363d;border-radius:0;padding:32px;max-width:460px;width:100%;' +
        'text-align:center;font-family:Geist,ui-sans-serif,-apple-system,BlinkMacSystemFont,sans-serif;box-sizing:border-box;}' +
      '.cvz-nc-title{margin:0 0 12px;font-size:20px;font-weight:700;color:#e6edf3;}' +
      '.cvz-nc-text{margin:0 0 24px;font-size:14px;line-height:1.6;color:#8b98a5;}' +
      '.cvz-nc-actions{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;}' +
      '.cvz-nc-btn{font-family:inherit;font-size:14px;font-weight:600;padding:12px 22px;border-radius:0;cursor:pointer;' +
        'text-decoration:none;display:inline-flex;align-items:center;justify-content:center;border:1px solid transparent;}' +
      '.cvz-nc-btn-primary{background:#4fd1c5;color:#0d1117;}' +
      '.cvz-nc-btn-secondary{background:transparent;color:#e6edf3;border-color:#30363d;}' +
      // -- NEU (v12): Plan-Kopfzeile + Tool-Karten -------------------------------------
      '.cvz-plan-bar{display:flex;flex-wrap:wrap;align-items:baseline;gap:6px 14px;background:var(--cvz-card);border:1px solid var(--cvz-border);padding:14px 20px;margin-bottom:16px;}' +
      '.cvz-plan-name{font-size:16px;font-weight:700;color:var(--cvz-text);}' +
      '.cvz-plan-detail{font-size:13px;color:var(--cvz-muted);}' +
      '.cvz-tc-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:16px;margin-bottom:28px;}' +
      '.cvz-tc{background:var(--cvz-card);border:1px solid var(--cvz-border);padding:20px;display:flex;flex-direction:column;gap:6px;}' +
      '.cvz-tc-head{display:flex;align-items:center;gap:10px;margin-bottom:6px;}' +
      '.cvz-tc-icon{width:36px;height:36px;background:var(--cvz-teal-dim);display:flex;align-items:center;justify-content:center;flex-shrink:0;}' +
      '.cvz-tc-label{font-size:14px;font-weight:600;color:var(--cvz-text);}' +
      '.cvz-tc-value{font-size:34px;font-weight:700;color:var(--cvz-text);line-height:1.1;display:flex;align-items:baseline;gap:8px;}' +
      '.cvz-tc-unit{font-size:13px;font-weight:500;color:var(--cvz-muted);}' +
      '.cvz-tc-sub{font-size:13px;color:var(--cvz-muted);}' +
      '.cvz-tc-meta{font-size:12px;color:var(--cvz-muted);}' +
      '.cvz-tc-meta:empty{display:none;}' +
      '.cvz-tc-alert{display:none;font-size:13px;color:#f87171;border:1px solid rgba(248,113,113,0.4);background:rgba(248,113,113,0.08);padding:8px 10px;}' +
      '.cvz-tc-foot{margin-top:auto;padding-top:12px;}' +
      '.cvz-tc-foot .cvz-d-btn{width:100%;padding:10px 16px;font-size:14px;}' +
      '.cvz-tc-warn .cvz-d-bar-fill{background:#f59e0b;}' +
      '.cvz-tc-warn .cvz-tc-value{color:#f59e0b;}' +
      '.cvz-tc-empty .cvz-d-bar-fill,.cvz-tc-over .cvz-d-bar-fill{background:#ef4444;}' +
      '.cvz-tc-empty .cvz-tc-value,.cvz-tc-over .cvz-tc-value{color:#ef4444;}' +
      '@media (max-width:768px){' +
        '.cvz-p-main{width:100%;}' +
        '.cvz-p-side{width:100%;flex-wrap:wrap;}' +
        '.cvz-ract-time{display:none;}' +
        '.cvz-p-row{flex-direction:column;align-items:flex-start;gap:8px;}' +
      '}';
    document.head.appendChild(s);
  }

  // -- UI: Shell (Stat-Karten + Buttons + Analysen-Card) -------------------------

  var ICONS = {
    download:  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3v13m0 0l-4-4m4 4l4-4" stroke="#e8edf5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2" stroke="#e8edf5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    eye:       '<svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 4.5C6.5 4.5 2.15 8 0.75 12c1.4 4 5.75 7.5 11.25 7.5s9.85-3.5 11.25-7.5C21.85 8 17.5 4.5 12 4.5z" fill="#e8edf5"/><circle cx="12" cy="12" r="3.2" fill="#252d3d"/></svg>',
    agent:     '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="6" y="8" width="12" height="10" rx="2" fill="#e8edf5"/><circle cx="9" cy="12" r="1.5" fill="#252d3d"/><circle cx="15" cy="12" r="1.5" fill="#252d3d"/><rect x="10" y="15" width="4" height="1.5" rx="0.75" fill="#252d3d"/><rect x="11" y="4" width="2" height="4" rx="1" fill="#e8edf5"/><circle cx="12" cy="5" r="2" fill="#e8edf5"/></svg>',
    barChart:  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="4" y="12" width="4" height="8" rx="1" fill="#4fd1c5"/><rect x="10" y="7" width="4" height="13" rx="1" fill="#4fd1c5"/><rect x="16" y="3" width="4" height="17" rx="1" fill="#4fd1c5"/></svg>',
    check:     '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9" stroke="#4fd1c5" stroke-width="2"/><path d="M8 12.5l2.5 2.5L16 9.5" stroke="#4fd1c5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    plan:      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3l8 4.5-8 4.5-8-4.5L12 3z" stroke="#4fd1c5" stroke-width="2" stroke-linejoin="round"/><path d="M4 12.5L12 17l8-4.5" stroke="#4fd1c5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/><path d="M4 16.5L12 21l8-4.5" stroke="#4fd1c5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    cart:      '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10" cy="20" r="1.4" fill="#4fd1c5"/><circle cx="18" cy="20" r="1.4" fill="#4fd1c5"/><path d="M3 4h2l2.4 11.2a2 2 0 002 1.6h8.4a2 2 0 002-1.6L21 8H6.2" stroke="#4fd1c5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    aufbau:    '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="3.5" y="4.5" width="17" height="15" rx="1.5" stroke="#4fd1c5" stroke-width="2"/><path d="M3.5 9.5h17" stroke="#4fd1c5" stroke-width="2"/><path d="M8 9.5V20" stroke="#4fd1c5" stroke-width="2"/></svg>',
    strategy:  '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 19V9.5l8-5 8 5V19" stroke="#4fd1c5" stroke-width="2" stroke-linejoin="round"/><path d="M9 19v-6h6v6" stroke="#4fd1c5" stroke-width="2" stroke-linejoin="round"/><path d="M4 12h16" stroke="#4fd1c5" stroke-width="2"/></svg>',
    tracker:   '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 12h4l3-8 4 16 3-8h4" stroke="#4fd1c5" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    alert:     '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 3.5L2.5 20h19L12 3.5z" stroke="#ef4444" stroke-width="2" stroke-linejoin="round"/><path d="M12 10v4.5" stroke="#ef4444" stroke-width="2" stroke-linecap="round"/><circle cx="12" cy="17.2" r="1.2" fill="#ef4444"/></svg>',
  };

  function toolCardHtml(o) {
    // o: { key, iconKey, label, unit, alert, hidden, cta: { label, href } }
    var id = 'cvz-tc-' + o.key;
    return (
      '<div id="' + id + '" class="cvz-tc"' + (o.hidden ? ' style="display:none"' : '') + '>' +
        '<div class="cvz-tc-head">' +
          '<div class="cvz-tc-icon">' + ICONS[o.iconKey] + '</div>' +
          '<div class="cvz-tc-label">' + escapeHtml(o.label) + '</div>' +
        '</div>' +
        '<div class="cvz-tc-value">' +
          '<span id="' + id + '-value" class="cvz-d-skel">--</span>' +
          '<span class="cvz-tc-unit" id="' + id + '-unit">' + escapeHtml(o.unit) + '</span>' +
        '</div>' +
        '<div class="cvz-tc-sub"><span id="' + id + '-sub" class="cvz-d-skel">--</span></div>' +
        '<div class="cvz-d-bar-track"><div id="' + id + '-bar" class="cvz-d-bar-fill"></div></div>' +
        '<div class="cvz-tc-meta" id="' + id + '-meta"></div>' +
        (o.alert ? '<div class="cvz-tc-alert" id="' + id + '-alert"></div>' : '') +
        '<div class="cvz-tc-foot">' +
          '<a id="cvz-d-card-btn-' + o.key + '" data-cvz-tool="' + o.key + '" class="cvz-d-btn cvz-d-btn-primary" href="' + o.cta.href + '">' + escapeHtml(o.cta.label) + '</a>' +
        '</div>' +
      '</div>'
    );
  }

    function buildDashboardShell(root) {
    injectDashboardStyle();

    root.innerHTML =
      // GEÄNDERT (siehe Chat-Verlauf, Lasse: "der Bereich [Kontingent-Karten + Buttons] sollte
      // über 'Zuletzt aktiv' angesiedelt werden, statt darunter"): Kontingent-Übersicht (jetzt
      // mit eigener Headline "Übersicht") + Aktions-Buttons stehen jetzt VOR "Zuletzt aktiv",
      // nicht mehr danach - "Zuletzt aktiv" (cvz-ract-wrap) ist entsprechend weiter unten in
      // dieser Kette verschoben, keine eigene Logik-Änderung an der Activity-Section selbst.
      '<h2 class="cvz-d-title">Übersicht</h2>' +
      '<div class="cvz-plan-bar">' +
        '<span class="cvz-plan-name"><span id="cvz-plan-name" class="cvz-d-skel">--</span></span>' +
        '<span class="cvz-plan-detail"><span id="cvz-plan-detail" class="cvz-d-skel">--</span></span>' +
      '</div>' +
      '<div class="cvz-tc-grid">' +
        toolCardHtml({ key: 'analyse',   iconKey: 'barChart', label: 'Analysen',           unit: 'verfügbar', cta: { label: 'Neue Analyse',                href: CONFIG.NEW_ANALYSIS_URL } }) +
        toolCardHtml({ key: 'aufbau',    iconKey: 'aufbau',   label: 'Seiten',              unit: 'verfügbar', hidden: true, cta: { label: 'Seite aufbauen',              href: CONFIG.NEW_LANDINGPAGE_URL } }) +
        toolCardHtml({ key: 'strategie', iconKey: 'strategy', label: 'Content-Strategien', unit: 'verfügbar', hidden: true, cta: { label: 'Content-Strategie erstellen', href: CONFIG.CONTENT_STRATEGY_PAGE_URL } }) +
        toolCardHtml({ key: 'tracker',   iconKey: 'tracker',  label: 'Tracker-Topics',     unit: 'frei',      hidden: true, alert: true, cta: { label: 'Tracker öffnen',              href: CONFIG.TRACKER_URL } }) +
      '</div>' +
      '<div class="cvz-d-actions">' +
        '<a id="cvz-d-btn-new-analysis" data-cvz-tool="analyse" class="cvz-d-btn cvz-d-btn-primary" href="' + CONFIG.NEW_ANALYSIS_URL + '">Neue Analyse</a>' +
        '<a id="cvz-d-btn-new-page" data-cvz-tool="aufbau" class="cvz-d-btn cvz-d-btn-primary" href="' + CONFIG.NEW_LANDINGPAGE_URL + '">Seite aufbauen</a>' +
        // GEÄNDERT (siehe Chat-Verlauf, Lasse: "Plan ändern kann raus, dafür Content-Strategie
        // erstellen rein") - "Plan ändern" (Link auf /preise) ist damit nicht mehr direkt aus
        // dem Dashboard erreichbar. Gleiche Sichtbarkeits-Logik wie die anderen beiden CTA-
        // Buttons: immer sichtbar, unabhaengig von hasStrategyAccess - Zugriffs-/Kontingent-
        // Pruefung passiert auf der Zielseite selbst (siehe fehlendes Kontingent -> 402 in
        // routes/contentStrategyAgent.ts), nicht durch Verstecken des Einstiegspunkts.
        '<a id="cvz-d-btn-new-strategy" data-cvz-tool="strategie" class="cvz-d-btn cvz-d-btn-primary" href="' + CONFIG.CONTENT_STRATEGY_PAGE_URL + '">Content-Strategie erstellen</a>' +
        // NEU (v10): Tracker-Einstieg. Gesperrt (Hinweis-Fenster) nur, wenn gar keine Topics vorhanden sind.
        '<a id="cvz-d-btn-tracker" data-cvz-tool="tracker" class="cvz-d-btn cvz-d-btn-primary" href="' + CONFIG.TRACKER_URL + '">Tracker öffnen</a>' +
      '</div>' +
      // "Zuletzt aktiv" startet unsichtbar (display:none) - wird von loadRecentActivity()
      // eingeblendet, sobald geladen wird / Daten da sind. So flackert beim ersten Rendern keine
      // leere Section auf. Jetzt NACH Kontingent-Karten+Buttons statt davor (siehe Kommentar bei
      // "Übersicht"-Headline oben).
      '<div id="cvz-ract-wrap" style="display:none"></div>' +
      // -- NEU: Tab-Leiste -----------------------------------------------------
      // Startet unsichtbar - applyTabVisibility() (in initDashboard, sobald die
      // Zugriffsrechte bekannt sind) blendet nur die Buttons ein, auf die der
      // User laut Plan/PPU-Guthaben Zugriff hat, und die Leiste selbst nur,
      // wenn dadurch ueberhaupt mehr als ein Tab uebrig bleibt.
      '<div class="cvz-tabs" id="cvz-tabs" style="display:none">' +
        '<button type="button" class="cvz-tab-btn cvz-tab-active" id="cvz-tab-btn-analysen" data-tab="analysen">Analysen</button>' +
        '<button type="button" class="cvz-tab-btn" id="cvz-tab-btn-strategien" data-tab="strategien" style="display:none">Content-Strategien</button>' +
        '<button type="button" class="cvz-tab-btn" id="cvz-tab-btn-aufbau" data-tab="aufbau" style="display:none">Seiten</button>' +
      '</div>' +
      '<div id="cvz-tab-panel-analysen" class="cvz-tab-panel">' +
        '<h2 class="cvz-d-title" id="cvz-analysen-title">Meine Analysen</h2>' +
        '<div class="cvz-p-card">' +
          '<div id="cvz-a-body"></div>' +
        '</div>' +
        '<div id="cvz-a-pagination" class="cvz-a-pagination">' +
          '<button id="cvz-a-prev" class="cvz-a-pagebtn" type="button">Zurück</button>' +
          '<span id="cvz-a-pageinfo" class="cvz-a-pageinfo"></span>' +
          '<button id="cvz-a-next" class="cvz-a-pagebtn cvz-a-pagebtn-accent" type="button">Nächste Seite</button>' +
        '</div>' +
      '</div>' +
      // Content-Strategien-Panel - startet versteckt, wird erst per
      // applyTabVisibility() gezeigt (nur bei hasStrategyAccess).
      '<div id="cvz-tab-panel-strategien" class="cvz-tab-panel" style="display:none">' +
        '<h2 class="cvz-d-title" id="cvz-strategien-title">Meine Content-Strategien</h2>' +
        '<div class="cvz-p-card">' +
          '<div id="cvz-s-body"></div>' +
        '</div>' +
        '<div id="cvz-s-pagination" class="cvz-p-pagination" style="display:none">' +
          '<button id="cvz-s-prev" class="cvz-p-pagebtn" type="button">Zurück</button>' +
          '<span id="cvz-s-pageinfo" class="cvz-p-pageinfo"></span>' +
          '<button id="cvz-s-next" class="cvz-p-pagebtn cvz-p-pagebtn-accent" type="button">Nächste Seite</button>' +
        '</div>' +
      '</div>' +
      // Aufbau-Sessions-Panel - ersetzt das bisherige eigenstaendige
      // page-projects-embed.html (siehe Auslieferungshinweise: dieses Embed
      // kann in Webflow entfernt werden, sobald dieser Tab live ist).
      '<div id="cvz-tab-panel-aufbau" class="cvz-tab-panel" style="display:none">' +
        '<h2 class="cvz-d-title" id="cvz-aufbau-title">Meine Seiten</h2>' +
        '<div class="cvz-p-card">' +
          '<div id="cvz-p-body"></div>' +
        '</div>' +
        '<div id="cvz-p-pagination" class="cvz-p-pagination" style="display:none">' +
          '<button id="cvz-p-prev" class="cvz-p-pagebtn" type="button">Zurück</button>' +
          '<span id="cvz-p-pageinfo" class="cvz-p-pageinfo"></span>' +
          '<button id="cvz-p-next" class="cvz-p-pagebtn cvz-p-pagebtn-accent" type="button">Nächste Seite</button>' +
        '</div>' +
      '</div>';
    state.container = document.getElementById('cvz-a-body');
    document.getElementById('cvz-a-prev').addEventListener('click', function () {
      if (state.currentPage > 1) renderAnalysesPage(state.currentPage - 1);
    });
    document.getElementById('cvz-a-next').addEventListener('click', function () {
      if (state.currentPage < state.totalPages) renderAnalysesPage(state.currentPage + 1);
    });
    document.getElementById('cvz-s-prev').addEventListener('click', function () {
      if (state.strategyPage > 1) renderStrategyPage(state.strategyPage - 1);
    });
    document.getElementById('cvz-s-next').addEventListener('click', function () {
      if (state.strategyPage < state.strategyTotalPages) renderStrategyPage(state.strategyPage + 1);
    });
    document.getElementById('cvz-p-prev').addEventListener('click', function () {
      if (state.aufbauPage > 1) renderAufbauPage(state.aufbauPage - 1);
    });
    document.getElementById('cvz-p-next').addEventListener('click', function () {
      if (state.aufbauPage < state.aufbauTotalPages) renderAufbauPage(state.aufbauPage + 1);
    });
    Array.prototype.forEach.call(document.querySelectorAll('.cvz-tab-btn'), function (btn) {
      btn.addEventListener('click', function () { switchTab(btn.getAttribute('data-tab')); });
    });
    // NEU (v10): ein einziger delegierter Klick-Handler fuer alle [data-cvz-tool]-Elemente
    // (Aktions-Buttons oben, "Erste ..."-Links in den Tabs). Fangen Klicks ab, solange
    // fuer das Tool kein Kontingent mehr da ist, und zeigen stattdessen den Hinweis.
    root.addEventListener('click', handleToolClick);
    showAnalysesLoading();
  }
  // -- UI: Tab-Umschaltung ------------------------------------------------------
  function switchTab(tabName) {
    if (state.activeTab === tabName) return;
    state.activeTab = tabName;
    Array.prototype.forEach.call(document.querySelectorAll('.cvz-tab-btn'), function (btn) {
      var isActive = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('cvz-tab-active', isActive);
    });
    ['analysen', 'strategien', 'aufbau'].forEach(function (name) {
      var panel = document.getElementById('cvz-tab-panel-' + name);
      if (panel) panel.style.display = (name === tabName) ? '' : 'none';
    });
    // Aufbau-Tab laedt bei JEDEM Oeffnen neu (nicht nur beim ersten): Das Backend loescht
    // fehlgeschlagene Pillar-Starts selbst, die Liste soll das sofort zeigen und keine
    // Geister-Eintraege aus einem aelteren Ladestand behalten. state.aufbauLoaded bleibt als
    // Flag erhalten (wird in loadAndRenderAufbauProjects gesetzt). Strategien-Tab
    // braucht das nicht: state.strategySessions ist schon eager geladen
    // (loadRecentActivity/initDashboard), renderStrategyPage() paginiert nur
    // ueber den bereits vorhandenen Array.
    if (tabName === 'aufbau') loadAndRenderAufbauProjects();
  }
  // Blendet nur die Tabs/Panels ein, auf die der User Zugriff hat, und zeigt
  // die Tab-Leiste selbst nur, wenn dadurch ueberhaupt mehr als ein Tab
  // uebrig bleibt (Ein-Tab-Fall = exakt das bisherige Aussehen ohne Tabs).
  function applyTabVisibility() {
    var tabsBar = document.getElementById('cvz-tabs');
    var btnStrategien = document.getElementById('cvz-tab-btn-strategien');
    var btnAufbau     = document.getElementById('cvz-tab-btn-aufbau');
    showEl(btnStrategien, state.hasStrategyAccess, 'inline-flex');
    showEl(btnAufbau,     state.hasAufbauAccess,   'inline-flex');
    var visibleCount = 1 + (state.hasStrategyAccess ? 1 : 0) + (state.hasAufbauAccess ? 1 : 0);
    var showTabs = visibleCount > 1;
    showEl(tabsBar, showTabs, 'flex');
    // Panel-eigene Ueberschrift nur zeigen, wenn KEINE Tab-Leiste da ist -
    // sonst sagt der aktive Tab-Button bereits "Analysen"/"Content-
    // Strategien"/"Aufbau-Sessions", eine zusaetzliche H2 waere redundant.
    showEl(document.getElementById('cvz-analysen-title'),   !showTabs, 'block');
    showEl(document.getElementById('cvz-strategien-title'), !showTabs, 'block');
    showEl(document.getElementById('cvz-aufbau-title'),     !showTabs, 'block');
    if (!state.hasStrategyAccess && state.activeTab === 'strategien') switchTab('analysen');
    if (!state.hasAufbauAccess && state.activeTab === 'aufbau') switchTab('analysen');
  }

  // -- UI: Stat-Karten befuellen -------------------------------------------------

  // NEU (v12): Hilfsfunktionen fuer die vier Tool-Karten (Analysen, Aufbau, Strategien, Tracker).
  // Eine Karte = eine Frage: "Wie oft kann ich das noch machen?" Plan-Kontingent und
  // Pay-per-Use sind hier zu EINER Zahl zusammengefasst, die Aufschluesselung steht darunter.
  function setToolCard(key, c) {
    var id   = 'cvz-tc-' + key;
    var card = document.getElementById(id);
    setText(id + '-value', c.value);
    setText(id + '-sub',   c.sub);
    var bar = document.getElementById(id + '-bar');
    if (bar) {
      bar.style.width = Math.min(Math.max(c.pct || 0, 0), 100) + '%';
      if (bar.parentNode) bar.parentNode.style.visibility = c.showBar ? 'visible' : 'hidden';
    }
    var meta = document.getElementById(id + '-meta');
    if (meta) meta.textContent = c.meta || '';
    var alertEl = document.getElementById(id + '-alert');
    if (alertEl) {
      alertEl.textContent = c.alert || '';
      alertEl.style.display = c.alert ? 'block' : 'none';
    }
    if (card) {
      card.classList.remove('cvz-tc-warn', 'cvz-tc-empty', 'cvz-tc-over');
      if (c.state) card.classList.add('cvz-tc-' + c.state);
    }
    showEl(card, c.show, 'flex');
  }

  // Dringlichkeit: neutral solange alles passt, gelb bei < 20 % Plan-Rest ohne Pay-per-Use, rot bei 0.
  function toolState(total, planLimit, planLeft, ppu) {
    if (total <= 0) return 'empty';
    if (planLimit > 0 && ppu === 0 && (planLeft / planLimit) < 0.2) return 'warn';
    return '';
  }

  function toolSub(planLimit, planLeft, ppu, reserved) {
    var parts = [];
    parts.push(planLimit > 0 ? ('Plan: ' + planLeft + ' von ' + planLimit + ' übrig') : 'Nicht im Plan enthalten');
    if (ppu > 0)      parts.push('+' + ppu + ' Pay-per-Use');
    if (reserved > 0) parts.push(reserved + ' in Bearbeitung');
    return parts.join(' · ');
  }

  // quota (v12): { used, limit, included, purchased } aus get_tracker_quota, oder null.
  // limit/included/purchased koennen null sein (Fallback auf die alte RPC): dann gilt das Limit der Zeile bu.
  function renderStatCards(user, sessionsLimit, contentStrategyLimit, quota) {
    var bu           = user._billingUser || user;
    var reserved     = Math.max(0, Math.round(Number(bu.reserved_credits || 0)));
    var used         = Math.round(Number(bu.credits_used_current_period || 0));
    var limit        = Math.round(Number(bu.credits_limit || 0));
    var ppuCredits   = Math.round(Number(user.ppu_credits || 0));
    var ppuReserved  = Math.round(Number(user.reserved_ppu_credits || 0));
    var ppuAvailable = Math.max(ppuCredits - ppuReserved, 0);
    var team = user.ppu_hinweise || {}; // Hinweistexte je Karte liefert der Server
    var ppuAufbauCredits   = Math.round(Number(user.ppu_aufbau_credits || 0));
    var ppuAufbauReserved  = Math.round(Number(user.reserved_ppu_aufbau_credits || 0));
    var ppuAufbauAvailable = Math.max(ppuAufbauCredits - ppuAufbauReserved, 0);
    var ppuStrategyCredits   = Math.round(Number(user.ppu_strategy_credits || 0));
    var ppuStrategyReserved  = Math.round(Number(user.reserved_ppu_strategy_credits || 0));
    var ppuStrategyAvailable = Math.max(ppuStrategyCredits - ppuStrategyReserved, 0);

    var analysesLeft = bu.credits_remaining != null
      ? Math.max(0, Math.round(Number(bu.credits_remaining)) - reserved)
      : Math.max(0, limit - used - reserved);

    // Chat-Kontingent wird weiterhin berechnet, aber in keiner Karte angezeigt (siehe Dateikopf).
    var chatUsed  = Math.round(Number(user.chat_messages_used_current_period || 0));
    var chatLimit = Math.round(Number(user.chat_messages_limit || 0));
    void chatUsed; void chatLimit;

    var percentRaw = limit ? ((used + reserved) / limit) * 100 : 0;

    // Plan-Flags
    var isPaid      = CONFIG.PAID_PLANS.indexOf(bu.license_type) !== -1;
    var isPayPerUse = bu.license_type === 'Pay-per-Use';
    var isFreePlan  = bu.license_type === 'Free';
    var isBetaPlan  = bu.license_type === 'Beta';

    // Erneuerungsdatum (unveraendert zu v11): next_credit_reset_date -> period_start + 1 Monat ->
    // license_expires_at, vergangene Termine werden per rollToFuture vorgerechnet.
    var renewalSub = '';
    var renewalDate = null;
    if (isPaid) {
      var renewalDateObj = null;
      if (bu.next_credit_reset_date)      renewalDateObj = rollToFuture(new Date(bu.next_credit_reset_date), 0);
      else if (bu.period_start_date)      renewalDateObj = rollToFuture(new Date(bu.period_start_date), 1);
      else if (bu.license_expires_at)     renewalDateObj = new Date(bu.license_expires_at);
      renewalDate = formatDateDe(renewalDateObj);
      renewalSub = renewalDate ? ('Erneuert sich am ' + renewalDate) : '-';
    } else if (isFreePlan) {
      renewalSub = analysesLeft > 0 ? '1 kostenlose Analyse verfügbar' : 'Kostenlose Analyse bereits genutzt';
    } else if (isPayPerUse) {
      renewalSub = analysesLeft > 0 ? '1 Analyse verfügbar' : 'Analyse bereits genutzt – jetzt neue kaufen';
    } else if (isBetaPlan) {
      renewalSub = 'Beta-Analysen erneuern sich nicht automatisch';
    }

    // -- Plan-Kopfzeile (v12): Plan, Monatskontingent und Erneuerung einmal statt in jeder Karte --
    var planName = bu.license_type || '-';
    if (planName.length > 0 && !isPayPerUse) planName = planName.charAt(0).toUpperCase() + planName.slice(1);
    if (!!user.owner_user_id) planName += ' (Team)';
    var planDetail = limit
      ? (isPaid ? limit + ' Analysen pro Monat' : isPayPerUse ? '1 Analyse, kein Abo' : limit + ' Analyse(n)')
      : '';
    if (isPaid && renewalDate) planDetail += (planDetail ? ' · ' : '') + 'Erneuert sich am ' + renewalDate;
    setText('cvz-plan-name', planName);
    setText('cvz-plan-detail', planDetail);

    // -- Karte Analysen ------------------------------------------------------------------------
    var analysesTotal = analysesLeft + ppuAvailable;
    setToolCard('analyse', {
      show:    true,
      value:   analysesTotal,
      sub:     toolSub(limit, analysesLeft, ppuAvailable, reserved + ppuReserved),
      pct:     percentRaw,
      showBar: limit > 0,
      state:   toolState(analysesTotal, limit, analysesLeft, ppuAvailable),
      meta:    [isPaid || renewalSub === '-' ? '' : renewalSub, team.analyse].filter(Boolean).join(' · '),
    });

    // -- Karte Aufbau-Sessions -----------------------------------------------------------------
    // Eigene Periode (page_agent_sessions_period_start), nicht die Analysen-Credits-Periode.
    var sessionsUsed     = Math.round(Number(bu.page_agent_sessions_used_current_period || 0));
    var sessionsLimitNum = Math.round(Number(sessionsLimit || 0));
    var sessionsLeft     = Math.max(sessionsLimitNum - sessionsUsed, 0);
    var sessionsPercent  = sessionsLimitNum ? (sessionsUsed / sessionsLimitNum) * 100 : 0;
    var showAufbauCards  = sessionsLimitNum > 0;

    var aufbauRenewalSub = '';
    var aufbauRenewalDate = null;
    if (isFreePlan) {
      aufbauRenewalSub = sessionsLeft > 0 ? '1 kostenlose Seite verfügbar' : 'Kostenlose Seite bereits genutzt';
    } else if (isPaid && renewalDate) {
      aufbauRenewalDate = renewalDate;
      aufbauRenewalSub = 'Erneuert sich am ' + renewalDate;
    } else if (bu.page_agent_sessions_period_start) {
      aufbauRenewalDate = formatDateDe(rollToFuture(new Date(bu.page_agent_sessions_period_start), 1));
      aufbauRenewalSub = aufbauRenewalDate ? ('Erneuert sich am ' + aufbauRenewalDate) : '-';
    } else {
      aufbauRenewalSub = '-';
    }
    // Datum nur in der Karte zeigen, wenn es nicht schon in der Plan-Kopfzeile steht.
    var aufbauMeta = (aufbauRenewalSub !== '-' && (!isPaid || aufbauRenewalDate !== renewalDate)) ? aufbauRenewalSub : '';
    var aufbauTotal = sessionsLeft + ppuAufbauAvailable;
    var showAufbauCard = showAufbauCards || ppuAufbauCredits > 0 || state.hasAufbauHistory;
    setToolCard('aufbau', {
      show:    showAufbauCard,
      value:   aufbauTotal,
      sub:     toolSub(sessionsLimitNum, sessionsLeft, ppuAufbauAvailable, ppuAufbauReserved),
      pct:     sessionsPercent,
      showBar: sessionsLimitNum > 0,
      state:   toolState(aufbauTotal, sessionsLimitNum, sessionsLeft, ppuAufbauAvailable),
      meta:    [aufbauMeta, team.aufbau].filter(Boolean).join(' · '),
    });

    // -- Karte Content-Strategien (Muster wie Aufbau, eigene Periode) --------------------------
    var strategyUsed     = Math.round(Number(bu.content_strategy_sessions_used_current_period || 0));
    var strategyLimitNum = Math.round(Number(contentStrategyLimit || 0));
    var strategyLeft     = Math.max(strategyLimitNum - strategyUsed, 0);
    var strategyPercent  = strategyLimitNum ? (strategyUsed / strategyLimitNum) * 100 : 0;
    var showStrategyCards = strategyLimitNum > 0;
    var strategyRenewalSub = '';
    var strategyRenewalDate = null;
    if (isFreePlan) {
      strategyRenewalSub = strategyLeft > 0 ? '1 kostenlose Content-Strategie verfügbar' : 'Kostenlose Content-Strategie bereits genutzt';
    } else if (isPaid && renewalDate) {
      strategyRenewalDate = renewalDate;
      strategyRenewalSub = 'Erneuert sich am ' + renewalDate;
    } else if (bu.content_strategy_sessions_period_start) {
      strategyRenewalDate = formatDateDe(rollToFuture(new Date(bu.content_strategy_sessions_period_start), 1));
      strategyRenewalSub = strategyRenewalDate ? ('Erneuert sich am ' + strategyRenewalDate) : '-';
    } else {
      strategyRenewalSub = '-';
    }
    var strategyMeta = (strategyRenewalSub !== '-' && (!isPaid || strategyRenewalDate !== renewalDate)) ? strategyRenewalSub : '';
    var strategyTotal = strategyLeft + ppuStrategyAvailable;
    var showStrategyCard = showStrategyCards || ppuStrategyCredits > 0 || state.hasStrategyHistory;
    setToolCard('strategie', {
      show:    showStrategyCard,
      value:   strategyTotal,
      sub:     toolSub(strategyLimitNum, strategyLeft, ppuStrategyAvailable, ppuStrategyReserved),
      pct:     strategyPercent,
      showBar: strategyLimitNum > 0,
      state:   toolState(strategyTotal, strategyLimitNum, strategyLeft, ppuStrategyAvailable),
      meta:    [strategyMeta, team.strategie].filter(Boolean).join(' · '),
    });

    // -- Karte Customer Journey Tracker --------------------------------------------------------
    // v12: Nutzung UND Limit kommen aus derselben Quelle wie im Tracker selbst (RPC get_tracker_quota,
    // team-weit, Limit der Owner-Zeile). Nur wenn die RPC fehlt, gilt das Limit der Zeile bu.
    // Free Trial zaehlt als 1 Zusatz-Topic, solange er verfuegbar ist oder laeuft (06.10.2026).
    var trial          = getTrackerTrial(bu);
    var trialSlot      = (trial.state === 'available' || trial.state === 'running') ? 1 : 0;
    var baseLimit      = (quota && quota.limit != null) ? Math.round(Number(quota.limit)) : Math.round(Number(bu.ai_visibility_topics_limit || 0));
    var topicsLimit    = baseLimit + trialSlot;
    var topicsIncluded = (quota && quota.included  != null) ? Math.round(Number(quota.included))  : Math.round(Number(bu.ai_visibility_topics_plan_included || 0));
    var topicsBought   = (quota && quota.purchased != null) ? Math.round(Number(quota.purchased)) : Math.round(Number(bu.ai_visibility_topics_purchased || 0));
    var topicsKnown    = !!quota && quota.used != null;
    var topicsUsed     = topicsKnown ? Math.max(0, Math.round(Number(quota.used))) : 0;
    var topicsFree     = Math.max(topicsLimit - topicsUsed, 0);
    var topicsOver     = topicsKnown && topicsUsed > topicsLimit;
    var topicsPercent  = topicsLimit ? (topicsUsed / topicsLimit) * 100 : 0;
    var showTrackerCards = topicsLimit > 0;

    var trialText = '';
    if (trial.state === 'available') {
      trialText = 'Free Trial: ' + CONFIG.TRACKER_TRIAL_DAYS + ' Tage kostenlos testen';
    } else if (trial.state === 'running') {
      trialText = trial.daysLeft <= 1
        ? 'Free Trial endet in weniger als 24 Stunden'
        : 'Free Trial: noch ' + trial.daysLeft + ' Tage (bis ' + trial.endsAt.toLocaleDateString('de-DE') + ')';
    }
    var trackerSub = topicsKnown ? (topicsUsed + ' von ' + topicsLimit + ' Topics belegt') : (topicsLimit + ' Topics im Limit');
    if (trialText) trackerSub += ' · ' + trialText;

    var topicsSplit = [];
    if (topicsIncluded > 0) topicsSplit.push(topicsIncluded + ' im Plan enthalten');
    if (topicsBought > 0)   topicsSplit.push(topicsBought + ' gebucht');
    if (trialSlot > 0)      topicsSplit.push('1 im Free Trial');

    var trackerState = '';
    if (topicsOver) trackerState = 'over';
    else if (topicsKnown && topicsLimit > 0) {
      if (topicsFree <= 0) trackerState = 'empty';
      else if (topicsFree / topicsLimit < 0.2) trackerState = 'warn';
    }
    setToolCard('tracker', {
      show:    showTrackerCards,
      value:   topicsKnown ? topicsFree : '-',
      sub:     trackerSub,
      pct:     topicsKnown ? topicsPercent : 0,
      showBar: topicsKnown,
      state:   trackerState,
      meta:    topicsSplit.join(', '),
      // Ueber dem Limit ist nach einem Downgrade legitim - dann eine klare Meldung statt "300 %".
      alert:   topicsOver
        ? ('Über dem Limit: ' + (topicsUsed - topicsLimit) + (topicsUsed - topicsLimit === 1 ? ' Topic' : ' Topics') + ' zu viel. Archiviere Topics oder buche weitere.')
        : '',
    });

    // NEU (v10): Kontingent-Stand fuer den Hinweis beim Klick auf die Aktions-Buttons.
    // Verfuegbar = Plan-Kontingent + Pay-per-Use-Guthaben. Nur UX, die Backends pruefen weiterhin selbst.
    state.credits = {
      analyse:     analysesTotal,
      aufbau:      aufbauTotal,
      strategie:   strategyTotal,
      topicsLimit: topicsLimit,
      trialState:  trial.state,
    };
    state.creditCtx = {
      isMember:  !!user.owner_user_id,
      isFree:    isFreePlan,
      isPaid:    isPaid,
      planLimit: { analyse: limit, aufbau: sessionsLimitNum, strategie: strategyLimitNum },
      renewal: {
        analyse:   renewalDate || null,
        aufbau:    aufbauRenewalDate || null,
        strategie: strategyRenewalDate || null,
      },
    };

    // Karten-Buttons: bei 0 Kontingent "Mehr kaufen" (oeffnet den Kauf-Hinweis). Der Tracker-Button
    // bleibt immer ein Einstieg in den Tracker ("Topics verwalten" bei Ueberschreitung).
    var cardBtnLabel = function (tool, normal) { return state.credits[tool] > 0 ? normal : 'Mehr kaufen'; };
    setText('cvz-d-card-btn-analyse',   cardBtnLabel('analyse',   'Neue Analyse'));
    setText('cvz-d-card-btn-aufbau',    cardBtnLabel('aufbau',    'Seite aufbauen'));
    setText('cvz-d-card-btn-strategie', cardBtnLabel('strategie', 'Content-Strategie erstellen'));
    setText('cvz-d-card-btn-tracker',   topicsOver ? 'Topics verwalten' : 'Tracker öffnen');

    // Button-Reihe unter den Karten: nur Tools, deren Karte ausgeblendet ist, damit jeder Einstieg
    // erreichbar bleibt und nichts doppelt steht.
    var rowVisible = {
      'cvz-d-btn-new-analysis': false,              // Karte Analysen ist immer sichtbar
      'cvz-d-btn-new-page':     !showAufbauCard,
      'cvz-d-btn-new-strategy': !showStrategyCard,
      'cvz-d-btn-tracker':      !showTrackerCards,
    };
    var anyRowButton = false;
    Object.keys(rowVisible).forEach(function (id) {
      showEl(document.getElementById(id), rowVisible[id], 'inline-flex');
      if (rowVisible[id]) anyRowButton = true;
    });
    showEl(document.querySelector('#cvz-dashboard-app .cvz-d-actions'), anyRowButton, 'flex');

    // User-Kopfbereich (weiterhin Webflow-Elemente, unveraendert)
    setUserHeader(user);
  }

  function setUserHeader(user) {
    var nameEl  = document.querySelector('[data-user="name"]');
    var emailEl = document.querySelector('[data-user="email"]');
    if (nameEl)  nameEl.textContent  = user.full_name || 'Unbekannt';
    if (emailEl) emailEl.textContent = user.email     || '';

    var avatarEl = document.querySelector('[data-user="avatar"]');
    if (avatarEl) {
      avatarEl.textContent = getInitials(user.full_name || '');
      avatarEl.style.cssText += ';display:flex;align-items:center;justify-content:center';
    }
  }

  // -- UI: Hinweis "Kein Kontingent mehr" (v10) ----------------------------------
  // Erscheint direkt beim Klick auf einen Aktions-Button ([data-cvz-tool]), wenn fuer das
  // Tool weder Plan-Kontingent noch Pay-per-Use-Guthaben uebrig ist. Die Berechnung stuetzt
  // sich auf die zuletzt geladenen User-Daten (state.credits) und ist reine UX: die Backends
  // pruefen das Kontingent weiterhin selbst. Solange state.credits noch nicht gesetzt ist
  // (Daten laden noch), wird nie blockiert.
  var TOOL_TEXTS = {
    analyse:   { noun: 'Analysen',           ctaLabel: 'Analysen kaufen'    },
    aufbau:    { noun: 'Seiten',            ctaLabel: 'Seiten kaufen'      },
    strategie: { noun: 'Content-Strategien', ctaLabel: 'Strategien kaufen'  },
  };

  function getNoCreditsInfo(tool) {
    var c = state.credits;
    var ctx = state.creditCtx;
    if (!c || !ctx) return null;

    // Tracker: nur sperren, wenn ueberhaupt keine Topics vorhanden sind. Sind alle Topics
    // belegt, muss der Tracker trotzdem erreichbar bleiben (Ansehen der bestehenden Topics).
    if (tool === 'tracker') {
      // NEU (06.10.2026): nach einem beendeten Free Trial bleibt der Tracker erreichbar, damit
      // das archivierte Test-Thema ansehbar bleibt (der Tracker zeigt dort selbst den Kauf-Hinweis).
      if (c.topicsLimit > 0 || c.trialState === 'expired') return null;
      return {
        title:    'Noch keine Tracker-Topics',
        text:     ctx.isMember
                    ? 'Dein Team hat noch keine Topics im Customer Journey Tracker. Bitte wende dich an den Account-Inhaber.'
                    : 'Du hast noch keine Topics im Customer Journey Tracker. Buche Topics, um Phase für Phase zu sehen, wo du in KI-Antworten verlinkt wirst.',
        ctaLabel: ctx.isMember ? null : 'Topics buchen',
        ctaHref:  CONFIG.TRACKER_PRICING_URL,
      };
    }

    var t = TOOL_TEXTS[tool];
    if (!t || c[tool] > 0) return null;

    var notIncluded = ctx.planLimit[tool] === 0;
    var text;
    if (ctx.isFree) {
      text = 'Dein kostenloses Kontingent ist aufgebraucht. Kaufe einzelne ' + t.noun + ' oder wähle einen Plan, um weiterzumachen.';
    } else if (notIncluded) {
      text = t.noun + ' sind in deinem Plan nicht enthalten. Du kannst einzelne ' + t.noun + ' kaufen' +
             (ctx.isMember ? '.' : ' oder in einen Plan wechseln, der sie enthält.');
    } else if (ctx.isMember) {
      text = 'Das Kontingent deines Teams für ' + t.noun + ' ist aufgebraucht. Bitte wende dich an den Account-Inhaber. Einzelne ' + t.noun + ' kannst du auch selbst dazukaufen.';
    } else if (ctx.isPaid) {
      text = 'Dein Monatskontingent für ' + t.noun + ' ist aufgebraucht' +
             (ctx.renewal[tool] ? ' und erneuert sich am ' + ctx.renewal[tool] : '') +
             '. Du kannst jederzeit einzelne ' + t.noun + ' dazukaufen oder deinen Plan wechseln.';
    } else {
      text = 'Du hast keine ' + t.noun + ' mehr übrig. Kaufe weitere, um fortzufahren.';
    }
    return {
      title:    'Keine ' + t.noun + ' verfügbar',
      text:     text,
      ctaLabel: t.ctaLabel,
      ctaHref:  CONFIG.PPU_PRICING_URL,
    };
  }

  function handleNoCreditsEscape(e) {
    if (e.key === 'Escape') closeNoCreditsModal();
  }

  function closeNoCreditsModal() {
    var m = document.getElementById('cvz-nc-modal');
    if (m) m.remove();
    document.removeEventListener('keydown', handleNoCreditsEscape);
  }

  function showNoCreditsModal(info) {
    closeNoCreditsModal();

    var overlay = document.createElement('div');
    overlay.id = 'cvz-nc-modal';
    overlay.className = 'cvz-nc-overlay';
    overlay.setAttribute('role', 'dialog');
    overlay.setAttribute('aria-modal', 'true');

    var box = document.createElement('div');
    box.className = 'cvz-nc-box';

    var h = document.createElement('h3');
    h.className = 'cvz-nc-title';
    h.textContent = info.title;

    var p = document.createElement('p');
    p.className = 'cvz-nc-text';
    p.textContent = info.text;

    var row = document.createElement('div');
    row.className = 'cvz-nc-actions';

    var closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.className = 'cvz-nc-btn cvz-nc-btn-secondary';
    closeBtn.textContent = 'Schließen';
    closeBtn.addEventListener('click', closeNoCreditsModal);
    row.appendChild(closeBtn);

    if (info.ctaLabel && info.ctaHref) {
      var cta = document.createElement('a');
      cta.className = 'cvz-nc-btn cvz-nc-btn-primary';
      cta.href = info.ctaHref;
      cta.textContent = info.ctaLabel;
      row.appendChild(cta);
    }

    box.appendChild(h);
    box.appendChild(p);
    box.appendChild(row);
    overlay.appendChild(box);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) closeNoCreditsModal(); });
    document.addEventListener('keydown', handleNoCreditsEscape);
    document.body.appendChild(overlay);
    closeBtn.focus();
  }

  function handleToolClick(e) {
    var el = e.target && e.target.closest ? e.target.closest('[data-cvz-tool]') : null;
    if (!el) return;
    var info = getNoCreditsInfo(el.getAttribute('data-cvz-tool'));
    if (!info) return; // Kontingent vorhanden: Link normal ausfuehren
    e.preventDefault();
    e.stopPropagation();
    showNoCreditsModal(info);
  }

  // Laedt User + Topic-Nutzung neu und aktualisiert Karten und Kontingent-Stand. Wird
  // aufgerufen, wenn der Browser-Tab wieder sichtbar wird (z.B. nach einer Analyse in einem
  // anderen Tab), damit Karten und Hinweis nicht mit altem Stand arbeiten.
  // NEU (v11): wird zusaetzlich nach abgeschlossenen/fehlgeschlagenen Analysen (silentRefresh)
  // und nach Realtime-Aenderungen an den Analysen aufgerufen. Ein Lauf gleichzeitig reicht
  // (refreshCreditsRunning), damit sich Polling und Realtime nicht ueberholen.
  var refreshCreditsRunning = false;
  async function refreshCredits() {
    if (!state.limitsLoaded || !state.memberstackId || refreshCreditsRunning) return;
    refreshCreditsRunning = true;
    try {
      var u = await fetchUser(state.memberstackId, 1);
      if (!u) return;
      // Fehlen bei einem Team-Mitglied die Owner-Daten, lieber den letzten guten Stand
      // behalten, als die Karten mit Member-Zeilen-Werten zu ueberschreiben.
      if (u.owner_user_id && !u._billingUser) return;
      var ubu = u._billingUser || u;
      var topics = trackerNeedsUsage(ubu)
        ? await fetchTrackerQuota(u.id)
        : null;
      renderStatCards(u, state.sessionsLimit, state.contentStrategyLimit, topics);
    } catch (e) {
      console.warn('[CVZ] refreshCredits:', e);
    } finally {
      refreshCreditsRunning = false;
    }
  }

  // NEU (v11): Fehlermeldung fuer Team-Mitglieder, wenn die Owner-Daten nicht geladen werden
  // konnten. Besser als stillschweigend die (veralteten) Werte der Member-Zeile anzuzeigen.
  function showTeamDataError() {
    var stats   = document.querySelector('#cvz-dashboard-app .cvz-d-stats');
    var actions = document.querySelector('#cvz-dashboard-app .cvz-d-actions');
    showEl(stats, false);
    showEl(actions, false);
    showEl(document.getElementById('cvz-tabs'), false);
    if (!state.container) return;
    state.container.innerHTML =
      '<div class="cvz-a-body-error">' +
        '<p style="font-weight:600;margin-bottom:8px;">Team-Daten konnten nicht geladen werden</p>' +
        '<p class="cvz-a-error-sub">Bitte lade die Seite neu. Besteht das Problem weiter, kontaktiere den Support.</p>' +
      '</div>';
  }

  // -- UI: Klick-Hinweis (Ersatz/Ergaenzung fuer Hover) -----------------------
  // WHY: title-Tooltips loesen nur bei Hover aus - auf Touch-Geraeten (kein
  // Hover) und offenbar teils auch auf Desktop (siehe die pointer-events-
  // Debugging-Runde weiter oben) kommt die Erklaerung sonst nie an. Bei Klick
  // auf einen deaktivierten Button zeigen wir den title-Text zusaetzlich als
  // kleine Sprechblase an - unabhaengig davon, ob Hover ueberhaupt geklappt
  // haette. Ein zweiter Klick woanders auf der Seite oder ein Timeout
  // schliesst sie wieder.
  var CVZ_CLICK_HINT_ID = 'cvz-click-hint';
  var cvzClickHintTimer = null;

  function hideClickHint() {
    if (cvzClickHintTimer) { clearTimeout(cvzClickHintTimer); cvzClickHintTimer = null; }
    var existing = document.getElementById(CVZ_CLICK_HINT_ID);
    if (existing) existing.remove();
    document.removeEventListener('click', handleDocClickForHint, true);
  }

  function handleDocClickForHint(e) {
    var hint = document.getElementById(CVZ_CLICK_HINT_ID);
    if (hint && !hint.contains(e.target)) hideClickHint();
  }

  function showClickHint(anchorEl, text) {
    if (!text) return;
    hideClickHint();

    var hint = document.createElement('div');
    hint.id = CVZ_CLICK_HINT_ID;
    hint.className = 'cvz-click-hint';
    hint.setAttribute('role', 'status');
    hint.textContent = text;
    document.body.appendChild(hint);

    var rect     = anchorEl.getBoundingClientRect();
    var hintRect = hint.getBoundingClientRect();
    var top  = rect.top - hintRect.height - 8;
    if (top < 8) top = rect.bottom + 8; // nicht genug Platz oben -> unterhalb anzeigen
    var left = rect.left + (rect.width / 2) - (hintRect.width / 2);
    left = Math.max(8, Math.min(left, window.innerWidth - hintRect.width - 8));
    hint.style.top  = top + 'px';
    hint.style.left = left + 'px';

    requestAnimationFrame(function () { hint.classList.add('cvz-click-hint-visible'); });

    cvzClickHintTimer = setTimeout(hideClickHint, 3000);
    // WHY setTimeout(...,0): verhindert, dass der Klick, der showClickHint
    // ausgeloest hat, den Listener sofort wieder selbst feuert.
    setTimeout(function () { document.addEventListener('click', handleDocClickForHint, true); }, 0);
  }

  // -- UI: Analysen-Tabelle -------------------------------------------------------

  var STATUS_STYLES = {
    completed:  { text: 'Abgeschlossen',    color: '#4fd1c5', bg: 'rgba(79,209,197,0.15)' },
    processing: { text: 'In Bearbeitung',   color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' },
    error:      { text: 'Fehlgeschlagen',   color: '#ef4444', bg: 'rgba(239,68,68,0.15)'  },
    failed:     { text: 'Fehlgeschlagen',   color: '#ef4444', bg: 'rgba(239,68,68,0.15)'  },
  };

  // NEU (v12.3): Status in drei Phasen. Die Datenbank kennt mehrere Werte fuer "laeuft" und
  // "fehlgeschlagen", die Oberflaeche braucht nur diese drei.
  var FAILED_STATUSES  = ['failed', 'error'];
  var RUNNING_STATUSES = ['processing'];
  function analysisPhase(status) {
    if (FAILED_STATUSES.indexOf(status) !== -1) return 'failed';
    if (RUNNING_STATUSES.indexOf(status) !== -1) return 'running';
    return 'done';
  }

  // 8-10 = gruen, 6-7.9 = tuerkis, 4-5.9 = orange, 0-3.9 = rot
  function getScoreColor(score) {
    if (score >= 8) return '#059669';
    if (score >= 6) return '#4fd1c5';
    if (score >= 4) return '#f59e0b';
    return '#ef4444';
  }

  function createScoreBadge(score) {
    var hasScore = typeof score === 'number' && !isNaN(score);
    var badge = document.createElement('div');
    if (hasScore) {
      var color = getScoreColor(score);
      badge.textContent = score.toFixed(1);
      badge.style.cssText =
        'display:inline-flex;align-items:center;justify-content:center;' +
        'min-width:44px;padding:8px 14px;border-radius:0;' +
        'font-weight:700;font-size:13px;line-height:1;' +
        'background:' + color + ';color:#0d1117;';
    } else {
      badge.textContent = '-';
      badge.style.cssText =
        'display:inline-flex;align-items:center;justify-content:center;' +
        'min-width:44px;padding:8px 14px;border-radius:0;' +
        'font-weight:700;font-size:13px;line-height:1;' +
        'background:#252d3d;color:#7a8ba8;';
    }
    return badge;
  }

  function createAnalysisRow(analysis) {
    var isCompleted = analysis.status === 'completed';
    var canDownload = isCompleted && canAccessPdf(analysis);

    // Ist der eingeloggte User der Ersteller dieser Analyse?
    // KI-Agent ist NUR fuer den Ersteller (Backend erzwingt das ohnehin via
    // verifyAnalysisOwnership -> 403 NOT_ANALYSIS_OWNER). Hier nur UX: Button sperren.
    var isCreator = !!state.supabaseUserId && analysis.user_id === state.supabaseUserId;

    var statusInfo = STATUS_STYLES[analysis.status] || STATUS_STYLES.completed;
    var formattedDate = '-';
    try {
      formattedDate = new Date(analysis.created_at).toLocaleDateString('de-DE', {
        day: '2-digit', month: '2-digit', year: 'numeric'
      });
    } catch (e) {}

    var resultUrl = '/analyse/resultat?id=' + encodeURIComponent(analysis.id);

    // v10: gleicher Karten-Look wie Strategien und Aufbau (cvz-p-row). Abgeschlossene Analysen
    // sind als ganze Zeile klickbar (oeffnet das Ergebnis), nicht abgeschlossene bekommen
    // wie bei den Strategien den Disabled-Stil ohne Hover-Effekt.
    var row = document.createElement('div');
    row.className = 'cvz-p-row cvz-p-row-analysis' + (isCompleted ? '' : ' cvz-p-row-disabled');
    row.setAttribute('data-analysis-id', analysis.id);

    // Links: URL als Titel, Keyword und Datum als Meta-Zeile
    var main = document.createElement('div');
    main.className = 'cvz-p-main';
    var nameEl = document.createElement('div');
    nameEl.className = 'cvz-p-name';
    nameEl.textContent = truncate(analysis.landing_page_url, 90);
    var metaEl = document.createElement('div');
    metaEl.className = 'cvz-p-meta';
    var kw = analysis.keyword ? truncate(analysis.keyword, 50) : '';
    metaEl.textContent = (kw ? kw + ' · ' : '') + formattedDate;
    if (analysisPhase(analysis.status) === 'failed') {
      metaEl.textContent += ' · ' + ((window.CVZAnalyseFehler && window.CVZAnalyseFehler.dashboard(analysis.error_message)) || 'Analyse fehlgeschlagen, bitte neu starten');
      metaEl.classList.add('cvz-p-meta-error');
    }
    main.appendChild(nameEl);
    main.appendChild(metaEl);
    row.appendChild(main);

    // Rechts: Status, Score, Aktionen
    var side = document.createElement('div');
    side.className = 'cvz-p-side';

    var badge = document.createElement('span');
    badge.className = 'cvz-p-badge';
    badge.textContent = statusInfo.text;
    badge.style.color = statusInfo.color;
    side.appendChild(badge);

    var scoreVal = parseFloat(analysis.overall_score_weighted);
    side.appendChild(createScoreBadge(scoreVal));

    // Klicks auf die Icons duerfen nicht zusaetzlich den Zeilen-Klick ausloesen.
    function stop(ev) { ev.stopPropagation(); }

    var viewBtn = document.createElement('a');
    viewBtn.className = 'cvz-a-icon-btn' + (isCompleted ? '' : ' cvz-a-disabled');
    viewBtn.innerHTML = ICONS.eye;
    viewBtn.target = '_blank';
    if (isCompleted) {
      viewBtn.href = resultUrl;
      viewBtn.title = 'Ansehen';
      viewBtn.addEventListener('click', stop);
    } else {
      // WHY href='#' + preventDefault statt pointer-events:none: pointer-events:none wuerde
      // auch den Hover-Tooltip (title) unterdruecken. Der Klickschutz passiert daher hier.
      viewBtn.href = '#';
      viewBtn.setAttribute('aria-disabled', 'true');
      // WHY !important inline: Auf der Seite existiert vermutlich eine Regel wie
      // a[aria-disabled="true"]{pointer-events:none !important;}. Nur ein ebenfalls mit
      // !important gesetzter Inline-Wert gewinnt zuverlaessig dagegen.
      viewBtn.style.setProperty('pointer-events', 'auto', 'important');
      viewBtn.title = analysisPhase(analysis.status) === 'failed' ? 'Analyse ist fehlgeschlagen' : 'Analyse ist noch nicht abgeschlossen';
      viewBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        showClickHint(viewBtn, viewBtn.title);
      });
    }
    side.appendChild(viewBtn);

    var agentEnabled = isCompleted && isCreator;
    var agentBtn = document.createElement('a');
    agentBtn.className = 'cvz-a-icon-btn' + (agentEnabled ? '' : ' cvz-a-disabled');
    agentBtn.innerHTML = ICONS.agent;
    agentBtn.target = '_blank';
    if (agentEnabled) {
      agentBtn.href = '/analyse/optimization-agent?analysis_id=' + encodeURIComponent(analysis.id);
      agentBtn.title = 'Mit KI-Agent optimieren';
      agentBtn.addEventListener('click', stop);
    } else {
      agentBtn.href = '#';
      agentBtn.setAttribute('aria-disabled', 'true');
      agentBtn.style.setProperty('pointer-events', 'auto', 'important');
      agentBtn.title = !isCompleted
        ? 'Analyse ist noch nicht abgeschlossen'
        : 'Der KI-Agent steht nur dem Ersteller der Analyse zur Verfügung';
      agentBtn.addEventListener('click', function (e) {
        e.preventDefault();
        e.stopPropagation();
        showClickHint(agentBtn, agentBtn.title);
      });
    }
    side.appendChild(agentBtn);

    var isFreeAnalysis = (analysis.analysis_source || '').toLowerCase() === 'free';
    var downloadTitle = !isCompleted
      ? 'Analyse muss abgeschlossen sein'
      : !canAccessPdf(analysis)
        ? (isFreeAnalysis
            ? 'PDF-Report ist im Free Plan nicht enthalten'
            : 'PDF-Report nur für kostenpflichtige Pläne oder Pay-per-Use verfügbar')
        : 'Report herunterladen';
    var dlBtn = document.createElement('button');
    dlBtn.type = 'button';
    dlBtn.className = 'cvz-a-icon-btn' + (canDownload ? '' : ' cvz-a-disabled');
    dlBtn.innerHTML = ICONS.download;
    dlBtn.setAttribute('aria-label', 'Report herunterladen');
    dlBtn.title = downloadTitle;
    if (canDownload) {
      dlBtn.addEventListener('click', function (e) { e.stopPropagation(); handleReportDownload(dlBtn, analysis.id); });
    } else {
      // Klick auf den deaktivierten Button zeigt denselben Text wie der Hover-Tooltip.
      dlBtn.addEventListener('click', function (e) { e.stopPropagation(); showClickHint(dlBtn, downloadTitle); });
    }
    side.appendChild(dlBtn);

    row.appendChild(side);

    if (isCompleted) {
      row.addEventListener('click', function () {
        window.open(resultUrl, '_blank', 'noopener');
      });
    }

    return row;
  }

  function renderAnalysesPage(page) {
    state.currentPage = page;
    state.container.innerHTML = '';
    var items = state.analysesData.slice((page - 1) * CONFIG.PAGE_SIZE, page * CONFIG.PAGE_SIZE);
    items.forEach(function (item) { state.container.appendChild(createAnalysisRow(item)); });
    updatePaginationInfo();
  }

  function updatePaginationInfo() {
    var paginationEl = document.getElementById('cvz-a-pagination');
    var info    = document.getElementById('cvz-a-pageinfo');
    var prevBtn = document.getElementById('cvz-a-prev');
    var nextBtn = document.getElementById('cvz-a-next');
    if (!paginationEl) return;
    if (state.totalPages <= 1) { paginationEl.style.display = 'none'; return; }
    paginationEl.style.display = 'flex';
    info.textContent = 'Seite ' + state.currentPage + ' von ' + state.totalPages;
    prevBtn.disabled = state.currentPage <= 1;
    nextBtn.disabled = state.currentPage >= state.totalPages;
  }
  // -- UI: Tab "Content-Strategien" ---------------------------------------------
  // Gleiches Karten-Layout wie das bisherige page-projects-embed.html
  // (cvz-p-*-Klassen, siehe injectDashboardStyle). GEÄNDERT (siehe Chat-Verlauf, Lasse:
  // "Content-Strategie-Sessions sollen im Dashboard genauso wie Analysen/Aufbau-Sessions
  // angelegt werden, sobald sie in Bearbeitung sind, Status soll sich auf 'Strategie erstellt'
  // ändern"): Strategie-Sessions haben jetzt genau wie Aufbau-Projekte einen Lebenszyklus-Status
  // (siehe STRATEGY_STATUS_MAP unten) statt immer nur "Ansehen" zu zeigen.
  var STRATEGY_STATUS_MAP = {
    in_progress: { text: 'In Bearbeitung',     color: '#f59e0b' },
    done:        { text: 'Strategie erstellt', color: '#4fd1c5' },
    error:       { text: 'Fehler',             color: '#ef4444' },
  };
  function strategySessionUrl(sessionId) {
    return CONFIG.CONTENT_STRATEGY_PAGE_URL + '?session_id=' + encodeURIComponent(sessionId);
  }
  function renderStrategyEmpty(el) {
    el.innerHTML =
      '<div class="cvz-p-empty">' +
        '<p style="margin:0;">Noch keine Content-Strategie erstellt.</p>' +
      '</div>';
  }
  function renderStrategyError(el) {
    el.innerHTML =
      '<div class="cvz-p-error">' +
        '<p style="font-weight:600;margin:0;">Strategien konnten nicht geladen werden</p>' +
        '<p class="cvz-p-error-sub">Bitte lade die Seite neu oder versuche es später erneut.</p>' +
      '</div>';
  }
  function renderStrategyPage(page) {
    state.strategyPage = page;
    var el = document.getElementById('cvz-s-body');
    if (!el) return;
    var start = (page - 1) * CONFIG.PAGE_SIZE;
    var items = state.strategySessions.slice(start, start + CONFIG.PAGE_SIZE);
    el.innerHTML = '';
    items.forEach(function (s) {
      // Fallback auf 'done' fuer den (nach der Migration eigentlich nicht mehr vorkommenden)
      // Fall, dass status aus irgendeinem Grund fehlt - sicherer Default ist "klickbar/fertig"
      // statt eine echte, laengst abgeschlossene Strategie faelschlich als haengengeblieben zu
      // zeigen.
      var status = s.status || 'done';
      var statusInfo = STRATEGY_STATUS_MAP[status] || { text: status, color: '#8b98a5' };
      var isClickable = status === 'done';
      var row = document.createElement('div');
      row.className = 'cvz-p-row' + (isClickable ? '' : ' cvz-p-row-disabled');
      row.innerHTML =
        '<div>' +
          '<div class="cvz-p-name"></div>' +
          '<div class="cvz-p-meta"></div>' +
        '</div>' +
        '<span class="cvz-p-badge" style="color:' + statusInfo.color + ';"></span>';
      row.querySelector('.cvz-p-name').textContent = s.seed_topic || 'Unbenanntes Thema';
      row.querySelector('.cvz-p-meta').textContent = (s.domain ? s.domain + ' · ' : '') + 'Zuletzt aktualisiert: ' + formatRelativeTime(s.updated_at);
      row.querySelector('.cvz-p-badge').textContent = statusInfo.text;
      if (isClickable) {
        row.addEventListener('click', function () {
          window.open(strategySessionUrl(s.id), '_blank', 'noopener');
        });
      }
      if (window.CVZ_DASH_ACTIONS) window.CVZ_DASH_ACTIONS.mountStrategyRow(s, row, { apiBase: CONFIG.pageAgentApiBase, getToken: getFreshMemberToken, pageUrl: strategySessionUrl, state: state, pageSize: CONFIG.PAGE_SIZE, rerender: function (p) { if (state.strategySessions.length) renderStrategyPage(p); else renderStrategyTabFromCache(); }, navigate: function (u) { window.location.href = u; } }); el.appendChild(row);
    });
    updateGenericPaginationInfo('cvz-s-pagination', 'cvz-s-pageinfo', 'cvz-s-prev', 'cvz-s-next', state.strategyPage, state.strategyTotalPages);
  }
  // Rendert den Strategien-Tab aus dem bereits geladenen state.strategySessions
  // (eager geladen in loadRecentActivity/initDashboard - kein Extra-Fetch hier).
  function renderStrategyTabFromCache() {
    var el = document.getElementById('cvz-s-body');
    if (!el) return;
    if (state.strategyLoadFailed) { renderStrategyError(el); return; }
    if (!state.strategySessions.length) { renderStrategyEmpty(el); return; }
    state.strategyTotalPages = Math.max(1, Math.ceil(state.strategySessions.length / CONFIG.PAGE_SIZE));
    renderStrategyPage(1);
  }
  // -- UI: Tab "Aufbau-Sessions" --------------------------------------------------
  // Fast 1:1 aus page-projects-embed.html uebernommen (Status-Badge inkl.
  // STATUS_MAP, Klick oeffnet den Landingpage-Assistenten mit ?project=<id>).
  // WHY lazy statt eager: anders als Content-Strategie-Sessions gibt es hier
  // keinen ohnehin schon benoetigten Nebeneffekt (die "Zuletzt aktiv"-Vorschau
  // nutzt bereits die leichte RPC get_recent_page_projects, nicht diese volle
  // Liste) - ein Fetch gegen die Node-API nur, wenn der User den Tab wirklich
  // oeffnet.
  var AUFBAU_STATUS_MAP = {
    in_progress:     { text: 'In Bearbeitung',    color: '#f59e0b' },
    structure_ready: { text: 'Struktur erstellt', color: '#4fd1c5' },
    done:            { text: 'Fertig',            color: '#059669' },
  };
  // NEU (v11): Typ des Aufbau-Projekts (page_projects.page_type: 'landingpage' | 'pillar').
  // Liefert '' bei fehlendem/unbekanntem Typ, dann wird nichts angezeigt statt zu raten.
  var PAGE_TYPE_LABELS = {
    landingpage: 'Landingpage',
    pillar:      'Pillar Page',
  };
  function pageTypeLabel(pageType) {
    return PAGE_TYPE_LABELS[pageType] || '';
  }
  function renderAufbauSkeleton(el) {
    var rows = '';
    for (var i = 0; i < 3; i++) {
      rows +=
        '<div class="cvz-p-skeleton-row">' +
          '<div class="cvz-p-skeleton-block" style="width:180px;height:16px;"></div>' +
          '<div class="cvz-p-skeleton-block" style="width:80px;height:22px;border-radius:0;"></div>' +
        '</div>';
    }
    el.innerHTML = rows;
  }
  function renderAufbauEmpty(el) {
    el.innerHTML =
      '<div class="cvz-p-empty">' +
        '<p style="margin:0 0 20px;">Noch keine Landingpage-Projekte vorhanden.</p>' +
        '<a class="cvz-p-new-btn" data-cvz-tool="aufbau" href="' + CONFIG.NEW_LANDINGPAGE_URL + '">Erste Landingpage starten</a>' +
      '</div>';
  }
  function renderAufbauError(el) {
    el.innerHTML =
      '<div class="cvz-p-error">' +
        '<p style="font-weight:600;margin:0;">Projekte konnten nicht geladen werden</p>' +
        '<p class="cvz-p-error-sub">Bitte lade die Seite neu oder versuche es später erneut.</p>' +
      '</div>';
  }
  function renderAufbauPage(page) {
    state.aufbauPage = page;
    var el = document.getElementById('cvz-p-body');
    if (!el) return;
    var start = (page - 1) * CONFIG.PAGE_SIZE;
    var items = state.aufbauProjects.slice(start, start + CONFIG.PAGE_SIZE);
    el.innerHTML = '';
    items.forEach(function (p) {
      var statusInfo = AUFBAU_STATUS_MAP[p.status] || { text: p.status || '-', color: '#8b98a5' };
      var row = document.createElement('div');
      row.className = 'cvz-p-row';
      row.innerHTML =
        '<div>' +
          '<div class="cvz-p-name"></div>' +
          '<div class="cvz-p-meta"></div>' +
        '</div>' +
        '<span class="cvz-p-badge" style="color:' + statusInfo.color + ';"></span>';
      row.querySelector('.cvz-p-name').textContent = p.name || 'Unbenanntes Projekt';
      var typeLabel = pageTypeLabel(p.page_type);
      row.querySelector('.cvz-p-meta').textContent = (typeLabel ? typeLabel + ' · ' : '') + 'Zuletzt bearbeitet: ' + formatRelativeTime(p.updated_at);
      row.querySelector('.cvz-p-badge').textContent = statusInfo.text;
      row.addEventListener('click', function () {
        window.location.href = buildAufbauProjectUrl(p.id);
      });
      el.appendChild(row);
    });
    var newBtn = document.createElement('a');
    newBtn.className = 'cvz-p-new-btn';
    newBtn.href = CONFIG.NEW_LANDINGPAGE_URL;
    newBtn.setAttribute('data-cvz-tool', 'aufbau');
    newBtn.textContent = '+ Neue Landingpage';
    el.appendChild(newBtn);
    updateGenericPaginationInfo('cvz-p-pagination', 'cvz-p-pageinfo', 'cvz-p-prev', 'cvz-p-next', state.aufbauPage, state.aufbauTotalPages);
  }
  // Laedt die volle Aufbau-Projekte-Liste ueber die Node-API (nicht die
  // RPC-Vorschau) - wird nur beim ersten Oeffnen des Tabs aufgerufen
  // (state.aufbauLoaded), siehe switchTab().
  async function loadAndRenderAufbauProjects() {
    var el = document.getElementById('cvz-p-body');
    if (!el || !state.memberToken || !state.supabaseUserId) return;
    renderAufbauSkeleton(el);
    var projects = await fetchPageProjects(state.memberToken, state.supabaseUserId);
    state.aufbauLoaded = true;
    if (projects === null) { renderAufbauError(el); return; }
    state.aufbauProjects   = projects;
    state.aufbauTotalPages = Math.max(1, Math.ceil(projects.length / CONFIG.PAGE_SIZE));
    if (!projects.length) {
      renderAufbauEmpty(el);
      document.getElementById('cvz-p-pagination').style.display = 'none';
      return;
    }
    renderAufbauPage(1);
  }
  // Gemeinsame Pagination-Anzeige fuer Strategien- und Aufbau-Tab (gleiches
  // Muster wie updatePaginationInfo() fuer die Analysen-Tabelle, nur
  // parametrisiert statt fest verdrahtet auf die cvz-a-*-IDs).
  function updateGenericPaginationInfo(paginationId, infoId, prevId, nextId, currentPage, totalPages) {
    var paginationEl = document.getElementById(paginationId);
    var info    = document.getElementById(infoId);
    var prevBtn = document.getElementById(prevId);
    var nextBtn = document.getElementById(nextId);
    if (!paginationEl) return;
    if (totalPages <= 1) { paginationEl.style.display = 'none'; return; }
    paginationEl.style.display = 'flex';
    info.textContent = 'Seite ' + currentPage + ' von ' + totalPages;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
  }
  // -- UI: "Zuletzt aktiv" ----------------------------------------------------
  // Kombiniert drei Aktivitaets-Quellen (Analyse, Aufbau-Projekt, KI-Agent-Chat)
  // zu einer einzigen, nach Zeitstempel sortierten Liste. Jede build...-Funktion
  // wandelt die rohen DB-Zeilen einer Quelle in ein einheitliches Item-Format um:
  // { type, iconKey, title, context, timestamp, href }

  // Bestaetigtes URL-Muster fuer ein bestehendes Aufbau-Projekt: Parameter
  // heisst 'project' (nicht 'project_id'), Wert ist die page_projects.id.
  function buildAufbauProjectUrl(projectId) {
    return '/member/aufbau?project=' + encodeURIComponent(projectId);
  }

  // state.analysesData ist bereits geladen (siehe loadAndRenderAnalyses) - hier
  // kein weiterer Netzwerk-Call noetig, nur sortieren und die ersten `limit` nehmen.
  // v12.3: Status mitgeben, damit fehlgeschlagene und laufende Analysen erkennbar sind.
  function buildAnalyseActivityItems(limit) {
    var sorted = state.analysesData.slice().sort(function (a, b) {
      return new Date(b.created_at) - new Date(a.created_at);
    });
    return sorted.slice(0, limit).map(function (a) {
      var phase = analysisPhase(a.status);
      return {
        type:       'analyse',
        iconKey:    phase === 'failed' ? 'alert' : 'barChart',
        title:      'Analyse',
        context:    truncate(a.landing_page_url || a.keyword || '-', 60),
        timestamp:  a.created_at,
        href:       '/analyse/resultat?id=' + encodeURIComponent(a.id),
        phase:      phase,
        // Jede Zeile zeigt ihren Status. Fertige Analysen heissen wie in der Analysen-Tabelle "Abgeschlossen".
        statusText: phase === 'failed' ? 'Fehlgeschlagen' : (phase === 'running' ? 'In Bearbeitung' : 'Abgeschlossen'),
        statusPhase: phase,
        note:       phase === 'failed' ? 'Konnte nicht abgeschlossen werden. Bitte neu starten.' : '',
        linkable:   phase !== 'running',
        hint:       phase === 'running' ? 'Der Report ist verfügbar, sobald die Analyse fertig ist' : '',
      };
    });
  }

  // Aufbau-Projekte bleiben auch "In Bearbeitung" klickbar: dort macht man weiter. Die Texte kommen
  // aus AUFBAU_STATUS_MAP (gleiche Begriffe wie im Aufbau-Tab). Unbekannter Status: kein Badge statt Raten.
  function buildAufbauActivityItems(projects) {
    return projects.map(function (p) {
      var info = AUFBAU_STATUS_MAP[p.status];
      return {
        type:      'aufbau',
        iconKey:   'aufbau',
        title:     pageTypeLabel(p.page_type) ? 'Seite · ' + pageTypeLabel(p.page_type) : 'Seite',
        context:   truncate(p.name || 'Unbenanntes Projekt', 60),
        timestamp: p.updated_at,
        href:      buildAufbauProjectUrl(p.id),
        statusText:  info ? info.text : '',
        statusPhase: p.status === 'in_progress' ? 'running' : 'done',
        linkable:  true,
      };
    });
  }

  function buildAgentActivityItems(sessions) {
    return sessions.map(function (s) {
      // WHY flach statt s.analyses.keyword: get_recent_agent_sessions liefert
      // landing_page_url/keyword per SQL-JOIN als eigene Spalten zurueck,
      // nicht als verschachteltes Objekt wie beim frueheren PostgREST-Embed.
      var ctx = s.keyword || s.landing_page_url || '-';
      return {
        type:      'agent',
        iconKey:   'agent',
        title:     'KI-Agent',
        context:   truncate(ctx, 60),
        timestamp: s.updated_at,
        href:      '/analyse/optimization-agent?analysis_id=' + encodeURIComponent(s.analysis_id),
      };
    });
  }

  // NEU: Content-Strategie-Sessions als 4. Quelle fuer "Zuletzt aktiv" -
  // state.strategySessions ist zu diesem Zeitpunkt schon geladen (siehe
  // loadRecentActivity), kein weiterer Fetch noetig.
  function buildStrategyActivityItems(limit) {
    var sorted = state.strategySessions.slice().sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
    return sorted.slice(0, limit).map(function (s) {
      // Gleiche Regel wie im Strategien-Tab (renderStrategyPage): fehlender Status gilt als 'done',
      // nur fertige Strategien sind klickbar.
      var status = s.status || 'done';
      var info = STRATEGY_STATUS_MAP[status];
      var phase = status === 'in_progress' ? 'running' : (status === 'error' ? 'failed' : 'done');
      return {
        type:      'strategie',
        iconKey:   'strategy',
        title:     'Content-Strategie',
        context:   truncate(s.seed_topic || s.domain || '-', 60),
        timestamp: s.updated_at,
        href:      strategySessionUrl(s.id),
        phase:     phase === 'done' ? '' : phase,
        statusText:  info ? info.text : '',
        statusPhase: phase,
        linkable:  status === 'done',
        hint:      status === 'in_progress' ? 'Die Strategie ist verfügbar, sobald sie erstellt ist'
                 : (status === 'error' ? 'Die Strategie konnte nicht erstellt werden' : ''),
      };
    });
  }
  // WHY Array-von-Arrays statt fixer Parameter: mit der 4. Quelle
  // (Content-Strategie) waere eine feste Parameterliste (a, b, c, d, limit)
  // unuebersichtlich geworden - itemGroups laesst sich beliebig erweitern,
  // ohne die Signatur nochmal anzufassen.
  function mergeActivityItems(itemGroups, limit) {
    var all = [].concat.apply([], itemGroups);
    all.sort(function (a, b) { return new Date(b.timestamp) - new Date(a.timestamp); });
    return all.slice(0, limit);
  }

  function renderRecentActivity(items) {
    var wrap = document.getElementById('cvz-ract-wrap');
    if (!wrap) return;

    // Leer -> Section komplett ausblenden statt eine leere Box zu zeigen.
    if (!items.length) {
      wrap.style.display = 'none';
      wrap.innerHTML = '';
      return;
    }

    wrap.style.display = '';
    var html = '<h2 class="cvz-d-title" style="margin-bottom:12px;">Zuletzt aktiv</h2><div class="cvz-ract-list">';
    items.forEach(function (item) {
      // v12.3: fehlgeschlagene (rot) und laufende (gelb) Eintraege sichtbar markieren
      var phaseClass = item.phase === 'failed' ? ' cvz-ract-failed' : (item.phase === 'running' ? ' cvz-ract-running' : '');
      // Eintraege ohne Ziel (Report oder Strategie noch nicht da): kein Link, nur eine Zeile ohne Klick
      var linkable = item.linkable !== false;
      html +=
        (linkable
          ? '<a class="cvz-ract-item' + phaseClass + '" href="' + item.href + '" target="_blank" rel="noopener">'
          : '<div class="cvz-ract-item cvz-ract-static' + phaseClass + '" aria-disabled="true"' +
              (item.hint ? ' title="' + escapeHtml(item.hint) + '"' : '') + '>') +
          '<div class="cvz-ract-icon">' + ICONS[item.iconKey] + '</div>' +
          '<div class="cvz-ract-main">' +
            '<div class="cvz-ract-type">' + escapeHtml(item.title) + '</div>' +
            '<div class="cvz-ract-context">' + escapeHtml(item.context) + '</div>' +
            (item.note ? '<div class="cvz-ract-note">' + escapeHtml(item.note) + '</div>' : '') +
          '</div>' +
          (item.statusText ? '<span class="cvz-ract-status cvz-ract-status-' + (item.statusPhase || 'done') + '">' + escapeHtml(item.statusText) + '</span>' : '') +
          '<div class="cvz-ract-time">' + escapeHtml(formatRelativeTime(item.timestamp)) + '</div>' +
        (linkable ? '</a>' : '</div>');
    });
    html += '</div>';
    wrap.innerHTML = html;
  }

  // v12.3: "Zuletzt aktiv" neu zeichnen, ohne alles neu zu laden. Die Analysen kommen frisch aus
  // state.analysesData, die anderen Quellen aus dem letzten Laden (state.recentOtherItems).
  function rerenderRecentActivity() {
    if (!state.recentOtherItems) return;
    var analyseItems = buildAnalyseActivityItems(CONFIG.RECENT_ACTIVITY_LIMIT);
    renderRecentActivity(mergeActivityItems([analyseItems].concat(state.recentOtherItems), CONFIG.RECENT_ACTIVITY_LIMIT));
  }

  // Orchestriert das Laden der "Zuletzt aktiv"-Section: Skeleton anzeigen,
  // Aufbau-Projekte + KI-Agent-Sessions parallel laden (Analysen sind schon da),
  // zusammenfuehren, rendern.
  async function loadRecentActivity(userId) {
    var wrap = document.getElementById('cvz-ract-wrap');
    if (wrap) {
      wrap.style.display = '';
      wrap.innerHTML =
        '<h2 class="cvz-d-title" style="margin-bottom:12px;">Zuletzt aktiv</h2>' +
        '<div class="cvz-ract-list">' +
          '<div class="cvz-ract-item cvz-ract-skel"></div>' +
          '<div class="cvz-ract-item cvz-ract-skel"></div>' +
          '<div class="cvz-ract-item cvz-ract-skel"></div>' +
        '</div>';
    }

    // Content-Strategie-Sessions immer laden, auch ohne Zugriff laut Plan oder Guthaben: Wer schon
    // Strategien hat, soll sie weiter sehen (siehe strategyHistory unten). Ohne Strategien kommt
    // eine leere Liste zurueck und nichts aendert sich.
    var strategyPromise = state.memberToken
      ? fetchContentStrategySessions(state.memberToken)
      : Promise.resolve([]);
    var results = await Promise.all([
      fetchRecentPageProjects(userId, CONFIG.RECENT_ACTIVITY_LIMIT),
      fetchRecentAgentSessions(userId, CONFIG.RECENT_ACTIVITY_LIMIT),
      strategyPromise,
    ]);
    var aufbauItems  = buildAufbauActivityItems(results[0]);
    var agentItems   = buildAgentActivityItems(results[1]);
    var analyseItems = buildAnalyseActivityItems(CONFIG.RECENT_ACTIVITY_LIMIT);
    // state.strategySessions wird hier einmalig befuellt - der Strategien-Tab
    // (renderStrategyTabFromCache) paginiert spaeter ueber genau diesen Array,
    // ohne selbst nochmal zu fetchen (siehe WHY-Kommentar bei
    // fetchContentStrategySessions weiter oben).
    // WHY der Zugriff an vorhandenen Eintraegen haengt: Das Gating in initDashboard schaut auf das
    // Restguthaben. Ist das Pay-per-Use-Guthaben verbraucht und der Plan enthaelt nichts, waeren
    // sonst Tab, Eintraege und Kontingent-Karte samt Kaufhinweis verschwunden.
    var strategyHistory = Array.isArray(results[2]) && results[2].length > 0;
    var aufbauHistory   = results[0].length > 0;
    if ((strategyHistory && !state.hasStrategyHistory) || (aufbauHistory && !state.hasAufbauHistory)) {
      state.hasStrategyHistory = state.hasStrategyHistory || strategyHistory;
      state.hasAufbauHistory   = state.hasAufbauHistory   || aufbauHistory;
      state.hasStrategyAccess  = state.hasStrategyAccess  || state.hasStrategyHistory;
      state.hasAufbauAccess    = state.hasAufbauAccess    || state.hasAufbauHistory;
      applyTabVisibility();
      refreshCredits();
    }
    // WHY strategyLoadFailed separat: null (Fetch-Fehler) und [] (echt keine
    // Sessions) sehen nach "|| []" gleich aus - ohne das Flag wuerde ein
    // API-Fehler im Strategien-Tab faelschlich als "Noch keine Content-
    // Strategie erstellt" angezeigt statt als Fehlermeldung.
    state.strategyLoadFailed = state.hasStrategyAccess && results[2] === null;
    state.strategySessions   = results[2] || [];
    var strategyItems = state.hasStrategyAccess ? buildStrategyActivityItems(CONFIG.RECENT_ACTIVITY_LIMIT) : [];
    state.recentOtherItems = [aufbauItems, agentItems, strategyItems];
    var merged = mergeActivityItems([analyseItems, aufbauItems, agentItems, strategyItems], CONFIG.RECENT_ACTIVITY_LIMIT);
    renderRecentActivity(merged);
    // Strategien-Tab kann jetzt (falls sichtbar) direkt aus dem Cache rendern -
    // renderStrategyTabFromCache() ist ein No-Op, solange der Tab noch nicht
    // im DOM sichtbar ist (Panel-Wechsel per switchTab() zeigt es dann einfach an).
    if (state.hasStrategyAccess) renderStrategyTabFromCache();
  }

  // -- UI: Loading / Empty / Error States -----------------------------------------

  var CVZ_SPINNER_SVG =
    '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="52" viewBox="0 0 100 100" fill="none">' +
      '<defs><style>' +
        '.cvz-c-group{animation:cvz-spin 1.4s cubic-bezier(0.4,0,0.6,1) infinite}' +
        '.cvz-c-glow{animation:cvz-pulse 1.4s ease-in-out infinite}' +
      '</style>' +
      '<filter id="cvz-glow" x="-30%" y="-30%" width="160%" height="160%">' +
        '<feGaussianBlur stdDeviation="3.5" result="blur"/>' +
        '<feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>' +
      '</filter></defs>' +
      '<circle class="cvz-c-glow" cx="50" cy="50" r="44" stroke="#4fd1c5" stroke-width="1.5" stroke-dasharray="180 96" stroke-linecap="round" opacity="0.25"/>' +
      '<g class="cvz-c-group" filter="url(#cvz-glow)">' +
        '<path d="M 78 28 A 36 36 0 1 0 78 72" stroke="#4fd1c5" stroke-width="10" stroke-linecap="butt" fill="none" opacity="0.9"/>' +
        '<polygon points="76,20 85,28 76,28" fill="#4fd1c5" opacity="0.95"/>' +
        '<polygon points="76,80 85,72 76,72" fill="#38b2a8" opacity="0.85"/>' +
        '<path d="M 74 31 A 30 30 0 1 0 74 69" stroke="#7ee8e0" stroke-width="3" stroke-linecap="round" fill="none" opacity="0.35"/>' +
      '</g>' +
    '</svg>';

  var CVZ_DOTS_LOADER =
    '<div id="cvz-dots-loader" style="display:flex;flex-direction:column;align-items:center;justify-content:center;padding:40px 20px;">' +
      '<svg xmlns="http://www.w3.org/2000/svg" width="52" height="16" viewBox="0 0 80 20" fill="none">' +
        '<defs><style>' +
          '@keyframes cvz-dot{0%,80%,100%{transform:scale(0.6);opacity:0.3}40%{transform:scale(1);opacity:1}}' +
          '.cvzd1{animation:cvz-dot 1.2s ease-in-out 0s infinite;transform-origin:10px 10px}' +
          '.cvzd2{animation:cvz-dot 1.2s ease-in-out 0.2s infinite;transform-origin:40px 10px}' +
          '.cvzd3{animation:cvz-dot 1.2s ease-in-out 0.4s infinite;transform-origin:70px 10px}' +
        '</style>' +
        '<filter id="cvz-df"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>' +
        '</defs>' +
        '<g filter="url(#cvz-df)">' +
          '<circle class="cvzd1" cx="10" cy="10" r="7" fill="#4fd1c5"/>' +
          '<circle class="cvzd2" cx="40" cy="10" r="7" fill="#4fd1c5"/>' +
          '<circle class="cvzd3" cx="70" cy="10" r="7" fill="#4fd1c5"/>' +
        '</g>' +
      '</svg>' +
    '</div>';

  function showAnalysesLoading() {
    if (!state.container) return;
    state.container.innerHTML =
      '<div class="cvz-a-loading">' + CVZ_SPINNER_SVG + '<p>Lade Dashboard...</p></div>';
  }

  function showNoUserMessage() {
    if (!state.container) return;
    state.container.innerHTML =
      '<div class="cvz-a-body-error">' +
        '<p style="font-weight:600;margin-bottom:8px;">Account nicht gefunden</p>' +
        '<p class="cvz-a-error-sub">Bitte melde dich erneut an oder kontaktiere den Support.</p>' +
      '</div>';
  }

  function showEmptyState() {
    if (!state.container) return;
    // v10: gleicher Leer-Zustand wie bei den Aufbau-Projekten (cvz-p-empty + Button)
    state.container.innerHTML =
      '<div class="cvz-p-empty">' +
        '<p style="margin:0 0 20px;">Noch keine Analysen vorhanden.</p>' +
        '<a class="cvz-p-new-btn" data-cvz-tool="analyse" href="' + CONFIG.NEW_ANALYSIS_URL + '">Erste Analyse starten</a>' +
      '</div>';
  }

  function showDotsLoader() {
    if (!state.container || document.getElementById('cvz-dots-loader')) return;
    Array.prototype.forEach.call(state.container.querySelectorAll('.cvz-p-row'), function (r) { r.style.opacity = '0.4'; });
    state.container.insertAdjacentHTML('afterbegin', CVZ_DOTS_LOADER);
  }

  function hideDotsLoader() {
    var loader = document.getElementById('cvz-dots-loader');
    if (loader) loader.remove();
    if (state.container) {
      Array.prototype.forEach.call(state.container.querySelectorAll('.cvz-p-row'), function (r) { r.style.opacity = ''; });
    }
  }

  // -- Data load & render -----------------------------------------------------

  async function loadAndRenderAnalyses(keepPage) {
    if (!state.container || !state.memberstackId) { showEmptyState(); return; }
    if (keepPage) showDotsLoader();

    var data           = await fetchAnalysesForMember(state.memberstackId);
    state.analysesData = data || [];
    state.totalPages   = Math.max(1, Math.ceil(state.analysesData.length / CONFIG.PAGE_SIZE));

    hideDotsLoader();

    if (!state.analysesData.length) { showEmptyState(); updatePaginationInfo(); return; }
    state.currentPage = keepPage ? Math.min(state.currentPage, state.totalPages) : 1;
    renderAnalysesPage(state.currentPage);
  }

  // -- PDF download -----------------------------------------------------------

  async function triggerBlobDownload(url, fileName) {
    var res = await fetch(url);

    if (!res.ok) {
      var errText = await res.text();
      throw new Error('Download fehlgeschlagen (' + res.status + '): ' + errText.slice(0, 200));
    }

    // Storage liefert bei Fehlern JSON statt PDF - abfangen bevor es als .pdf landet
    var contentType = res.headers.get('content-type') || '';
    if (contentType.indexOf('application/json') !== -1) {
      var body = await res.text();
      throw new Error('Unerwartete Antwort: ' + body.slice(0, 200));
    }

    var blob    = await res.blob();
    var blobUrl = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href     = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(function () { URL.revokeObjectURL(blobUrl); }, 5000);
  }

  async function handleReportDownload(btn, analysisId) {
    if (!state.supabaseUserId) return;
    var analysis = state.analysesData.find(function (a) { return a.id === analysisId; });
    if (!analysis || !canAccessPdf(analysis)) return;

    var isAgency = (state.licenseType || '').toLowerCase() === 'agency';
    btn.classList.add('cvz-a-loading-btn');
    btn.title = 'Wird generiert...';

    try {
      var domain = 'report', datetime = '';
      try {
        domain   = new URL(analysis.landing_page_url).hostname.replace('www.', '');
        var d    = new Date(analysis.created_at);
        datetime = '-' + d.toISOString().slice(0, 10) + '-' + d.toISOString().slice(11, 16).replace(':', '-');
      } catch (e) {}

      var ext      = isAgency ? 'docx' : 'pdf';
      var fileName = 'convertlyze-' + domain + datetime + '.' + ext;

      // v12.1: signiertes Memberstack-Token frisch holen (ein lange offener Tab hat sonst ein
      // abgelaufenes). Die neue Version von generate-pdf-report prueft es serverseitig und
      // ignoriert den Header x-memberstack-id, der deshalb nicht mehr gesendet wird.
      var memberToken = state.memberToken;
      try {
        var freshToken = await window.$memberstackDom.getMemberCookie();
        if (freshToken) memberToken = freshToken;
      } catch (e) {}

      var response = await fetch(
        CONFIG.generateReportUrl,
        {
          method:  'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            userId:            state.supabaseUserId,
            analysisId:        analysisId,
            type:              isAgency ? 'word' : 'pdf',
            memberstack_token: memberToken,
          }),
        }
      );
      if (!response.ok) {
        var errBody = await response.json();
        var err = new Error(errBody.error || 'Generierung fehlgeschlagen');
        err.code = errBody.code;
        throw err;
      }

      var downloadUrl = (await response.json()).downloadUrl;

      await triggerBlobDownload(downloadUrl, fileName);
      btn.classList.remove('cvz-a-loading-btn');
      btn.title = 'Report herunterladen';

    } catch (err) {
      console.error('[CVZ] Report-Download Fehler:', err);
      btn.classList.remove('cvz-a-loading-btn');
      // WHY code statt Text-Match: err.code kommt direkt aus der Edge
      // Function (PLAN_RESTRICTED) - stabil gegen spaetere Aenderungen am
      // Fehlertext. Gleiche Logik wie in report.js.
      var isPlanError = err.code === 'PLAN_RESTRICTED';
      btn.title = isPlanError ? 'Nur mit bezahltem Plan verfügbar' : 'Fehler - erneut versuchen';
      btn.style.backgroundColor = '#3a1a1e';
      setTimeout(function () { btn.style.backgroundColor = ''; }, 2500);
    }
  }

  // -- Realtime + Polling -----------------------------------------------------

  // WHY Polling als Fallback: Supabase Realtime kann bei Verbindungsproblemen
  // ausfallen. Polling alle 10s stellt sicher dass Status-Updates ankommen.
  function hasProcessingAnalyses() {
    return state.analysesData.some(function (a) { return analysisPhase(a.status) === 'running'; });
  }

  async function silentRefresh() {
    if (!state.memberstackId) return;
    var freshData = await fetchAnalysesForMember(state.memberstackId);
    if (!freshData) return;

    var changed = false;
    // NEU (v11): merkt sich, ob eine Analyse abgeschlossen wurde oder fehlgeschlagen ist.
    // Dann haben sich Verbrauch/Reservierung geaendert und die Karten muessen neu geladen werden.
    var creditsAffected = false;
    freshData.forEach(function (fresh) {
      var idx = state.analysesData.findIndex(function (a) { return a.id === fresh.id; });
      if (idx === -1) {
        state.analysesData.unshift(fresh);
        changed = true;
        creditsAffected = true;
        return;
      }
      if (state.analysesData[idx].status === fresh.status) return;

      state.analysesData[idx] = fresh;
      changed = true;
      // v12.3: "failed" und "error" gleich behandeln (vorher wurde bei "failed" die Zeile nicht neu gebaut)
      var finished = fresh.status === 'completed' || analysisPhase(fresh.status) === 'failed';
      if (finished) creditsAffected = true;

      var row = state.container
        ? state.container.querySelector('[data-analysis-id="' + fresh.id + '"]')
        : null;
      if (!row) return;

      var badge   = row.querySelector('.cvz-p-badge');
      var newInfo = STATUS_STYLES[fresh.status] || STATUS_STYLES.completed;
      if (badge) {
        badge.textContent = newInfo.text;
        badge.style.color = newInfo.color;
      }
      // Bei Abschluss oder Fehler: Row neu aufbauen um Buttons zu aktivieren
      if (finished) {
        var newRow = createAnalysisRow(fresh);
        row.parentNode.replaceChild(newRow, row);
      }
    });

    if (changed) {
      state.totalPages = Math.max(1, Math.ceil(state.analysesData.length / CONFIG.PAGE_SIZE));
      updatePaginationInfo();
      rerenderRecentActivity();
    }
    if (creditsAffected) refreshCredits();
    if (!hasProcessingAnalyses()) stopPolling();
  }

  function startPolling() {
    stopPolling();
    if (!hasProcessingAnalyses()) return;
    state.pollingTimer = setInterval(silentRefresh, CONFIG.POLL_INTERVAL_MS);
  }

  function stopPolling() {
    if (state.pollingTimer) { clearInterval(state.pollingTimer); state.pollingTimer = null; }
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopPolling();
    } else {
      // NEU (v10): Karten/Kontingent mit frischen User-Daten aktualisieren
      refreshCredits();
      if (hasProcessingAnalyses()) silentRefresh().then(startPolling);
    }
  });


  // -- Init -------------------------------------------------------------------

  async function initDashboard() {
    try {
      var ready = await waitForDependencies();
      if (!ready) return;

      var appRoot = document.getElementById('cvz-dashboard-app');
      if (!appRoot) {
        console.error('[CVZ] #cvz-dashboard-app nicht im DOM gefunden - Webflow-Container fehlt.');
        return;
      }
      buildDashboardShell(appRoot);

      var memberstackId = null;
      try {
        var member    = await window.$memberstackDom.getCurrentMember();
        memberstackId = (member && member.data && member.data.id) ? member.data.id : null;
        // Echtes, signiertes JWT fuer die Node/Railway-API (Content-Strategie-
        // und Aufbau-Tab) - siehe SICHERHEITS-FIX-Kommentar bei
        // fetchPageProjects/fetchContentStrategySessions weiter oben. Wird
        // hier unconditional geholt (wie im bisherigen page-projects-
        // embed.html), auch wenn der User am Ende gar keinen der beiden
        // Tabs sieht - guenstiger lokaler SDK-Call, kein Grund fuer
        // bedingte Sonderlogik an dieser Stelle.
        state.memberToken = await window.$memberstackDom.getMemberCookie();
      } catch (e) {
        console.error('[CVZ] Memberstack Fehler:', e);
      }
      if (!memberstackId) {
        showNoUserMessage();
        document.body.classList.add('content-loaded');
        return;
      }
      state.memberstackId = memberstackId;

      // Checkout aus sessionStorage (Preis-Auswahl vor Login/Registrierung):
      // Wenn ein Plan gewaehlt wurde, wird der Stripe-Checkout hier sofort ausgeloest,
      // bevor der Rest des Dashboards ueberhaupt sichtbar wird.
      var savedPlan       = sessionStorage.getItem('selected_plan');
      var savedBilling    = sessionStorage.getItem('selected_billing') || 'monthly';
      var checkoutPriceId = (savedPlan && CONFIG.CHECKOUT_PRICE_IDS[savedPlan]) ? CONFIG.CHECKOUT_PRICE_IDS[savedPlan][savedBilling] : null;
      sessionStorage.removeItem('selected_plan');
      sessionStorage.removeItem('selected_billing');

      if (checkoutPriceId && window.cvzKasse && window.cvzKasse.aktivFuer(checkoutPriceId)) {
        window.cvzKasse.kaufen(checkoutPriceId)
          .catch(function (e) { console.error('[CVZ] Checkout error:', e); document.documentElement.style.visibility = 'visible'; });
        return;
      }

      if (checkoutPriceId) {
        window.$memberstackDom.purchasePlansWithCheckout({
          priceId:    checkoutPriceId,
          // GEAENDERT (12.11.2026): checkout/plan/billing fuer das purchase-Tracking (Site-Footer-Script)
          successUrl: window.location.origin + '/member/dashboard?purchase=success&checkout=success'
            + '&plan=' + encodeURIComponent(savedPlan)
            + '&billing=' + encodeURIComponent(savedBilling),
        }).catch(function () { document.documentElement.style.visibility = 'visible'; });
        return;
      }

      document.documentElement.style.visibility = 'visible';

      // -- Purchase Success Modal --------------------------------------------
      var isPurchaseSuccess = getParam('purchase') === 'success';
      if (isPurchaseSuccess) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      var currentUser = await fetchUser(memberstackId, 1) || await fetchUser(memberstackId, 5);
      if (!currentUser) {
        showNoUserMessage();
        document.body.classList.add('content-loaded');
        return;
      }

      state.supabaseUserId = currentUser.id;
      state.licenseType    = (currentUser._billingUser || currentUser).license_type || '';
      state.hasPdfAccess   = checkPdfAccess(currentUser);

      if (isPurchaseSuccess) {
        showPurchaseSuccessModal(state.licenseType);
      }

      // Team-Invite annehmen (Cookie wird nach wie vor unterstuetzt, auch wenn
      // das Team-Modal selbst jetzt auf der Einstellungen-Seite lebt)
      var pendingInvite = getCookie('cvz_invite');
      if (pendingInvite) {
        try {
          // v12.1: signiertes Memberstack-Token mitsenden. Die neue Version von accept-team-invite
          // leitet die Member-ID daraus ab. memberstack_id bleibt fuer die Uebergangszeit im Body,
          // bis die neue Funktion live ist, und kann danach entfernt werden.
          var inviteRes  = await fetch(CONFIG.SUPABASE_URL + '/functions/v1/accept-team-invite', {
            method:  'POST',
            headers: { 'Content-Type': 'application/json', 'apikey': CONFIG.SUPABASE_ANON },
            body:    JSON.stringify({
              token:             pendingInvite,
              memberstack_token: state.memberToken,
              memberstack_id:    memberstackId,
            }),
          });
          var inviteData = await inviteRes.json();
          if (inviteData.success) {
            deleteCookie('cvz_invite');
            currentUser = await fetchUser(memberstackId, 1) || currentUser;
          } else {
            console.warn('[CVZ] Team-Invite fehlgeschlagen:', inviteData.error);
            deleteCookie('cvz_invite');
          }
        } catch (e) {
          console.error('[CVZ] Team-Invite Fehler:', e);
        }
      }

      // NEU (v11): Team-Mitglied ohne ladbare Owner-Daten -> Fehlermeldung statt falscher Zahlen
      // aus der Member-Zeile (siehe Kommentar bei fetchUser).
      if (currentUser.owner_user_id && !currentUser._billingUser) {
        console.error('[CVZ] Owner-Daten fehlen fuer Team-Mitglied, Dashboard wird nicht angezeigt.');
        showTeamDataError();
        document.body.classList.add('content-loaded');
        return;
      }
      // Plan-Daten aus dem (ggf. neu geladenen) User uebernehmen
      state.licenseType  = (currentUser._billingUser || currentUser).license_type || '';
      state.hasPdfAccess = checkPdfAccess(currentUser);

      // Credit-Reset
      if (await triggerCreditResetIfPaid(currentUser)) {
        currentUser = await fetchUser(memberstackId, 1) || currentUser;
      }

      // Aufbau-Sessions-Kontingent des Plans laden
      var sessionsLimit        = await fetchPlanSessionsLimit(state.licenseType);
      var contentStrategyLimit = await fetchPlanContentStrategyLimit(state.licenseType);
      // -- Zugriffsrechte fuer die Tabs ---------------------------------------
      // WICHTIG (bitte vor dem Live-Schalten prüfen): content_strategy_sessions_limit
      // wurde per Migration (content_strategy_plan_limit.sql) initial fuer JEDEN
      // Plan mit dem Wert von page_agent_sessions_limit vorbefuellt - das war nur
      // ein Platzhalter. Solange das in Supabase (Tabelle plans) nicht pro Plan
      // korrigiert ist (0 fuer Free/Starter/Beta, >0 fuer Pro/Enterprise), zeigt
      // dieses Gating faelschlich den Strategien-Tab auch fuer Plaene, die laut
      // Chat-Vorgabe ("ohne Pay-per-Use-Strategie oder Pro oder Enterprise Plan
      // sollen die Strategien gar nicht angezeigt werden") keinen Zugriff haben
      // sollen. War schon im letzten Deployment-Hinweis dokumentiert, hier nochmal
      // explizit, weil es jetzt direkt die Tab-Sichtbarkeit steuert.
      var ppuStrategyCredits = Math.round(Number(currentUser.ppu_strategy_credits || 0));
      state.hasStrategyAccess = contentStrategyLimit > 0 || ppuStrategyCredits > 0;
      // Gleiches Muster wie die bestehenden Aufbau-Stat-Karten (showAufbauCards
      // in renderStatCards) - Free-Plan hat hier laut bestehendem Code z.B. 1
      // kostenlose Aufbau-Session, daher limit-basiert statt hart auf
      // Plan-Namen geprueft.
      var ppuAufbauCredits = Math.round(Number(currentUser.ppu_aufbau_credits || 0));
      state.hasAufbauAccess = sessionsLimit > 0 || ppuAufbauCredits > 0;
      applyTabVisibility();
      // NEU (v10): Tracker-Nutzung nur abfragen, wenn ueberhaupt Topics vorhanden sind.
      var trackerBu    = currentUser._billingUser || currentUser;
      var activeTopics = trackerNeedsUsage(trackerBu)
        ? await fetchTrackerQuota(currentUser.id)
        : null;
      state.sessionsLimit        = sessionsLimit;
      state.contentStrategyLimit = contentStrategyLimit;
      renderStatCards(currentUser, sessionsLimit, contentStrategyLimit, activeTopics);
      state.limitsLoaded = true;
      await loadAndRenderAnalyses(false);
      // "Zuletzt aktiv" erst NACH loadAndRenderAnalyses(), weil
      // buildAnalyseActivityItems() auf state.analysesData zugreift.
      // Laedt (bei hasStrategyAccess) gleich auch die Content-Strategie-Sessions
      // mit und befuellt damit sowohl "Zuletzt aktiv" als auch den Strategien-Tab.
      await loadRecentActivity(currentUser.id);
      startPolling();

      document.body.classList.add('content-loaded');

    } catch (err) {
      console.error('[CVZ] Dashboard-Fehler:', err);
      document.body.classList.add('content-loaded');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initDashboard);
  } else {
    initDashboard();
  }

})();
