/*
 * Seitenplaner: Speichern im Konto (Logik ohne Oberfläche)
 *
 * Zweck: Lädt den Stand aus dem Konto, entscheidet beim Öffnen, was mit lokalem Stand und
 * Kontostand geschieht, und schreibt Änderungen gebündelt ins Konto. Es wird nie still
 * überschrieben: Der Server schreibt nur auf der bekannten Version, bei Abweichung bekommt
 * der Planer beide Stände zur Auswahl. Ob jemand im Konto speichern darf, entscheidet allein
 * der Server. Der lokale Speicher bleibt immer als Sicherung bestehen.
 * Einbindung: nach planerStore.js und vor planerUi.js. planerApp.js erzeugt den Ablauf.
 * Benötigte Webflow-Elemente: keine.
 * Ergebnis: window.CVZ_PLANNER_CLOUD
 */
(function () {
  'use strict';
  if (window._cvlyPlannerCloudInit) return;
  window._cvlyPlannerCloudInit = true;

  var STATE_PATH = '/api/planner/state';
  var META_PREFIX = 'cvz_planner_cloud_v1_';
  var DEBOUNCE_MS = 2000;

  function create(opts) {
    opts = opts || {};
    var fetchImpl = opts.fetchImpl;
    var storage = opts.storage || null;
    var memberId = typeof opts.memberId === 'string' ? opts.memberId.trim() : '';
    var debounceMs = typeof opts.debounceMs === 'number' ? opts.debounceMs : DEBOUNCE_MS;
    var attached = null;
    var listeners = [];
    var timer = null;
    var inflight = false;
    var dirty = false;
    var st = { phase: 'start', version: 0, savedAt: null, accountStand: null, accountAt: null, error: null };

    function emit() { for (var i = 0; i < listeners.length; i++) { try { listeners[i](st); } catch (e) { /* eine Anzeige darf den Ablauf nicht stoppen */ } } }

    function metaKey() { return memberId ? META_PREFIX + memberId : null; }
    function readMeta() {
      var key = metaKey();
      if (!key || !storage) return null;
      try {
        var m = JSON.parse(storage.getItem(key));
        return m && typeof m.version === 'number' ? m.version : null;
      } catch (e) { return null; }
    }
    function writeMeta(version) {
      var key = metaKey();
      if (!key || !storage) return;
      try { storage.setItem(key, JSON.stringify({ version: version })); } catch (e) { /* nur Merkhilfe, der Stand selbst ist lokal gesichert */ }
    }

    function isEmpty(s) {
      if (!s || !Array.isArray(s.topics)) return true;
      var list = Array.isArray(s.unternehmen) ? s.unternehmen : [];
      var named = list.length > 1 || list.some(function (c) { return !!(c.name || c.domain); });
      return s.topics.length === 0 && (!s.eigene_typen || s.eigene_typen.length === 0) && !named;
    }
    /* Ein Konto-Stand kann noch im alten Format sein. */
    function upgraded(entry) {
      var core = window.CVZ_PLANNER_CORE;
      if (entry && core) entry.stand = core.upgrade(entry.stand);
      return entry;
    }
    function same(a, b) { try { return JSON.stringify(a) === JSON.stringify(b); } catch (e) { return false; } }

    async function call(method, body) {
      var token = await opts.getToken();
      if (!token) return { noToken: true };
      var init = { method: method, headers: { Authorization: 'Bearer ' + token } };
      if (body) { init.headers['Content-Type'] = 'application/json'; init.body = JSON.stringify(body); }
      var res = await fetchImpl(opts.apiBase + STATE_PATH, init);
      var data = null;
      try { data = await res.json(); } catch (e) { data = null; }
      return { status: res.status, ok: !!res.ok, data: data };
    }

    function setAccount(entry) {
      st.accountStand = entry ? entry.stand : null;
      st.accountAt = entry ? entry.updated_at : null;
    }

    async function start() {
      st.phase = 'laedt'; st.error = null; emit();
      var r;
      try { r = await call('GET'); } catch (e) { r = null; }
      if (r && r.noToken) { st.phase = 'aus'; emit(); return; }
      if (!r || !r.ok || !r.data) { st.phase = 'offline'; st.error = 'offline'; emit(); return; }
      var plan = r.data.plan, acc = upgraded(r.data.stand);
      if (plan === 'frei') { st.phase = 'frei'; emit(); return; }
      if (plan === 'beendet') { setAccount(acc); st.phase = 'beendet'; emit(); return; }
      var local = attached ? attached.getStand() : null;
      if (!acc) {
        st.version = 0; setAccount(null);
        st.phase = isEmpty(local) ? 'bereit' : 'uebernahme';
        emit(); return;
      }
      st.version = acc.version; setAccount(acc);
      if (same(local, acc.stand)) { writeMeta(acc.version); st.phase = 'bereit'; }
      else if (isEmpty(local)) { writeMeta(acc.version); st.phase = 'bereit'; if (attached) attached.applyStand(acc.stand); }
      else if (readMeta() === acc.version) { st.phase = 'bereit'; emit(); flush(); return; }
      else st.phase = 'konflikt';
      emit();
    }

    function schedule() {
      if (timer) clearTimeout(timer);
      timer = setTimeout(function () { timer = null; flush(); }, debounceMs);
    }

    function changed() {
      if (st.phase === 'bereit') schedule();
      else if (st.phase === 'offline') start();
    }

    async function loadAccountForEnded() {
      try { var r = await call('GET'); if (r && r.ok && r.data) setAccount(upgraded(r.data.stand)); } catch (e) { /* der Export fehlt dann, der Hinweis bleibt */ }
    }

    async function flush() {
      if (timer) { clearTimeout(timer); timer = null; }
      if (st.phase !== 'bereit' || !attached) return;
      if (inflight) { dirty = true; return; }
      inflight = true;
      try {
        var r = await call('PUT', { stand: attached.getStand(), basis_version: st.version });
        if (r.noToken) { st.error = null; }
        else if (r.ok && r.data) { st.version = r.data.version; st.savedAt = r.data.updated_at; st.error = null; writeMeta(st.version); }
        else if (r.status === 409 && r.data) { st.phase = 'konflikt'; st.version = r.data.version; setAccount(upgraded({ stand: r.data.stand, updated_at: r.data.updated_at })); st.error = null; }
        else if (r.status === 403 && r.data && r.data.code === 'plan_beendet') { st.phase = 'beendet'; st.error = null; await loadAccountForEnded(); }
        else if (r.status === 403) { st.phase = 'frei'; st.error = null; }
        else if (r.status === 413) st.error = 'zu_gross';
        else st.error = 'speichern';
      } catch (e) {
        st.error = 'speichern';
      }
      inflight = false;
      emit();
      if (dirty && st.phase === 'bereit') { dirty = false; schedule(); } else dirty = false;
    }

    function acceptTakeover() { st.phase = 'bereit'; emit(); return flush(); }
    function declineTakeover() { st.phase = 'abgelehnt'; emit(); }
    function useAccount() {
      if (attached) attached.applyStand(st.accountStand);
      writeMeta(st.version); st.phase = 'bereit'; st.error = null; emit();
    }
    function useMine() { st.phase = 'bereit'; st.error = null; emit(); return flush(); }

    return {
      state: function () { return st; },
      localStand: function () { return attached ? attached.getStand() : null; },
      subscribe: function (fn) { listeners.push(fn); },
      attach: function (hooks) { attached = hooks; },
      start: start, changed: changed,
      acceptTakeover: acceptTakeover, declineTakeover: declineTakeover,
      useAccount: useAccount, useMine: useMine
    };
  }

  window.CVZ_PLANNER_CLOUD = { create: create };
})();
