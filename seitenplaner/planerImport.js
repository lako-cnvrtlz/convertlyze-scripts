/*
 * Seitenplaner: Übernahme aus der Content-Strategie (Logik ohne Oberfläche)
 *
 * Zweck: Holt die fertigen Berichte des eigenen Teams und legt aus einem gewählten Bericht ein
 * neues Topic an: Seiten mit Typ und Phase, Unterseiten, Links mit Ankertext und Grund. Das
 * Briefing bleibt leer, nur der Titel wird gesetzt. Bestehende Topics werden nie verändert. Der
 * Aufbau geschieht auf einer Kopie des Standes und wird erst nach der Prüfung übernommen. Ob ein
 * Bericht abgerufen werden darf, entscheidet allein der Server.
 * Einbindung: nach planerCore.js und planerLinks.js, vor planerUi.js. planerApp.js erzeugt den Ablauf.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_IMPORT
 */
(function () {
  'use strict';
  if (window._cvlyPlannerImportInit) return;
  var C = window.CVZ_PLANNER_CORE;
  var L = window.CVZ_PLANNER_LINKS;
  if (!C || !L) return;
  window._cvlyPlannerImportInit = true;

  var REPORTS_PATH = '/api/planner/reports';
  var FALLBACK_NAME = 'Content-Strategie';
  var NO_TYPE_NAME = 'Ohne Typ';
  var NAME_MAX = 60;

  /* Berichtstyp zu Planer-Typ, wie in der Spec festgelegt. Alles andere wird ein eigener Typ. */
  var TYPE_MAP = {
    conversion_landingpage: 'conversion',
    pillar_page: 'pillar',
    comparison: 'vergleich',
    topic_coverage: 'ratgeber',
    use_case: 'fallstudie'
  };
  /* Namen der eigenen Typen wie in der Content-Strategie. */
  var CUSTOM_NAMES = {
    pricing_roi: 'Preise/ROI',
    calculator_tool: 'Rechner/Tool',
    template_download: 'Vorlage/Download',
    review: 'Test/Review',
    integration: 'Integration'
  };
  var PHASE_MAP = { exploration: 'erforschung', evaluation: 'bewertung', comparison: 'vergleich', decision: 'entscheidung' };

  function has(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function isObj(v) { return v !== null && typeof v === 'object' && !Array.isArray(v); }
  function isStr(v) { return typeof v === 'string'; }
  function fail(grund) { return { ok: false, grund: grund }; }

  function dateText(iso) {
    if (!isStr(iso)) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    try { return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Berlin' }); } catch (e) { return ''; }
  }

  function topicName(report) {
    var base = isStr(report.thema) && report.thema.trim() ? report.thema.trim() : FALLBACK_NAME;
    var d = dateText(report.erstellt_am);
    return d ? base + ' (Strategie vom ' + d + ')' : base;
  }

  /* Gibt die Kennung des Planer-Typs zurück, legt bei Bedarf einen eigenen Typ ohne Felder an und nutzt vorhandene gleichen Namens wieder. */
  function typeFor(copy, berichtstyp) {
    var raw = isStr(berichtstyp) ? berichtstyp.trim() : '';
    if (has(TYPE_MAP, raw)) return TYPE_MAP[raw];
    var name = has(CUSTOM_NAMES, raw) ? CUSTOM_NAMES[raw] : (raw ? raw.slice(0, NAME_MAX) : NO_TYPE_NAME);
    for (var i = 0; i < copy.eigene_typen.length; i++) if (copy.eigene_typen[i].name === name) return copy.eigene_typen[i].id;
    var r = C.addCustomType(copy, { name: name, fields: [] });
    return r.ok ? r.type.id : null;
  }

  /* Baut aus Stand und Bericht einen neuen Stand mit zusätzlichem Topic. Der übergebene Stand bleibt unverändert.
     Topic und Seiten merken sich Strategie und Berichtsnummer, damit kein zweites Topic entsteht. */
  function build(stand, report, companyId, strategyId) {
    if (!isObj(report) || !Array.isArray(report.seiten)) return fail('format');
    if (report.seiten.length === 0) return fail('keine_seiten');
    var links = Array.isArray(report.links) ? report.links : [];
    if (report.seiten.length > C.LIMITS.pagesPerTopic || links.length > C.LIMITS.linksPerTopic) return fail('limit');

    var byRef = {};
    for (var i = 0; i < report.seiten.length; i++) {
      var p = report.seiten[i];
      if (!isObj(p) || typeof p.ref !== 'number' || !isStr(p.titel) || !p.titel.trim() || has(byRef, p.ref)) return fail('format');
      byRef[p.ref] = p;
    }

    var copy;
    try { copy = JSON.parse(JSON.stringify(stand)); } catch (e) { return fail('format'); }
    var added = C.addTopic(copy, { name: topicName(report), unternehmen_id: companyId });
    if (!added.ok) return fail('format');
    var topic = added.topic;
    if (strategyId) topic.strategie_id = strategyId;
    var ids = {};

    function place(p, elternId) {
      var typ = typeFor(copy, p.berichtstyp);
      if (!typ) return fail('format');
      var r = C.addPage(copy, topic.id, { typ: typ, titel: p.titel, eltern_id: elternId });
      if (!r.ok) return fail(r.grund === 'limit_seiten' ? 'limit' : 'format');
      ids[p.ref] = r.page.id;
      r.page.bericht_ref = p.ref;
      if (p.bestand === true) r.page.bestand = true;
      var phase = isStr(p.phase) && has(PHASE_MAP, p.phase) ? PHASE_MAP[p.phase] : '';
      if (phase) C.setField(copy, topic.id, r.page.id, 'phase', phase);
      return { ok: true };
    }

    /* Eltern zuerst. Verweise ins Leere oder im Kreis werden aufgelöst: Die Seite hängt dann direkt unter dem Topic. */
    var left = report.seiten.slice();
    while (left.length) {
      var rest = [], made = 0, res;
      for (var k = 0; k < left.length; k++) {
        var q = left[k], par = q.eltern_ref;
        var hasParent = typeof par === 'number' && par !== q.ref && has(byRef, par);
        if (hasParent && !has(ids, par)) { rest.push(q); continue; }
        res = place(q, hasParent ? ids[par] : null);
        if (!res.ok) return res;
        made++;
      }
      if (made === 0) {
        for (var m = 0; m < rest.length; m++) { res = place(rest[m], null); if (!res.ok) return res; }
        rest = [];
      }
      left = rest;
    }

    var skipped = 0, linkCount = 0;
    for (var n = 0; n < links.length; n++) {
      var l = links[n];
      if (!isObj(l) || !has(ids, l.von_ref) || !has(ids, l.zu_ref)) { skipped++; continue; }
      var lr = L.addLink(copy, topic.id, { von: ids[l.von_ref], zu: ids[l.zu_ref], ankertext: l.ankertext, grund: l.grund });
      if (lr.ok) linkCount++;
      else if (lr.grund === 'limit_links') return fail('limit');
      else skipped++;
    }

    var check = C.importJson(JSON.stringify(copy));
    if (!check.ok) return fail(check.grund === 'limit_groesse' ? 'zu_gross' : (check.grund === 'limit_seiten' || check.grund === 'limit_links') ? 'limit' : 'format');
    var reported = report.ausgelassen && typeof report.ausgelassen.links === 'number' ? report.ausgelassen.links : 0;
    return { ok: true, stand: copy, topicId: topic.id, name: topic.name, seiten: report.seiten.length, links: linkCount, ausgelassen: reported + skipped };
  }

  function create(opts) {
    opts = opts || {};
    var apiBase = opts.apiBase || '';
    var fetchImpl = opts.fetchImpl;
    var attached = null;
    var listeners = [];
    var st = { phase: 'zu', reports: [], error: null, result: null };

    function emit() { for (var i = 0; i < listeners.length; i++) { try { listeners[i](st); } catch (e) { /* eine Anzeige darf den Ablauf nicht stoppen */ } } }
    function set(patch) { for (var k in patch) if (has(patch, k)) st[k] = patch[k]; emit(); }

    /* Ein lesender Aufruf. Fehlt das Token oder das Netz, wird der Fehler zu "nicht erreichbar". */
    async function get(path) {
      var token = await opts.getToken();
      if (!token) return null;
      var res = await fetchImpl(apiBase + path, { method: 'GET', headers: { Authorization: 'Bearer ' + token } });
      var body = null;
      try { body = await res.json(); } catch (e) { body = null; }
      return { ok: res.ok, status: res.status, body: body };
    }

    async function open() {
      if (st.phase === 'laedt' || st.phase === 'uebernimmt') return;
      set({ phase: 'laedt', error: null, result: null });
      try {
        var r = await get(REPORTS_PATH);
        if (!r || !r.ok || !r.body || !Array.isArray(r.body.berichte)) { set({ phase: 'fehler', error: 'nicht_erreichbar' }); return; }
        var list = r.body.berichte.filter(function (b) { return isObj(b) && isStr(b.id) && b.id; });
        set({ phase: list.length ? 'liste' : 'leer', reports: list });
      } catch (e) { set({ phase: 'fehler', error: 'nicht_erreichbar' }); }
    }

    function close() { if (st.phase !== 'laedt' && st.phase !== 'uebernimmt') set({ phase: 'zu', error: null, result: null }); }

    async function choose(id) {
      if (st.phase !== 'liste' || !attached) return;
      set({ phase: 'uebernimmt', error: null });
      try {
        var r = await get(REPORTS_PATH + '/' + encodeURIComponent(id));
        if (!r) { set({ phase: 'fehler', error: 'nicht_erreichbar' }); return; }
        if (!r.ok) {
          var key = r.status === 404 ? 'nicht_gefunden' : r.status === 409 ? 'nicht_fertig' : (r.status === 422 && r.body && r.body.grund === 'keine_seiten') ? 'keine_seiten' : 'nicht_erreichbar';
          set({ phase: 'fehler', error: key });
          return;
        }
        var built = build(attached.getStand(), r.body, attached.getCompanyId ? attached.getCompanyId() : '', id);
        if (!built.ok) { set({ phase: 'fehler', error: built.grund }); return; }
        attached.applyStand(built.stand);
        set({ phase: 'fertig', result: { name: built.name, seiten: built.seiten, links: built.links, ausgelassen: built.ausgelassen } });
      } catch (e) { set({ phase: 'fehler', error: 'nicht_erreichbar' }); }
    }

    return {
      state: function () { return st; },
      subscribe: function (fn) { listeners.push(fn); },
      attach: function (hooks) { attached = hooks; },
      open: open,
      close: close,
      choose: choose
    };
  }

  window.CVZ_PLANNER_IMPORT = { create: create, build: build, dateText: dateText };
})();
