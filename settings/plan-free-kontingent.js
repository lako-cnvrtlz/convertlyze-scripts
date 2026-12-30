/**
 * Convertlyze: Free-Kontingent in der Plan-Karte
 * Zweck: Zeigt im Free-Plan neben der Analyse auch die Aufbau-Session und den 7-Tage-Test des Trackers.
 * Einbindung: Footer-Code der Seite /member/einstellungen.
 * Benötigt: die Plan-Karte (#cvly-settings mit #cvly-credits-row und #cvly-tiles) und window.$memberstackDom.
 */
(function () {
  'use strict';
  if (window._cvlyFreeKontingentInit) return;
  window._cvlyFreeKontingentInit = true;

  var API_BASE = 'https://convertlyze-agent-api-production.up.railway.app';
  var AUFBAU_FREI = 1;
  var TEST_TAGE = 7;
  var AUFBAU_URL = '/member/aufbau';
  var TRACKER_URL = '/member/customer-journey-tracker';

  function el(tag, cls, text) {
    var e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text) e.textContent = text;
    return e;
  }

  function kachel(titel, wert, zusatz, unterzeile, link, linkText) {
    var t = el('div', 'cvly-tile');
    t.appendChild(el('p', 'cvly-tile-label', titel));
    var v = el('p', 'cvly-tile-value', wert);
    if (zusatz) v.appendChild(el('span', '', ' ' + zusatz));
    t.appendChild(v);
    if (unterzeile) t.appendChild(el('p', 'cvly-tile-sub', unterzeile));
    if (link) {
      var a = el('a', 'cvly-tile-sub', linkText);
      a.href = link;
      a.style.cssText = 'display:inline-block;margin-top:8px;color:inherit;text-decoration:underline';
      t.appendChild(a);
    }
    return t;
  }

  function datum(d) {
    return d.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  }

  function testKachel(u) {
    var titel = 'Customer Journey Tracker: ' + TEST_TAGE + '-Tage-Test';
    var start = u.ai_visibility_trial_started_at;
    if (!start) return kachel(titel, 'Verfügbar', '', 'Noch nicht gestartet', TRACKER_URL, 'Test starten');
    var ende = new Date(new Date(start).getTime() + TEST_TAGE * 86400000);
    if (ende > new Date()) return kachel(titel, 'Läuft', '', 'Bis ' + datum(ende), TRACKER_URL, 'Zum Tracker');
    return kachel(titel, 'Beendet', '', 'Am ' + datum(ende));
  }

  function zeichne(u) {
    var tiles = document.getElementById('cvly-tiles');
    if (!tiles || u.owner_user_id || u.license_type !== 'Free') return;

    var label = document.querySelector('#cvly-credits-row .cvly-credits-label');
    if (label) label.textContent = 'Kostenlose Analyse (einmalig)';

    var box = el('div', tiles.className);
    box.id = 'cvly-free-kontingent';
    var genutzt = Math.min(AUFBAU_FREI, Number(u.page_agent_sessions_used_current_period) || 0);
    box.appendChild(kachel('Kostenlose Aufbau-Session (einmalig)', String(genutzt), '/ ' + AUFBAU_FREI + ' genutzt', '',
      genutzt < AUFBAU_FREI ? AUFBAU_URL : '', 'Aufbau starten'));
    // Fehlt das Feld ganz, ist der Stand unbekannt: dann lieber nichts anzeigen als etwas Falsches.
    if (u.license_status === 'active' && u.ai_visibility_trial_started_at !== undefined) box.appendChild(testKachel(u));
    tiles.parentNode.insertBefore(box, tiles);
  }

  async function lade() {
    try {
      var token = await window.$memberstackDom.getMemberCookie();
      if (token && typeof token !== 'string') token = token.data;
      if (!token) return;
      var res = await window.fetch(API_BASE + '/api/user/billing-summary', { headers: { Authorization: 'Bearer ' + token } });
      if (!res.ok) return;
      var body = await res.json();
      if (body && body.user) zeichne(body.user);
    } catch (e) {
      console.error('[CVZ] Free-Kontingent:', e);
    }
  }

  var versuche = 0;
  (function warte() {
    if (window.$memberstackDom && window.$memberstackDom.getMemberCookie) { lade(); return; }
    if (++versuche < 40) setTimeout(warte, 250);
  })();
})();
