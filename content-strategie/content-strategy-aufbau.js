/*
 * Content-Strategie: von der Empfehlung in den Aufbau.
 *
 * Einbindung: auf der Strategie-Seite als eigenes Script NACH contentStrategyAgent.app.js
 * (beide mit demselben Commit-Hash). Ohne dieses Script fehlen die Aufbau-Knöpfe.
 * Benötigte Webflow-Elemente: keine neuen.
 *
 * Zeigt an jeder Empfehlung den passenden Weg und über dem Plan, wie viele Seiten noch
 * verfügbar sind. Es wird nur gelesen, ein Klick verbraucht nichts.
 */
(function () {
  'use strict';
  if (window.CVZ_CS_BUILD) return;

  const PRICE_URL = '/preise';
  const PLANNER_URL = '/member/seitenplaner';
  const TYPES = {
    conversion_landingpage: { key: 'landingpage', label: 'Landingpage' },
    pillar_page: { key: 'pillar', label: 'Pillar Page' },
    comparison: { key: 'vergleich', label: 'Vergleichsseite' },
    topic_coverage: { key: 'ratgeber', label: 'Ratgeber' }
  };

  let slots = [];
  let data = null;      // { quota, types }, null = lädt noch. Einzelne Werte null = nicht ladbar.
  let pending = null;

  function load(ctx) {
    if (pending) return;
    const get = function (url) { return ctx.apiFetch(url).catch(function () { return null; }); };
    pending = Promise.all([
      get('/api/page-agent/quota?user_id=' + encodeURIComponent(ctx.userId)),
      get('/api/page-agent/form-options')
    ]).then(function (res) {
      const quota = res[0] && typeof res[0].can_start_session === 'boolean' ? res[0] : null;
      const types = res[1] && Array.isArray(res[1].page_types) ? res[1].page_types.map(function (t) { return t.key; }) : null;
      data = { quota: quota, types: types };
      pending = null;
      slots.forEach(function (slot) { slot.paint(); });
    });
  }

  function register(ctx, node, paint) {
    slots.push({ ctx: ctx, paint: function () { node.textContent = ''; if (data) paint(node); } });
    slots[slots.length - 1].paint();
    if (!data) load(ctx);
    return node;
  }

  function link(ctx, href, text) {
    return ctx.el('a', { class: 'cvz-cs-build-btn', href: href }, [text]);
  }

  function hint(ctx, text) {
    return ctx.el('span', { class: 'cvz-cs-hint' }, [text]);
  }

  function isExisting(page, index) {
    if (index === -1) return !!page.existing_url;
    return page.role === 'existing' && !!(page.existing_coverage && page.existing_coverage.url);
  }

  // ctx: el, apiFetch, userId, config, sessionId, index (-1 = Conversion-Seite), page, ask
  function action(ctx) {
    const type = TYPES[ctx.index === -1 ? 'conversion_landingpage' : ctx.page.page_type];
    const node = ctx.el('div', {});
    if (isExisting(ctx.page, ctx.index)) {
      node.appendChild(ctx.ask() || hint(ctx, 'Diese Seite gibt es schon. Optimieren kann sie im Chat, wer die Strategie erstellt hat.'));
      return node;
    }
    if (!type) {
      node.appendChild(hint(ctx, 'Für diesen Seitentyp gibt es noch keinen Aufbau'));
      return node;
    }
    return register(ctx, node, function () {
      // Nur ausblenden, wenn sicher ist, dass der Typ fehlt. Bei Ladefehler bleibt der Knopf.
      if (data.types && data.types.indexOf(type.key) === -1) return;
      if (data.quota && !data.quota.can_start_session) {
        node.appendChild(link(ctx, ctx.config.priceUrl || PRICE_URL, 'Seiten dazukaufen'));
        return;
      }
      const base = type.key === 'pillar' ? ctx.config.pillarAssistantUrl : ctx.config.landingpageAssistantUrl;
      const href = base + '?new=1&page_type=' + type.key + '&strategy=' + encodeURIComponent(ctx.sessionId) + '&page=' + ctx.index;
      node.appendChild(link(ctx, href, 'Im Aufbau vorbereiten: ' + type.label));
    });
  }

  // Zeile über dem Plan. Wird je Bericht einmal vor den Karten aufgerufen.
  function summary(ctx) {
    slots = [];
    data = null;
    const node = ctx.el('p', { class: 'cvz-cs-hint', role: 'status' });
    const box = ctx.el('div', {});
    if (ctx.sessionId) box.appendChild(link(ctx, (ctx.config.plannerUrl || PLANNER_URL) + '?strategy=' + encodeURIComponent(ctx.sessionId), 'Im Planer ausarbeiten'));
    box.appendChild(register(ctx, node, function () {
      const q = data.quota;
      if (!q) { node.textContent = 'Verfügbarkeit konnte nicht geladen werden'; return; }
      let text = 'Seiten im Plan: ' + q.sessions_remaining + ' von ' + q.sessions_limit + ' übrig';
      if (q.ppu_aufbau_credits_available > 0) text += ', plus ' + q.ppu_aufbau_credits_available + ' gekaufte';
      node.textContent = text;
    }));
    return box;
  }

  // Nach Aufbau oder Kauf in einem anderen Tab soll die Zahl stimmen.
  function refresh() {
    if (document.visibilityState === 'hidden' || !slots.length) return;
    load(slots[0].ctx);
  }
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('pageshow', function (e) { if (e.persisted) refresh(); });

  window.CVZ_CS_BUILD = { action: action, summary: summary };
})();
