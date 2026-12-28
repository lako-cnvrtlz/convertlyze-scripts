/**
 * stripe-checkout.js
 *
 * Zweck: Startet den Kauf eines Einzelpakets direkt bei Stripe.
 * Einbindung: Webflow, vor den Skripten mit Kaufen-Knöpfen (Preisseite, Member-Preise, Danke-Seite).
 * Benötigte Webflow-Elemente: keine.
 *
 * Auf convertlyze.com ist der Weg noch ausgeschaltet, dort kaufen die Knöpfe wie bisher.
 * So ändert eine Veröffentlichung in Webflow die Live-Seite nicht.
 */
(function () {
  'use strict';
  if (window._cvlyStripeCheckoutInit) return;
  window._cvlyStripeCheckoutInit = true;

  var ENDPUNKT = 'https://zpkifipmyeunorhtepzq.supabase.co/functions/v1/billing-redirect';
  var LIVE_HOSTS = ['convertlyze.com', 'www.convertlyze.com'];
  var LIVE_EINGESCHALTET = false;

  function aktiv() {
    var istLive = LIVE_HOSTS.indexOf(String(window.location.hostname).toLowerCase()) !== -1;
    return !istLive || LIVE_EINGESCHALTET;
  }

  async function paketKaufen(paket) {
    var token = await window.$memberstackDom.getMemberCookie();
    if (!token) throw new Error('Nicht angemeldet');

    // Angaben zur Anzeigen-Herkunft, falls klick-merken.js geladen ist.
    var daten = window.cvzKlick ? window.cvzKlick.angaben() : {};
    daten.paket = paket;
    daten.memberstack_token = token;

    var antwort = await fetch(ENDPUNKT, {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(daten),
    });
    var ergebnis = await antwort.json();
    if (!antwort.ok || !ergebnis.url) throw new Error('Checkout nicht gestartet');
    window.location.href = ergebnis.url;
  }

  window.cvzKasse = { aktiv: aktiv, paketKaufen: paketKaufen };
})();
