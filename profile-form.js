(function () {
  'use strict';

  // ── Konfiguration ────────────────────────────────────────────────────────────

  var CONFIG = {
    supabaseUrl: 'https://zpkifipmyeunorhtepzq.supabase.co',
  };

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

  function depsReady() {
    return !!window.$memberstackDom;
  }

  // ── UI helpers ───────────────────────────────────────────────────────────────

  function setFieldValue(id, value) {
    var el = document.getElementById(id);
    if (el && value != null) el.value = value;
  }

  function getFieldValue(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }

  function getBtnText(btn) {
    return btn.tagName === 'INPUT' ? btn.value : btn.textContent;
  }

  function setBtnText(btn, text) {
    if (btn.tagName === 'INPUT') btn.value = text;
    else btn.textContent = text;
  }

  function setBtnState(btn, state) {
    switch (state) {
      case 'loading':
        btn.dataset.originalText = getBtnText(btn);
        setBtnText(btn, 'Wird gespeichert…');
        btn.style.opacity        = '0.6';
        btn.style.pointerEvents  = 'none';
        break;
      case 'success':
        setBtnText(btn, 'Änderungen gespeichert ✓');
        btn.style.opacity       = '1';
        btn.style.pointerEvents = 'none';
        setTimeout(function () { setBtnState(btn, 'idle'); }, 2000);
        break;
      case 'error':
        setBtnText(btn, 'Fehler – nochmal versuchen');
        btn.style.opacity       = '1';
        btn.style.pointerEvents = 'auto';
        break;
      case 'idle':
        setBtnText(btn, btn.dataset.originalText || 'Speichern');
        btn.style.opacity       = '1';
        btn.style.pointerEvents = 'auto';
        break;
    }
  }


  // Memberstack-Token (JWT) des eingeloggten Nutzers. Die Edge Functions pruefen es serverseitig
  // und leiten die Identitaet daraus ab. Die Member-ID im Body zaehlt dort nicht mehr.
  async function getMemberToken() {
    try {
      var c = await window.$memberstackDom.getMemberCookie();
      if (typeof c === 'string') return c;
      return (c && c.data) || null;
    } catch (e) {
      console.warn('[CVZ] Token nicht lesbar:', e);
      return null;
    }
  }

  // ── Data layer ───────────────────────────────────────────────────────────────

  async function saveProfile(memberstackId, formData) {
    var res = await fetch(CONFIG.supabaseUrl + '/functions/v1/update-profile', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify(Object.assign({ memberstackId, memberstack_token: await getMemberToken() }, formData)),
    });
    var data = await res.json();
    if (!data.success) throw new Error(data.error || 'Speichern fehlgeschlagen');
    return data;
  }

  // Gespeicherte Angaben aus der Datenbank. Wirft, wenn sie nicht geladen werden konnten.
  async function loadProfile(memberstackId) {
    var res = await fetch(CONFIG.supabaseUrl + '/functions/v1/get-user-billing', {
      method:  'POST',
      headers: { 'Content-Type': 'application/json' },
      body:    JSON.stringify({ memberstackId, memberstack_token: await getMemberToken() }),
    });
    var json = await res.json();
    if (!res.ok || !json.data) throw new Error('Profil konnte nicht geladen werden');
    return json.data;
  }

  // ── App ──────────────────────────────────────────────────────────────────────

  async function run() {
    var member        = await window.$memberstackDom.getCurrentMember();
    var memberstackId = member?.data?.id;
    if (!memberstackId) throw new Error('No member ID');

    var email = member?.data?.auth?.email || '';
    var profil = await loadProfile(memberstackId);

    // Formular befüllen
    setFieldValue('profile-salutation', profil.salutation);
    setFieldValue('profile-firstname',  profil.firstname);
    setFieldValue('profile-lastname',   profil.lastname);

    // E-Mail als read-only setzen
    var emailField = document.getElementById('profile-email');
    if (emailField) {
      emailField.value    = email;
      emailField.readOnly = true;
      emailField.style.cssText += ';opacity:1!important;cursor:not-allowed;background-color:#1a2234;color:#e8edf5';
    }

    // Save-Button registrieren
    var btn = document.getElementById('profile-save');
    if (!btn) return;

    btn.addEventListener('click', async function (e) {
      e.preventDefault();
      setBtnState(btn, 'loading');

      try {
        await saveProfile(memberstackId, {
          salutation: getFieldValue('profile-salutation'),
          firstname:  getFieldValue('profile-firstname'),
          lastname:   getFieldValue('profile-lastname'),
        });
        setBtnState(btn, 'success');
      } catch (err) {
        console.error('[CVZ] Profile save error:', err);
        setBtnState(btn, 'error');
      }
    });
  }

  // Solange nichts geladen ist, darf ein Klick weder speichern noch das Formular abschicken.
  function sperreBisGeladen() {
    var btn = document.getElementById('profile-save');
    if (btn) btn.addEventListener('click', function (e) { e.preventDefault(); });
  }

  function init() {
    sperreBisGeladen();
    retry(depsReady, 30, 300)
      .then(function () { return run(); })
      .catch(function (err) { console.error('[CVZ] Profile init failed:', err); });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
