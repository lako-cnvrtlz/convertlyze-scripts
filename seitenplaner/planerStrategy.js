/*
 * Seitenplaner: Start aus der Content-Strategie
 *
 * Zweck: Wird der Planer mit "?strategy=<Kennung>" geöffnet, zeigt er das Topic zu dieser
 * Strategie. Gibt es noch keines, holt er den Bericht und legt es an, unter dem Unternehmen mit
 * der Domain der Strategie. Vorher wartet er, bis der Stand aus dem Konto geladen ist, damit
 * kein zweites Topic entsteht. Ob ein Bericht abgerufen werden darf, entscheidet allein der Server.
 * Einbindung: nach planerCore.js, planerCompanies.js und planerImport.js, vor planerApp.js.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_STRATEGY
 */
(function () {
  'use strict';
  if (window._cvlyPlannerStrategyInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var U = window.CVZ_PLANNER_COMPANIES;
  var I = window.CVZ_PLANNER_IMPORT;
  if (!C || !U || !I) return;
  window._cvlyPlannerStrategyInit = true;

  var REPORTS_PATH = '/api/planner/reports/';
  var PARAM = 'strategy';
  var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

  var TEXTS = {
    wartet: 'Das Topic zur Strategie wird geöffnet, sobald oben gewählt ist, welcher Stand gilt.',
    laedt: 'Das Topic zur Strategie wird vorbereitet.',
    geoeffnet: 'Das Topic zu dieser Strategie ist geöffnet.',
    angelegt: 'Topic aus der Strategie angelegt. Die Briefings sind noch leer.',
    offline: 'Dein Konto ist gerade nicht erreichbar. Lade die Seite neu, damit das Topic nicht doppelt angelegt wird.',
    nicht_erreichbar: 'Der Bericht ist gerade nicht erreichbar. Lade die Seite neu.',
    nicht_gefunden: 'Dieser Bericht ist für dich nicht verfügbar.',
    nicht_fertig: 'Dieser Bericht ist noch nicht fertig.',
    keine_seiten: 'Der Bericht enthält keine geplanten Seiten, deshalb wurde kein Topic angelegt.',
    limit: 'Der Bericht ist zu groß für ein Topic: Es sind höchstens 60 Seiten und 150 Links möglich. Dein Stand wurde nicht verändert.',
    zu_gross: 'Mit diesem Topic wäre dein Stand größer als 1 MB. Entferne vorher Inhalte oder sichere sie. Dein Stand wurde nicht verändert.',
    format: 'Der Bericht konnte nicht übernommen werden. Dein Stand wurde nicht verändert.'
  };

  /* "https://www.Beispiel.de/seite" und "beispiel.de" sind dieselbe Domain. */
  function domainKey(v) {
    return String(v || '').trim().toLowerCase().replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').split(/[/?#]/)[0];
  }

  /* Sucht das Unternehmen zur Domain in der Kopie des Standes und legt es sonst an. */
  function companyFor(stand, domain) {
    var key = domainKey(domain);
    if (!key) return stand.unternehmen[0].id;
    for (var i = 0; i < stand.unternehmen.length; i++) if (domainKey(stand.unternehmen[i].domain) === key) return stand.unternehmen[i].id;
    var first = stand.unternehmen[0];
    /* Ein noch unbenutztes Unternehmen bekommt die Domain, statt leer daneben stehen zu bleiben. */
    if (stand.unternehmen.length === 1 && !first.name && !first.domain && !stand.topics.length) { first.domain = key; return first.id; }
    var added = U.addCompany(stand, { domain: key });
    return added.ok ? added.company.id : null;
  }

  function topicOf(stand, id) {
    for (var i = 0; i < stand.topics.length; i++) if (stand.topics[i].strategie_id === id) return stand.topics[i];
    return null;
  }

  function strategyId(win) {
    var m = new RegExp('[?&]' + PARAM + '=([^&#]*)').exec(win.location.search);
    var id = m ? m[1] : '';
    return UUID.test(id) ? id.toLowerCase() : '';
  }

  /* Ohne die Kennung in der Adresse legt ein Neuladen ein gelöschtes Topic nicht wieder an. */
  function cleanAddress(win) {
    var rest = win.location.search.slice(1).split('&').filter(function (part) { return part && part.indexOf(PARAM + '=') !== 0; }).join('&');
    win.history.replaceState(null, '', win.location.pathname + (rest ? '?' + rest : '') + win.location.hash);
  }

  /* Wartet, bis klar ist, welcher Stand gilt. Bei einer offenen Wahl bleibt der Hinweis stehen. */
  function accountReady(cloud, say) {
    if (!cloud) return Promise.resolve(true);
    return new Promise(function (resolve) {
      var done = false;
      function check(st) {
        if (done) return;
        if (st.phase === 'start' || st.phase === 'laedt') return;
        if (st.phase === 'konflikt' || st.phase === 'uebernahme') { say(TEXTS.wartet); return; }
        done = true;
        resolve(st.phase !== 'offline');
      }
      cloud.subscribe(check);
      check(cloud.state());
    });
  }

  async function load(opts, id) {
    try {
      var token = await opts.getToken();
      if (!token) return { error: 'nicht_erreichbar' };
      var res = await opts.fetchImpl((opts.apiBase || '') + REPORTS_PATH + encodeURIComponent(id), { method: 'GET', headers: { Authorization: 'Bearer ' + token } });
      var body = await res.json().catch(function () { return null; });
      if (res.ok && body) return { report: body };
      if (res.status === 404) return { error: 'nicht_gefunden' };
      if (res.status === 409) return { error: 'nicht_fertig' };
      if (res.status === 422) return { error: 'keine_seiten' };
      return { error: 'nicht_erreichbar' };
    } catch (e) { return { error: 'nicht_erreichbar' }; }
  }

  async function run(opts) {
    var win = opts.win || window;
    var api = opts.api;
    var id = strategyId(win);
    if (!id || !api) return;
    function say(text) { if (opts.notice) opts.notice.textContent = text; }
    function finish(text) { say(text); cleanAddress(win); }

    say(TEXTS.laedt);
    if (!(await accountReady(opts.cloud, say))) { say(TEXTS.offline); return; }

    var existing = topicOf(api.getStand(), id);
    if (existing) { api.openTopic(existing.id); finish(TEXTS.geoeffnet); return; }

    say(TEXTS.laedt);
    var r = await load(opts, id);
    if (r.error) { if (r.error === 'nicht_erreichbar') say(TEXTS[r.error]); else finish(TEXTS[r.error]); return; }

    var copy = JSON.parse(JSON.stringify(api.getStand()));
    var companyId = companyFor(copy, r.report.domain);
    if (!companyId) { finish(TEXTS.zu_gross); return; }
    var built = I.build(copy, r.report, companyId, id);
    if (!built.ok) { finish(TEXTS[built.grund] || TEXTS.format); return; }
    api.openTopic(built.topicId, built.stand);
    finish(TEXTS.angelegt);
  }

  window.CVZ_PLANNER_STRATEGY = { run: run, domainKey: domainKey };
})();
