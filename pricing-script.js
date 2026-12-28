/**
 * pricing-script.js
 *
 * GEÄNDERT (12.11.2026), TRACKING: Nach einem Kauf über /preise enthält die
 * Erfolgs-URL jetzt ?checkout=success&plan=...&billing=... Daraus erzeugt das
 * Site-Footer-Script "CVZ PURCHASE TRACKING" das purchase-Event für GA4 und
 * Google Ads. Am Ablauf selbst ändert sich nichts.
 *
 * GEÄNDERT (23.10.2026):
 *  1. Keine direkten Supabase-Abfragen mehr. Abo-Status, Team-Rolle und gekaufte
 *     Tracker-Topics kommen jetzt von GET /api/user/account-context. Der Server
 *     prüft das Memberstack-Token und liest dann mit dem Service-Key. Vorher ging
 *     das mit dem öffentlichen Key und dem ungeprüften Header x-memberstack-id,
 *     den jeder von Hand setzen konnte.
 *  2. Das Supabase-SDK wird hier nicht mehr gebraucht (depsReady prüft nur noch
 *     Memberstack). Die zwei Edge Functions (stripe-portal und
 *     stripe-topic-slot-checkout) brauchen den öffentlichen Key weiterhin zum
 *     Aufrufen und prüfen das Memberstack-Token selbst.
 *  3. Nach dem Kauf eines Aufbau-Pakets landet der Kunde auf /member/aufbau.
 *
 * Frühere Änderungen (28.09.2026):
 *  - fetchCurrentPriceId wirft bei Fehlern, statt still null zurückzugeben.
 *  - Team-Mitglieder (team_role = 'member') sehen die Tracker-Buttons ausgegraut
 *    mit Tooltip. Topics für das Team kann nur der Owner kaufen.
 *  - Der Tracker wird NICHT über Memberstack gekauft, sondern über die Edge
 *    Function stripe-topic-slot-checkout (Stripe-Preis mit Staffelung).
 *  - stripe-portal bekommt das Memberstack-Token statt nur der ID.
 *
 * Der automatische Checkout nach Registrierung/Login läuft NICHT hier, sondern
 * ausschließlich im site-weiten "CVZ CHECKOUT RESUME"-Script im Webflow-Site-Footer.
 */
