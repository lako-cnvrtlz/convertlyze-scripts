/**
 * anmeldung.js
 *
 * Zweck: Anmeldung und Registrierung mit einem Code per E-Mail.
 * Einbindung: wird von cvz-auth.js nachgeladen, kein eigener Eintrag in Webflow.
 * Benötigte Webflow-Elemente: Formular mit data-ms-form="passwordless-login" oder
 * "passwordless-signup", darin Felder mit data-ms-member (email, token, first-name,
 * last-name, agb-accepted, double-opt-in) und Blöcke mit data-ms-passwordless="step-2".
 */
(function () {
  'use strict';
  if (window._cvlyAnmeldungInit || !window.cvzAuth) return;

  var dokument = window.document;
  var formular = dokument.querySelector('form[data-ms-form="passwordless-login"], form[data-ms-form="passwordless-signup"]');
  if (!formular) return;
  window._cvlyAnmeldungInit = true;

  var DUNKEL = '#1a2133';
  var SCHRIFT = '#e8edf5';
  var TEAL = '#4fd1c5';
  var DUNKELBLAU = '#0d1117';
  var ZIEL_REGISTRIERUNG = '/member/willkommen';
  var COOKIE_MINUTEN = 30;
  var CODE = /^\d{6}$/;

  var auth = window.cvzAuth;
  var registrierung = formular.getAttribute('data-ms-form') === 'passwordless-signup';
  var parameter = new URLSearchParams(window.location.search);
  var plan = parameter.get('plan') || '';
  var billing = parameter.get('billing') || 'monthly';
  var einladung = parameter.get('invite') || '';
  var codeAngefordert = '';
  var laeuft = false;

  function feld(name) { return formular.querySelector('[data-ms-member="' + name + '"]'); }
  function wert(name) { var el = feld(name); return el ? el.value.trim() : ''; }
  var knopf = formular.querySelector('[type="submit"]');
  var schritte = formular.querySelectorAll('[data-ms-passwordless="step-2"]');
  var WARTEN = knopf.getAttribute('data-wait') || 'Bitte warten ...';

  // Sichtbare Rückmeldung am Knopf: beim Darüberfahren und per Tastatur dunkler.
  function hebeHervor(an) { knopf.style.filter = an ? 'brightness(0.85)' : ''; }
  knopf.style.cursor = 'pointer';
  ['mouseenter', 'focus'].forEach(function (art) { knopf.addEventListener(art, function () { hebeHervor(true); }); });
  ['mouseleave', 'blur'].forEach(function (art) { knopf.addEventListener(art, function () { hebeHervor(false); }); });

  function zeigeSchritt2(sichtbar) {
    Array.prototype.forEach.call(schritte, function (el) { el.style.display = sichtbar ? '' : 'none'; });
    var code = feld('token');
    if (code) {
      code.required = false;
      code.setAttribute('inputmode', 'numeric');
      code.setAttribute('autocomplete', 'one-time-code');
      code.setAttribute('aria-label', 'Code aus der E-Mail');
    }
  }

  // ── Meldungen ────────────────────────────────────────────────────────────────
  var meldung = dokument.createElement('div');
  meldung.setAttribute('data-cvz-meldung', '');
  meldung.setAttribute('role', 'status');
  meldung.style.cssText = 'display:none;margin:0 0 20px;padding:16px 20px;background:' + DUNKEL + ';color:' + SCHRIFT +
    ';border-left:3px solid ' + TEAL + ';text-align:center;';
  // Über dem Knopf, damit die Meldung auch auf dem Smartphone im Bild ist.
  knopf.parentNode.insertBefore(meldung, knopf);

  // Der feste Hinweis auf die Registrierung unter dem Formular wäre neben dem Knopf in der Meldung doppelt.
  function zeigeFestenHinweis(sichtbar) {
    var huelle = formular.closest('.w-form');
    if (!huelle || !huelle.parentElement) return;
    Array.prototype.forEach.call(huelle.parentElement.querySelectorAll('a[href^="/register"]'), function (link) {
      if (!formular.contains(link)) link.parentElement.style.display = sichtbar ? '' : 'none';
    });
  }

  function melde(text, zusatz) {
    zeigeFestenHinweis(!(zusatz && zusatz.tagName === 'A'));
    meldung.textContent = '';
    meldung.style.display = text ? 'block' : 'none';
    if (!text) return;
    var p = dokument.createElement('p');
    p.textContent = text;
    p.style.margin = '0';
    meldung.appendChild(p);
    if (zusatz) {
      var zweitrangig = zusatz.tagName === 'BUTTON';
      zusatz.style.cssText = 'display:inline-block;margin-top:12px;padding:10px 24px;font:inherit;font-weight:600;' +
        'text-decoration:none;cursor:pointer;border:1px solid ' + TEAL + ';background:' +
        (zweitrangig ? 'transparent' : TEAL) + ';color:' + (zweitrangig ? TEAL : DUNKELBLAU) + ';';
      meldung.appendChild(zusatz);
    }
    if (meldung.scrollIntoView) meldung.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }

  function neuerCodeKnopf() {
    var b = dokument.createElement('button');
    b.type = 'button';
    b.textContent = 'Neuen Code anfordern';
    b.addEventListener('click', function () { ausfuehren(codeAnfordern); });
    return b;
  }

  function registrierenLink(email) {
    var a = dokument.createElement('a');
    var ziel = '/register?email=' + encodeURIComponent(email);
    if (einladung) ziel += '&invite=' + encodeURIComponent(einladung);
    if (plan) ziel += '&plan=' + encodeURIComponent(plan) + '&billing=' + encodeURIComponent(billing);
    a.href = ziel;
    a.textContent = 'Jetzt registrieren';
    return a;
  }

  function setzeCookie(name, inhalt) {
    var bis = new Date(Date.now() + COOKIE_MINUTEN * 60000).toUTCString();
    dokument.cookie = name + '=' + encodeURIComponent(inhalt) + ';expires=' + bis + ';path=/;SameSite=Lax';
  }

  // ── Schritt 1: Code anfordern ────────────────────────────────────────────────
  function pruefeEingaben() {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(wert('email'))) return 'Bitte gib eine gültige E-Mail-Adresse ein.';
    if (!registrierung) return '';
    if (!wert('first-name') || !wert('last-name')) return 'Bitte gib deinen Vornamen und Nachnamen ein.';
    var agb = feld('agb-accepted');
    var agbSichtbar = agb && !agb.closest('[data-ms-passwordless="step-2"]');
    if (agbSichtbar && !agb.checked) return 'Bitte akzeptiere die AGB und die Datenschutzerklärung.';
    return '';
  }

  async function codeAnfordern() {
    var hinweis = pruefeEingaben();
    if (hinweis) return melde(hinweis);
    var email = wert('email').toLowerCase();

    var a = await auth.funktion('auth-code', registrierung ? { email: email, registrierung: true } : { email: email });
    if (a.status === 429) return melde('Zu viele Versuche. Bitte warte ein paar Minuten.');
    if (a.status !== 200) throw new Error('auth-code ' + a.status);
    if (!registrierung && !a.daten.bekannt) {
      return melde('Diese E-Mail-Adresse ist noch nicht registriert.', registrierenLink(email));
    }

    var client = await auth.client();
    var antwort = await client.auth.signInWithOtp({ email: email, options: { shouldCreateUser: false } });
    if (antwort.error && antwort.error.status === 429) {
      return melde('Bitte warte eine Minute, bevor du einen neuen Code anforderst.');
    }
    if (antwort.error) throw antwort.error;

    codeAngefordert = email;
    zeigeSchritt2(true);
    feld('token').value = '';
    knopf.value = registrierung ? 'Konto erstellen' : 'Anmelden';
    melde('Wir haben dir einen Code mit 6 Ziffern per E-Mail geschickt.', neuerCodeKnopf());
    feld('token').focus({ preventScroll: true });
  }

  // ── Schritt 2: Code prüfen ───────────────────────────────────────────────────
  async function codePruefen() {
    var code = wert('token').replace(/\s/g, '');
    if (!CODE.test(code)) return melde('Bitte gib den Code mit 6 Ziffern ein.', neuerCodeKnopf());
    var agb = feld('agb-accepted');
    if (registrierung && (!agb || !agb.checked)) return melde('Bitte akzeptiere die AGB und die Datenschutzerklärung.');

    var client = await auth.client();
    var freigeben = auth.sperren();
    try {
      // Nach einem Fehler beim Anlegen ist der Code verbraucht, die Sitzung besteht aber schon.
      var vorhanden = (await client.auth.getSession()).data.session;
      if (!vorhanden || String(vorhanden.user.email).toLowerCase() !== codeAngefordert) {
        var geprueft = await client.auth.verifyOtp({ email: codeAngefordert, token: code, type: 'email' });
        if (geprueft.error) return melde('Der Code ist falsch oder abgelaufen.', neuerCodeKnopf());
      }

      if (registrierung) {
        var doi = feld('double-opt-in');
        var a = await auth.funktion('auth-register', {
          vorname: wert('first-name'),
          nachname: wert('last-name'),
          agb: true,
          newsletter: Boolean(doi && doi.checked),
        }, await auth.token());
        if (a.status !== 200) return melde(fehlerZurKontoAntwort(a.status));
        freigeben();
        return nachRegistrierung(a.daten.neu);
      }
    } finally {
      freigeben();
    }
    return nachAnmeldung();
  }

  function fehlerZurKontoAntwort(status) {
    if (status === 409) return 'Zu dieser Adresse gibt es schon ein Konto mit einer anderen Anmeldung. Bitte melde dich beim Support.';
    return 'Das Konto konnte nicht angelegt werden. Bitte versuche es erneut.';
  }

  async function nachAnmeldung() {
    var mitglied = await auth.mitglied();
    if (!mitglied) {
      await auth.abmelden();
      return melde('Die Anmeldung konnte keinem Konto zugeordnet werden. Bitte melde dich beim Support.');
    }
    if (/(^|; )cvz_invite=/.test(dokument.cookie)) {
      // login.js nimmt die Einladung an und leitet weiter.
      window.dispatchEvent(new window.CustomEvent('memberstack:auth:login', { detail: { member: mitglied } }));
      var ziel = auth.zielNachAnmeldung();
      window.setTimeout(function () { auth.geheZu(ziel); }, 6000);
      return;
    }
    auth.geheZu(auth.zielNachAnmeldung());
  }

  function nachRegistrierung(neu) {
    if (!neu && einladung) {
      return auth.geheZu('/invite?invite=' + encodeURIComponent(einladung) + '&email=' + encodeURIComponent(codeAngefordert));
    }
    if (!neu) return auth.geheZu(auth.zielNachAnmeldung());
    auth.zielNachAnmeldung(); // neue Konten starten auf der Willkommensseite, ein altes Ziel verfällt
    window.dataLayer = window.dataLayer || [];
    window.dataLayer.push({ event: 'sign_up', plan: plan || 'free', billing: plan ? billing : undefined });
    auth.geheZu(ZIEL_REGISTRIERUNG);
  }

  // ── Bedienung ────────────────────────────────────────────────────────────────
  async function ausfuehren(schritt) {
    if (laeuft) return;
    laeuft = true;
    knopf.disabled = true;
    var beschriftung = knopf.value;
    knopf.value = WARTEN;
    knopf.style.cursor = 'progress';
    try {
      await schritt();
    } catch (e) {
      window.console.error('[CVZ] Anmeldung:', e);
      melde('Das hat nicht geklappt. Bitte versuche es in einem Moment erneut.');
    } finally {
      laeuft = false;
      knopf.disabled = false;
      knopf.style.cursor = 'pointer';
      // Hat der Schritt selbst eine neue Beschriftung gesetzt, bleibt sie stehen.
      if (knopf.value === WARTEN) knopf.value = beschriftung;
    }
  }

  function weiter(e) {
    e.preventDefault();
    e.stopImmediatePropagation();
    ausfuehren(codeAngefordert && codeAngefordert === wert('email').toLowerCase() ? codePruefen : codeAnfordern);
  }

  // Am Fenster in der ersten Phase, damit ältere Skripte dieses Formular nicht zusätzlich absenden.
  window.addEventListener('click', function (e) {
    if (e.target === knopf) weiter(e);
  }, true);
  window.addEventListener('submit', function (e) {
    if (e.target === formular) weiter(e);
  }, true);

  zeigeSchritt2(false);
  if (parameter.get('email') && !wert('email')) feld('email').value = parameter.get('email');
  if (plan) {
    setzeCookie('cvz_plan', plan);
    setzeCookie('cvz_billing', billing);
  }
})();
