/**
 * stripe-checkout.js
 *
 * Zweck: Startet Käufe (Einzelpakete und Pläne) direkt bei Stripe.
 * Einbindung: Webflow, seitenweit (Footer). Seiten, die die Datei zusätzlich laden, brauchen denselben Stand.
 * Benötigte Webflow-Elemente: keine.
 *
 * Die beiden Schalter gelten nur für convertlyze.com. Steht einer auf false, kaufen die
 * Knöpfe dort über den bisherigen Weg. Auf anderen Adressen gilt immer der neue Weg.
 */
(function () {
  'use strict';
  if (window._cvlyStripeCheckoutInit) return;
  window._cvlyStripeCheckoutInit = true;

  var ENDPUNKT = 'https://zpkifipmyeunorhtepzq.supabase.co/functions/v1/billing-redirect';
  var LIVE_HOSTS = ['convertlyze.com', 'www.convertlyze.com'];
  var PAKETE_LIVE = true;
  var ABOS_LIVE = false;

  var ABOS = {
    'prc_starter-monthly-udf40q28':    { plan: 'starter',    billing: 'monthly' },
    'prc_starter-yearly-uu680b3d':     { plan: 'starter',    billing: 'annual' },
    'prc_pro-monthly-9q502rg':         { plan: 'pro',        billing: 'monthly' },
    'prc_pro-yearly-l4c0gnw':          { plan: 'pro',        billing: 'annual' },
    'prc_enterprise-monthly-ftd0gbp':  { plan: 'enterprise', billing: 'monthly' },
    'prc_enterprise-yearly-zv6022j':   { plan: 'enterprise', billing: 'annual' }
  };

  var TEAM_HINWEIS = 'Den Plan verwaltet der Inhaber deines Teams. Bitte wende dich an ihn.';
  var FEHLER_HINWEIS = 'Der Checkout konnte nicht gestartet werden. Bitte versuche es in einem Moment erneut.';
  var laeuft = false;

  // Direkt nach der Registrierung ist das Konto manchmal noch nicht angelegt.
  var VERSUCHE = 8;
  var PAUSE_MS = 1200;

  async function senden(daten) {
    for (var versuch = 1; ; versuch++) {
      var antwort = await fetch(ENDPUNKT, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(daten),
      });
      if (antwort.status !== 404 || versuch >= VERSUCHE) return antwort;
      await new Promise(function (weiter) { window.setTimeout(weiter, PAUSE_MS); });
    }
  }

  // Ohne Angabe gilt der Schalter für Einzelpakete.
  function aktivFuer(priceId) {
    var istLive = LIVE_HOSTS.indexOf(String(window.location.hostname).toLowerCase()) !== -1;
    if (!istLive) return true;
    return ABOS[priceId] ? ABOS_LIVE : PAKETE_LIVE;
  }

  async function starten(auswahl) {
    if (laeuft) return;
    laeuft = true;
    try {
      var token = await window.$memberstackDom.getMemberCookie();
      if (!token) throw new Error('Nicht angemeldet');

      // Angaben zur Anzeigen-Herkunft, falls klick-merken.js geladen ist.
      var daten = window.cvzKlick ? window.cvzKlick.angaben() : {};
      Object.assign(daten, auswahl);
      daten.memberstack_token = token;

      var antwort = await senden(daten);
      var ergebnis = await antwort.json();
      if (ergebnis.team_role === 'member') {
        var fehler = new Error('Team-Mitglied');
        fehler.hinweis = TEAM_HINWEIS;
        throw fehler;
      }
      if (!antwort.ok || !ergebnis.url) throw new Error('Checkout nicht gestartet');
      window.location.href = ergebnis.url;
    } finally {
      laeuft = false;
    }
  }

  function kaufen(priceId) {
    var abo = ABOS[priceId];
    return starten(abo ? { plan: abo.plan, billing: abo.billing } : { paket: priceId });
  }

  function fehlerText(fehler) {
    return (fehler && fehler.hinweis) || FEHLER_HINWEIS;
  }

  // Ältere Seiten-Skripte kaufen noch über Memberstack. Ihre Aufrufe laufen hier
  // durch die Kasse, soweit der Schalter es vorsieht, sonst unverändert weiter.
  function alteAufrufeUebernehmen() {
    var dom = window.$memberstackDom;
    if (!dom || !dom.purchasePlansWithCheckout) return false;
    var bisher = dom.purchasePlansWithCheckout;
    dom.purchasePlansWithCheckout = function (angaben) {
      var priceId = angaben && angaben.priceId;
      if (priceId && aktivFuer(priceId)) return kaufen(priceId);
      return bisher.apply(dom, arguments);
    };
    return true;
  }

  if (!alteAufrufeUebernehmen()) {
    var versuche = 0;
    var warten = window.setInterval(function () {
      versuche++;
      if (alteAufrufeUebernehmen() || versuche > 300) window.clearInterval(warten);
    }, 30);
  }

  // aktiv und paketKaufen: für Seiten, die noch ältere Stände der Knopf-Skripte laden.
  window.cvzKasse = {
    aktivFuer:   aktivFuer,
    kaufen:      kaufen,
    fehlerText:  fehlerText,
    aktiv:       function () { return aktivFuer(); },
    paketKaufen: function (paket) { return starten({ paket: paket }); },
  };
})();
