/*
 * Seitenplaner: Start auf der Webflow-Seite
 *
 * Zweck: Wartet auf Memberstack, prüft, ob jemand angemeldet ist, und zeigt dann den Planer
 * oder die Gästeansicht. Meldet dem Backend einmal je Öffnen, dass der Planer geöffnet wurde
 * (nur Messung, ohne Inhalte, Fehler bleiben still).
 * Einbindung: als letztes Skript, nach planerFields, planerCore, planerStore, planerTexts,
 * planerExample, planerHandover, planerLive, planerBriefing, planerCompanies, planerCloud, planerCloudUi, planerImport, planerImportUi, planerStrategy und planerUi (je per jsDelivr mit Commit-Hash).
 * Benötigte Webflow-Elemente: ein leerer Container mit der ID cvz-planner-root.
 * Das Token-Holen folgt der Variante aus portal-button.js (bis es ein gemeinsames Modul gibt).
 */
(function () {
  'use strict';
  if (window._cvlyPlannerAppInit) return;
  window._cvlyPlannerAppInit = true;

  var API_BASE = 'https://convertlyze-agent-api-production.up.railway.app';
  var OPENED_PATH = '/api/planner/opened';
  var ROOT_ID = 'cvz-planner-root';
  var REGISTER_HREF = '/register';
  var LOGIN_HREF = '/login';
  var WAIT_MS = 300;
  var ATTEMPTS = 30;

  function wait(ms) { return new Promise(function (resolve) { setTimeout(resolve, ms); }); }

  /* Memberstack lädt nach dem Seitenstart nach, deshalb wird kurz gewartet statt sofort aufgegeben. */
  async function waitForMemberstack(ms, attempts) {
    for (var i = 0; i < attempts; i++) {
      if (window.$memberstackDom) return window.$memberstackDom;
      await wait(ms);
    }
    return window.$memberstackDom || null;
  }

  async function getMemberToken(ms) {
    try { return await ms.getMemberCookie(); } catch (e) { return null; }
  }

  /* Messaufruf: Fehler und Ablehnung bleiben still, der Planer arbeitet auch ohne ihn. */
  async function reportOpened(ms, fetchImpl) {
    try {
      var token = await getMemberToken(ms);
      if (!token) return;
      await fetchImpl(API_BASE + OPENED_PATH, { method: 'POST', headers: { Authorization: 'Bearer ' + token } });
    } catch (e) { /* bewusst still */ }
  }

  function showMessage(root, text) {
    root.textContent = '';
    var p = document.createElement('p');
    p.setAttribute('role', 'alert');
    p.textContent = text;
    root.appendChild(p);
  }

  async function start(opts) {
    opts = opts || {};
    var root = opts.root;
    if (!root) return { state: 'kein_container' };
    var ui = window.CVZ_PLANNER_UI;
    if (!ui || typeof ui.mount !== 'function' || typeof ui.renderGuest !== 'function' || !window.CVZ_PLANNER_STORE) {
      showMessage(root, 'Der Seitenplaner wurde nicht geladen. Lade die Seite bitte neu.');
      return { state: 'fehler' };
    }
    var ms = await waitForMemberstack(opts.waitMs || WAIT_MS, opts.attempts || ATTEMPTS);
    var memberId = null;
    if (ms) {
      try {
        var member = await ms.getCurrentMember();
        memberId = member && member.data && member.data.id ? member.data.id : null;
      } catch (e) { memberId = null; }
    }
    if (!memberId) {
      ui.renderGuest(root, { registerHref: REGISTER_HREF, loginHref: LOGIN_HREF });
      return { state: 'guest' };
    }
    root.textContent = '';
    var fetchImpl = opts.fetchImpl || function (url, init) { return window.fetch(url, init); };
    var storage = window.CVZ_PLANNER_STORE.browserStorage();
    /* Speichern im Konto ist Zusatz: fehlt das Skript, bleibt der Planer lokal. */
    var cloud = window.CVZ_PLANNER_CLOUD ? window.CVZ_PLANNER_CLOUD.create({ apiBase: API_BASE, getToken: function () { return getMemberToken(ms); }, fetchImpl: fetchImpl, storage: storage, memberId: memberId }) : null;
    /* Die Übernahme aus der Content-Strategie ist Zusatz: fehlt das Skript, bleibt der Planer ohne sie nutzbar. */
    var importer = window.CVZ_PLANNER_IMPORT ? window.CVZ_PLANNER_IMPORT.create({ apiBase: API_BASE, getToken: function () { return getMemberToken(ms); }, fetchImpl: fetchImpl }) : null;
    /* Meldungen zum Start aus der Strategie. Die Zeile ist leer, wenn der Planer direkt geöffnet wird. */
    var notice = document.createElement('p');
    notice.setAttribute('role', 'status');
    notice.className = 'cvz-pl-muted';
    /* Weg in den Aufbau: fehlt das Skript, bleibt der Planer ohne den Knopf nutzbar. */
    if (window.CVZ_PLANNER_HANDOVER) window.CVZ_PLANNER_HANDOVER.init({ apiBase: API_BASE, getToken: function () { return getMemberToken(ms); }, fetchImpl: fetchImpl, memberId: memberId });
    var api = ui.mount(root, { memberId: memberId, storage: storage, cloud: cloud, importer: importer, notice: notice });
    /* Läuft nebenher: Bei zwei verschiedenen Ständen wartet der Start auf die Wahl. */
    if (window.CVZ_PLANNER_STRATEGY) window.CVZ_PLANNER_STRATEGY.run({ api: api, cloud: cloud, apiBase: API_BASE, getToken: function () { return getMemberToken(ms); }, fetchImpl: fetchImpl, notice: notice });
    await reportOpened(ms, fetchImpl);
    return { state: 'member' };
  }

  window.CVZ_PLANNER_APP = { start: start };

  function auto() {
    var root = document.getElementById(ROOT_ID);
    if (root) start({ root: root });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', auto);
  else auto();
})();
