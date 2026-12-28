/**
 * stripe-checkout.js
 *
 * Zweck: Startet Käufe (Einzelpakete und Pläne) direkt bei Stripe.
 * Einbindung: Webflow, Site Settings, Footer, vor allen Skripten, die Käufe auslösen.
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

      var antwort = await fetch(ENDPUNKT, {
        method:  'POST',
        headers: { 'Content-Type': 'application/json' },
        body:    JSON.stringify(daten),
      });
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

  // aktiv und paketKaufen: für Seiten, die noch ältere Stände der Knopf-Skripte laden.
  window.cvzKasse = {
    aktivFuer:   aktivFuer,
    kaufen:      kaufen,
    fehlerText:  fehlerText,
    aktiv:       function () { return aktivFuer(); },
    paketKaufen: function (paket) { return starten({ paket: paket }); },
  };
})();