(function () {
  'use strict';

  // ── Konfiguration ────────────────────────────────────────────────────────────
  var CONFIG = {
    apiBase:         'https://convertlyze-agent-api-production.up.railway.app',
    // Nur noch für den Aufruf der Edge Functions (Header apikey/Authorization).
    supabaseUrl:     'https://zpkifipmyeunorhtepzq.supabase.co',
    supabaseAnonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inpwa2lmaXBteWV1bm9yaHRlcHpxIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjAwMTU5NzUsImV4cCI6MjA3NTU5MTk3NX0.srygp8EElOknEnIBeUxdgHGLw0VzH-etxLhcD0CIPcU',
    ppuPriceIds: [
      'prc_pay-per-use-14750y0n',
      'prc_pay-per-use-5-analysen--el1dg0ay4',
      'prc_pay-per-use-aufbau-1--ad1fj0jrg',
      'prc_pay-per-use-aufbau-5--mq1hg07on',
      'prc_strategie-1--kpn10a65',
      'prc_strategie-5--kymqu0rzp',
    ],
    priceIds: {
      'starter':      { monthly: 'prc_starter-monthly-udf40q28',   annual: 'prc_starter-yearly-uu680b3d'   },
      'pro':          { monthly: 'prc_pro-monthly-9q502rg',        annual: 'prc_pro-yearly-l4c0gnw'        },
      'enterprise':   { monthly: 'prc_enterprise-monthly-ftd0gbp', annual: 'prc_enterprise-yearly-zv6022j' },
      'pay-per-use':  { monthly: 'prc_pay-per-use-14750y0n',       annual: 'prc_pay-per-use-14750y0n'      },
      'analyse-5':    { monthly: 'prc_pay-per-use-5-analysen--el1dg0ay4', annual: 'prc_pay-per-use-5-analysen--el1dg0ay4' },
      'aufbau-1':     { monthly: 'prc_pay-per-use-aufbau-1--ad1fj0jrg',   annual: 'prc_pay-per-use-aufbau-1--ad1fj0jrg'   },
      'aufbau-5':     { monthly: 'prc_pay-per-use-aufbau-5--mq1hg07on',   annual: 'prc_pay-per-use-aufbau-5--mq1hg07on'   },
      'strategie-1':  { monthly: 'prc_strategie-1--kpn10a65',  annual: 'prc_strategie-1--kpn10a65'  },
      'strategie-5':  { monthly: 'prc_strategie-5--kymqu0rzp',  annual: 'prc_strategie-5--kymqu0rzp'  },
      // 'tracker' fehlt hier bewusst: der Tracker läuft über die Edge Function,
      // siehe handleTrackerClick.
    },
  };

  // Nach dem Tracker-Checkout landet der Kunde direkt im Tracker
  var TRACKER_SUCCESS_PATH = '/member/customer-journey-tracker?checkout=success';

  // Selektor und Texte für die Owner-Sperre beim Tracker
  var TRACKER_BTN_SELECTOR = 'a[href*="/register?plan=tracker"]';
  var TRACKER_LOCK_TEXT    = 'Topics für das Team kann nur der Account-Inhaber buchen. Wende dich an deinen Admin.';

  // ── Utilities ────────────────────────────────────────────────────────────────
  function retry(fn, maxAttempts, intervalMs) {
    var attempts = 0;
    return new Promise(function (resolve, reject) {
      (function attempt() {
        if (fn()) return resolve();
        if (++attempts >= maxAttempts) return reject(new Error('Max retry attempts reached'));
        setTimeout(attempt, intervalMs);
      })();
    });
  }

  function sleep(ms) {
    return new Promise(function (res) { setTimeout(res, ms); });
  }

  function depsReady() {
    return !!window.$memberstackDom;
  }

  // Memberstack braucht nach dem Laden kurz, um die Session wiederherzustellen.
  // Deshalb mehrfach fragen, bevor wir "nicht eingeloggt" annehmen.
  async function getMemberstackIdWithRetry(maxAttempts, intervalMs) {
    for (var i = 0; i < maxAttempts; i++) {
      try {
        var member = await window.$memberstackDom.getCurrentMember();
        if (member && member.data && member.data.id) return member.data.id;
      } catch (e) {}
      await sleep(intervalMs);
    }
    return null;
  }

  // ── Data layer ───────────────────────────────────────────────────────────────
  async function getMemberToken() {
    try { return await window.$memberstackDom.getMemberCookie(); }
    catch (e) { return null; }
  }

  // Holt Abo-Status, Team-Rolle und Tracker-Topics vom Server. Wirft bei
  // Fehlern, damit niemand bei einem Ausfall in einen zweiten Checkout
  // geschickt wird.
  async function fetchAccountContext() {
    var token = await getMemberToken();
    if (!token) throw new Error('Kein Memberstack-Token vorhanden');

    var res = await fetch(CONFIG.apiBase + '/api/user/account-context', {
      headers: { 'Authorization': 'Bearer ' + token },
    });
    if (!res.ok) {
      console.error('[CVZ] account-context Fehler:', res.status);
      var err = new Error('account-context ' + res.status);
      err.status = res.status;
      throw err;
    }
    return res.json();
  }

  async function fetchCurrentPriceId() {
    var ctx = await fetchAccountContext();
    return ctx.current_price_id || null;
  }

  // Rolle und bereits gebuchte Topics. Bei Fehler null, damit wir im Zweifel
  // NICHT einen zweiten Tracker-Checkout starten.
  async function fetchTrackerContext() {
    try {
      var ctx = await fetchAccountContext();
      return {
        teamRole:        ctx.team_role || null,
        topicsPurchased: ctx.topics_purchased || 0,
      };
    } catch (e) {
      console.error('[CVZ] fetchTrackerContext error:', e && e.message);
      return null;
    }
  }

  // schickt das Memberstack-Token mit, stripe-portal prüft es auf dem Server.
  // memberstackId nur noch für die Übergangszeit.
  async function fetchStripePortalUrl(memberstackId) {
    var res = await fetch(CONFIG.supabaseUrl + '/functions/v1/stripe-portal', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'apikey':        CONFIG.supabaseAnonKey,
        'Authorization': 'Bearer ' + CONFIG.supabaseAnonKey,
      },
      body: JSON.stringify({ memberstack_token: await getMemberToken(), memberstackId: memberstackId }),
    });
    var data = await res.json();
    return (data && data.url) || null;
  }

  // Tracker-Checkout über die Edge Function. new_only = true heißt: gibt es
  // schon ein Tracker-Abo, wird nichts gekauft, sondern already_subscribed
  // zurückgegeben (dann geht es ins Portal).
  async function startTrackerCheckout() {
    var res = await fetch(CONFIG.supabaseUrl + '/functions/v1/stripe-topic-slot-checkout', {
      method:  'POST',
      headers: {
        'Content-Type':  'application/json',
        'apikey':        CONFIG.supabaseAnonKey,
        'Authorization': 'Bearer ' + CONFIG.supabaseAnonKey,
      },
      body: JSON.stringify({
        memberstack_token: await getMemberToken(),
        quantity:          1,
        new_only:          true,
        success_path:      TRACKER_SUCCESS_PATH,
      }),
    });
    var data = {};
    try { data = await res.json(); } catch (e) {}
    if (!res.ok) {
      var err = new Error(data.error || ('Checkout fehlgeschlagen (' + res.status + ')'));
      err.status = res.status;
      throw err;
    }
    return data;
  }

  // ── UI: Pricing Toggle ───────────────────────────────────────────────────────
  function initPricingToggle() {
    var switcher = document.querySelector('.switcher');
    var leftBtn  = document.querySelector('.switch .left');
    var rightBtn = document.querySelector('.switch .right');
    var monthly  = document.querySelector('.monthly');
    var annually = document.querySelector('.annually');
    if (!switcher || !monthly || !annually) return;

    var switchContainer = document.querySelector('.switch');
    if (switchContainer) {
      switchContainer.style.position = 'relative';
      switchContainer.style.overflow = 'hidden';
    }

    switcher.style.position     = 'absolute';
    switcher.style.top          = '2px';
    switcher.style.left         = '2px';
    switcher.style.width        = 'calc(50% - 3px)';
    switcher.style.height       = 'calc(100% - 4px)';
    switcher.style.transition   = 'transform 0.3s ease';
    switcher.style.zIndex       = '1';
    switcher.style.borderRadius = 'inherit';

    [leftBtn, rightBtn].forEach(function (b) {
      if (b) { b.style.position = 'relative'; b.style.zIndex = '2'; b.style.cursor = 'pointer'; }
    });

    function showMonthly() {
      monthly.style.display  = 'block';
      annually.style.display = 'none';
      if (leftBtn)  leftBtn.classList.add('active');
      if (rightBtn) rightBtn.classList.remove('active');
      switcher.style.transform = 'translateX(0px)';
      switcher.classList.remove('is-annual');
    }

    function showAnnually() {
      monthly.style.display  = 'none';
      annually.style.display = 'block';
      if (leftBtn)  leftBtn.classList.remove('active');
      if (rightBtn) rightBtn.classList.add('active');
      var offset = document.querySelector('.switch').offsetWidth - switcher.offsetWidth - 2;
      switcher.style.transform = 'translateX(' + offset + 'px)';
      switcher.classList.add('is-annual');
    }

    showMonthly();

    if (leftBtn)  leftBtn.addEventListener('click', showMonthly);
    if (rightBtn) rightBtn.addEventListener('click', showAnnually);
    switcher.addEventListener('click', function () {
      switcher.classList.contains('is-annual') ? showMonthly() : showAnnually();
    });
  }

  // ── UI: Modal ────────────────────────────────────────────────────────────────
  var Modal = (function () {
    var overlay, box;

    function build() {
      if (document.getElementById('cvz-modal')) return;

      overlay = document.createElement('div');
      overlay.id = 'cvz-modal';
      overlay.style.cssText = 'display:none;position:fixed;inset:0;background:rgba(0,0,0,0.6);z-index:9999;align-items:center;justify-content:center;backdrop-filter:blur(4px)';
      overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });

      box = document.createElement('div');
      box.style.cssText = 'background:#0d1117;border:1px solid #2d3748;border-radius:12px;padding:32px;max-width:420px;width:90%;text-align:center;font-family:Geist,sans-serif';

      overlay.appendChild(box);
      document.body.appendChild(overlay);
    }

    function show(cfg) {
      if (!overlay || !box) return;
      box.innerHTML = '';

      var h = document.createElement('h3');
      h.textContent = cfg.title || '';
      h.style.cssText = 'color:#e8edf5;font-size:18px;font-weight:600;margin:0 0 12px';

      var p = document.createElement('p');
      p.textContent = cfg.text || '';
      p.style.cssText = 'color:#8b98a5;font-size:14px;line-height:1.6;margin:0 0 24px';

      var row = document.createElement('div');
      row.style.cssText = 'display:flex;gap:10px;justify-content:center';

      var closeBtn = document.createElement('button');
      closeBtn.textContent = 'Schließen';
      closeBtn.style.cssText = 'background:#252d3d;color:#e8edf5;border:1px solid #2a3550;border-radius:8px;padding:10px 20px;font-size:14px;font-weight:500;cursor:pointer';
      closeBtn.onclick = close;
      row.appendChild(closeBtn);

      if (cfg.confirmLabel && cfg.onConfirm) {
        var confirmBtn = document.createElement('button');
        confirmBtn.textContent = cfg.confirmLabel;
        confirmBtn.style.cssText = 'background:#4fd1c5;color:#0d1117;border:none;border-radius:8px;padding:10px 24px;font-size:14px;font-weight:600;cursor:pointer';
        confirmBtn.onclick = function () { close(); cfg.onConfirm(); };
        row.appendChild(confirmBtn);
      }

      box.append(h, p, row);
      overlay.style.display = 'flex';
    }

    function close() {
      if (overlay) overlay.style.display = 'none';
    }

    function showMemberError() {
      show({
        title: 'Keine Berechtigung',
        text:  'Plan-Änderungen können nur vom Account-Inhaber vorgenommen werden. Wende dich an deinen Administrator.',
      });
    }

    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', build);
    } else {
      build();
    }

    return { show: show, close: close, showMemberError: showMemberError };
  })();

  // Für externe Scripts zugänglich machen (toast.js etc.)
  window.cvzShowModal       = Modal.show;
  window.cvzCloseModal      = Modal.close;
  window.cvzShowMemberModal = Modal.showMemberError;

  // ── UI: Tooltip für gesperrte Buttons ────────────────────────────────────────
  // Eigenes Element im <body> statt CSS ::after am Button, damit der Tooltip
  // nicht von Karten mit overflow:hidden abgeschnitten wird.
  var Tooltip = (function () {
    var el = null;
    var hideTimer = null;

    function ensure() {
      if (el) return el;
      el = document.createElement('div');
      el.id = 'cvz-tooltip';
      el.setAttribute('role', 'tooltip');
      el.style.cssText = [
        'position:fixed', 'z-index:10000', 'max-width:260px', 'padding:10px 12px',
        'background:#0d1117', 'color:#e8edf5', 'border:1px solid #2d3748', 'border-radius:8px',
        'font-family:Geist,sans-serif', 'font-size:13px', 'line-height:1.5', 'text-align:left',
        'box-shadow:0 8px 24px rgba(0,0,0,0.4)', 'pointer-events:none',
        'opacity:0', 'transition:opacity 0.15s ease', 'display:none',
      ].join(';');
      document.body.appendChild(el);
      return el;
    }

    function show(target, text, autoHideMs) {
      var t = ensure();
      clearTimeout(hideTimer);
      t.textContent = text;
      t.style.display = 'block';

      // Über dem Button zentriert, bei Platzmangel darunter; nie aus dem Viewport
      var r   = target.getBoundingClientRect();
      var tw  = t.offsetWidth;
      var th  = t.offsetHeight;
      var gap = 8;
      var left = Math.min(Math.max(8, r.left + r.width / 2 - tw / 2), window.innerWidth - tw - 8);
      var top  = r.top - th - gap;
      if (top < 8) top = r.bottom + gap;
      t.style.left = left + 'px';
      t.style.top  = top + 'px';
      t.style.opacity = '1';

      if (autoHideMs) hideTimer = setTimeout(hide, autoHideMs);
    }

    function hide() {
      if (!el) return;
      el.style.opacity = '0';
      el.style.display = 'none';
    }

    window.addEventListener('scroll', hide, { passive: true });
    window.addEventListener('resize', hide);

    return { show: show, hide: hide };
  })();

  // ── UI: Plan Buttons ─────────────────────────────────────────────────────────
  function setBtnLoading(btn) {
    btn.dataset.originalText = btn.dataset.originalText || btn.textContent;
    btn.textContent          = 'Wird geladen…';
    btn.style.opacity        = '0.6';
    btn.style.pointerEvents  = 'none';
  }

  function resetBtn(btn) {
    btn.textContent         = btn.dataset.originalText || 'Plan wählen';
    btn.style.opacity       = '1';
    btn.style.pointerEvents = 'auto';
  }

  // Tracker-Buttons für Team-Mitglieder sperren. Der Button bleibt
  // fokussier- und hoverbar (kein pointer-events:none), damit der Tooltip
  // per Maus, Tastatur und Tippen auf dem Handy erreichbar ist.
  function lockTrackerButtons() {
    document.querySelectorAll(TRACKER_BTN_SELECTOR).forEach(function (btn, i) {
      if (btn.dataset.cvzLocked === '1') return;
      btn.dataset.cvzLocked = '1';
      btn.setAttribute('aria-disabled', 'true');

      // Unsichtbarer Text für Screenreader
      var descId = 'cvz-tracker-lock-desc-' + i;
      var desc = document.createElement('span');
      desc.id = descId;
      desc.textContent = TRACKER_LOCK_TEXT;
      desc.style.cssText = 'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap;border:0';
      btn.appendChild(desc);
      btn.setAttribute('aria-describedby', descId);

      btn.style.opacity = '0.45';
      btn.style.cursor  = 'not-allowed';
      btn.style.filter  = 'grayscale(1)';

      btn.addEventListener('mouseenter', function () { Tooltip.show(btn, TRACKER_LOCK_TEXT); });
      btn.addEventListener('mouseleave', Tooltip.hide);
      btn.addEventListener('focus',      function () { Tooltip.show(btn, TRACKER_LOCK_TEXT); });
      btn.addEventListener('blur',       Tooltip.hide);
    });
  }

  function isLocked(btn) {
    return btn.dataset.cvzLocked === '1';
  }

  // Tracker-Kauf. Drei Wege:
  //  1. Team-Mitglied     -> gesperrt (Button ist schon ausgegraut, hier nur Absicherung)
  //  2. hat schon Tracker -> Stripe-Portal (Menge ändern/kündigen), KEIN zweiter Checkout
  //  3. sonst             -> Stripe-Checkout über die Edge Function
  async function handleTrackerClick(btn, memberstackId) {
    setBtnLoading(btn);

    var ctx = await fetchTrackerContext();
    if (!ctx) {
      resetBtn(btn);
      Modal.show({
        title: 'Verbindungsfehler',
        text:  'Dein Konto konnte nicht geprüft werden. Bitte versuche es in einem Moment erneut.',
      });
      return;
    }

    if (ctx.teamRole === 'member') {
      resetBtn(btn);
      lockTrackerButtons();
      Tooltip.show(btn, TRACKER_LOCK_TEXT, 4000);
      return;
    }

    try {
      var result = ctx.topicsPurchased > 0 ? { mode: 'already_subscribed' } : await startTrackerCheckout();

      if (result.mode === 'checkout_created' && result.checkout_url) {
        window.location.href = result.checkout_url;
        return;
      }

      if (result.mode === 'already_subscribed') {
        var portalUrl = await fetchStripePortalUrl(memberstackId);
        if (portalUrl) {
          window.location.href = portalUrl;
          return;
        }
        resetBtn(btn);
        Modal.show({
          title: 'Fehler beim Öffnen',
          text:  'Das Abrechnungsportal konnte nicht geöffnet werden. Bitte versuche es erneut oder kontaktiere den Support.',
        });
        return;
      }

      throw new Error('Unerwartete Antwort: ' + JSON.stringify(result));
    } catch (e) {
      console.error('[CVZ] Tracker checkout error:', e);
      resetBtn(btn);
      if (e.status === 403) {
        lockTrackerButtons();
        Tooltip.show(btn, TRACKER_LOCK_TEXT, 4000);
        return;
      }
      Modal.show({
        title: 'Checkout nicht möglich',
        text:  e.message || 'Der Checkout konnte nicht gestartet werden. Bitte versuche es später erneut.',
      });
    }
  }

  async function handlePlanClick(btn, memberstackId, priceId, plan, billingKey) {
    setBtnLoading(btn);

    // Einzelpakete direkt über Stripe (stripe-checkout.js). Dafür braucht es keine Konto-Abfrage.
    if (window.cvzKasse && window.cvzKasse.aktiv() && CONFIG.ppuPriceIds.indexOf(priceId) !== -1) {
      try {
        await window.cvzKasse.paketKaufen(priceId);
      } catch (e) {
        console.error('[CVZ] Checkout error:', e);
        resetBtn(btn);
        Modal.show({
          title: 'Checkout nicht möglich',
          text:  'Der Checkout konnte nicht gestartet werden. Bitte versuche es in einem Moment erneut.',
        });
      }
      return;
    }

    try {
      var currentPriceId = await fetchCurrentPriceId();
      var isPPU          = CONFIG.ppuPriceIds.indexOf(priceId) !== -1;
      var isAufbauPPU    = isPPU && priceId.indexOf('aufbau') !== -1;
      var isStrategiePPU = isPPU && priceId.indexOf('strategie') !== -1;

      // PPU kann immer direkt gekauft werden - kein Portal nötig
      if (currentPriceId && !isPPU) {
        var portalUrl = await fetchStripePortalUrl(memberstackId);
        if (portalUrl) {
          window.location.href = portalUrl;
          return;
        }
        resetBtn(btn);
        Modal.show({
          title: 'Fehler beim Öffnen',
          text:  'Das Abrechnungsportal konnte nicht geöffnet werden. Bitte versuche es erneut oder kontaktiere den Support.',
        });
        return;
      }

      resetBtn(btn);
      var successPath = '/member/danke';
      if (isAufbauPPU)         successPath = '/member/aufbau';
      else if (isStrategiePPU) successPath = '/member/content-strategie';
      else if (isPPU)          successPath = '/analyse/formular';

      // NEU (12.11.2026): Plan und Abrechnung für das purchase-Tracking anhängen
      successPath += '?checkout=success'
        + '&plan=' + encodeURIComponent(plan || '')
        + '&billing=' + encodeURIComponent(billingKey || 'monthly');

      window.$memberstackDom.purchasePlansWithCheckout({
        priceId:    priceId,
        successUrl: window.location.origin + successPath,
      }).catch(function (e) { console.error('[CVZ] Checkout error:', e); });
    } catch (e) {
      console.error('[CVZ] handlePlanClick error:', e);
      resetBtn(btn);
      Modal.show({
        title: 'Verbindungsfehler',
        text:  'Dein Konto konnte nicht geprüft werden. Bitte versuche es in einem Moment erneut.',
      });
    }
  }

  function initPlanButtons() {
    // Handler immer anhängen, unabhängig vom Login-Status
    document.querySelectorAll('a[href*="/register?plan="]').forEach(function (btn) {
      btn.dataset.originalText = btn.textContent;

      btn.addEventListener('click', async function (e) {
        e.preventDefault();

        // Gesperrter Tracker-Button. Auf dem Handy gibt es kein Hover,
        // deshalb zeigt ein Tippen den Tooltip für ein paar Sekunden.
        if (isLocked(btn)) {
          Tooltip.show(btn, TRACKER_LOCK_TEXT, 4000);
          return;
        }

        // Member-Status wird beim Klick frisch abgefragt, nicht beim Laden
        // zwischengespeichert (Memberstack stellt die Session verzögert her).
        var member        = await window.$memberstackDom.getCurrentMember();
        var memberstackId = (member && member.data && member.data.id) || null;

        // Nicht eingeloggt → normaler Redirect auf Register
        if (!memberstackId) {
          window.location.href = btn.href;
          return;
        }

        // Eingeloggt → Plan-Flow
        var url        = new URL(btn.href);
        var plan       = url.searchParams.get('plan');

        // Tracker hat einen eigenen Ablauf (Edge Function statt Memberstack)
        // und muss VOR dem Haupt-Plan-Routing abgefangen werden.
        if (plan === 'tracker') {
          await handleTrackerClick(btn, memberstackId);
          return;
        }

        var billing    = url.searchParams.get('billing') || 'monthly';
        var billingKey = billing === 'annual' ? 'annual' : 'monthly';
        var priceId    = (CONFIG.priceIds[plan] || {})[billingKey];
        if (!priceId) return;

        await handlePlanClick(btn, memberstackId, priceId, plan, billingKey);
      });
    });
  }

  // Beim Laden prüfen, ob der eingeloggte Nutzer Team-Mitglied ist, und die
  // Tracker-Buttons dann sofort ausgrauen.
  async function applyTrackerLockForMembers() {
    if (!document.querySelector(TRACKER_BTN_SELECTOR)) return;

    var memberstackId = await getMemberstackIdWithRetry(10, 300);
    if (!memberstackId) return; // nicht eingeloggt: Button bleibt aktiv

    var ctx = await fetchTrackerContext();
    if (ctx && ctx.teamRole === 'member') lockTrackerButtons();
  }

  // ── Init ─────────────────────────────────────────────────────────────────────
  function init() {
    initPricingToggle();

    retry(depsReady, 30, 300)
      .then(function () {
        initPlanButtons();
        return applyTrackerLockForMembers();
      })
      .catch(function (err) { console.warn('[CVZ] Init failed:', err); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
